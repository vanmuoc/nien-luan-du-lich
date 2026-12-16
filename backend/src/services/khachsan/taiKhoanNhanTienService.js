// src/services/khachsan/taiKhoanNhanTienService.js
const db = require('../../config/db');
const TaiKhoanNhanTienModel = require('../../models/khachsan/taiKhoanNhanTienModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { buildMeta } = require('../../shared/utils/paging');
const { encryptSecret, decryptSecret, generateSecret } = require('../../shared/utils/secretCrypto');

/**
 * Khách sạn cấu hình tài khoản ngân hàng nhận tiền + webhook secret
 * (UC-KS-TAIKHOAN-02).
 *
 * `ksMa` luôn lấy từ token (`getHotelId`) — không nhận từ body/query (SEC-10).
 */

/** Mỗi khách sạn chỉ có vài tài khoản; trần này chặn dữ liệu rác. */
const TOI_DA_TAI_KHOAN = 10;

/** URL webhook công khai mà khách sạn phải dán vào my.sepay.vn. */
function webhookUrl(baseUrl, ksMa, nhgMa) {
  return `${baseUrl}/api/webhook/sepay/ks/${encodeURIComponent(ksMa)}/${encodeURIComponent(nhgMa)}`;
}

/** Một dòng trả về FE: đủ thông tin hiển thị + secret đã giải mã để dán sang SePay. */
function toItem(row, baseUrl) {
  return {
    nhg_ma: row.nhg_ma,
    nhg_ten: row.nhg_ten,
    nhg_bin: row.nhg_bin,
    nhg_logo: row.nhg_logo,
    sotaikhoan: row.ttnt_ks_sotaikhoan,
    chutaikhoan: row.ttnt_ks_chutaikhoan,
    macdinh: row.ttnt_ks_macdinh,
    webhook_url: webhookUrl(baseUrl, row.ks_ma, row.nhg_ma),
    webhook_secret: decryptSecret(row.ttnt_ks_webhook_secret),
    webhook_secret_saved_at: row.ttnt_ks_webhook_secret_saved_at,
  };
}

const TaiKhoanNhanTienService = {
  /** Danh sách tài khoản nhận tiền của khách sạn (phân trang phía server). */
  getPage: async (ksMa, query, baseUrl) => {
    const [rows, total] = await Promise.all([
      TaiKhoanNhanTienModel.listByKs(ksMa, { limit: query.limit, offset: query.offset }),
      TaiKhoanNhanTienModel.countByKs(ksMa),
    ]);
    return { items: rows.map((row) => toItem(row, baseUrl)), meta: buildMeta(query, total) };
  },

  getByNganHang: async (ksMa, nhgMa, baseUrl) => {
    const row = await TaiKhoanNhanTienModel.getOne(ksMa, nhgMa);
    if (!row) throw AppError.notFound('Không tìm thấy tài khoản nhận tiền');
    return toItem(row, baseUrl);
  },

  /**
   * Thêm tài khoản: tài khoản đầu tiên tự thành mặc định; đặt mặc định thì bỏ cờ
   * của các tài khoản còn lại (index `uq_ttnt_ks_macdinh` chỉ cho phép 1).
   */
  create: async (ksMa, body, baseUrl) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const total = await TaiKhoanNhanTienModel.countByKs(ksMa, client);
      if (total >= TOI_DA_TAI_KHOAN) {
        throw AppError.validation([
          { field: 'nhg_ma', message: `Mỗi khách sạn tối đa ${TOI_DA_TAI_KHOAN} tài khoản nhận tiền` },
        ]);
      }

      const macDinh = total === 0 ? true : Boolean(body.macdinh);
      if (macDinh) await TaiKhoanNhanTienModel.clearMacDinh(ksMa, client);

      await TaiKhoanNhanTienModel.insert(client, {
        ks_ma: ksMa,
        nhg_ma: body.nhg_ma,
        ttnt_ks_sotaikhoan: body.sotaikhoan,
        ttnt_ks_chutaikhoan: body.chutaikhoan,
        ttnt_ks_macdinh: macDinh,
        ttnt_ks_webhook_secret: encryptSecret(generateSecret()),
      });

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      // Mỗi ngân hàng chỉ một tài khoản / khách sạn (khoá chính ks_ma + nhg_ma)
      if (error?.code === '23505') {
        throw new AppError(
          'DUPLICATE_RESOURCE',
          409,
          'Ngân hàng này đã có tài khoản nhận tiền — hãy sửa tài khoản đang có'
        );
      }
      throw error;
    } finally {
      client.release();
    }

    return TaiKhoanNhanTienService.getByNganHang(ksMa, body.nhg_ma, baseUrl);
  },

  /**
   * Sửa số tài khoản / chủ tài khoản, và bật mặc định.
   * Bỏ cờ mặc định khi đang là mặc định ⇒ chặn (khách sạn phải luôn có 1 tài khoản nhận tiền).
   */
  update: async (ksMa, nhgMa, body, baseUrl) => {
    const hienTai = await TaiKhoanNhanTienModel.getOne(ksMa, nhgMa);
    if (!hienTai) throw AppError.notFound('Không tìm thấy tài khoản nhận tiền');

    if (body.macdinh === false && hienTai.ttnt_ks_macdinh) {
      throw AppError.validation([
        {
          field: 'macdinh',
          message: 'Đang là tài khoản mặc định — hãy đặt tài khoản khác làm mặc định trước',
        },
      ]);
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      await TaiKhoanNhanTienModel.update(client, {
        ks_ma: ksMa,
        nhg_ma: nhgMa,
        ttnt_ks_sotaikhoan: body.sotaikhoan,
        ttnt_ks_chutaikhoan: body.chutaikhoan,
      });

      if (body.macdinh === true && !hienTai.ttnt_ks_macdinh) {
        await TaiKhoanNhanTienModel.setMacDinh(ksMa, nhgMa, client);
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    return TaiKhoanNhanTienService.getByNganHang(ksMa, nhgMa, baseUrl);
  },

  /** Đặt tài khoản mặc định (bỏ cờ của tài khoản cũ trong cùng transaction). */
  datMacDinh: async (ksMa, nhgMa, baseUrl) => {
    const hienTai = await TaiKhoanNhanTienModel.getOne(ksMa, nhgMa);
    if (!hienTai) throw AppError.notFound('Không tìm thấy tài khoản nhận tiền');

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await TaiKhoanNhanTienModel.setMacDinh(ksMa, nhgMa, client);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    return TaiKhoanNhanTienService.getByNganHang(ksMa, nhgMa, baseUrl);
  },

  /**
   * Sinh webhook secret mới (secret cũ mất hiệu lực ngay).
   * Khách sạn phải dán secret mới vào my.sepay.vn, nếu không webhook sẽ bị từ chối.
   */
  taoLaiSecret: async (ksMa, nhgMa, baseUrl) => {
    const hienTai = await TaiKhoanNhanTienModel.getOne(ksMa, nhgMa);
    if (!hienTai) throw AppError.notFound('Không tìm thấy tài khoản nhận tiền');

    const secret = generateSecret();
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await TaiKhoanNhanTienModel.saveSecret(client, {
        ksMa,
        nhgMa,
        secret: encryptSecret(secret),
      });
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    return TaiKhoanNhanTienService.getByNganHang(ksMa, nhgMa, baseUrl);
  },

  /**
   * Xoá tài khoản. Đang là mặc định ⇒ tự chuyển mặc định cho tài khoản còn lại.
   * Đã có giao dịch dùng tài khoản ⇒ chặn (FK từ `thanhtoan_hdks`), giữ lịch sử đối soát.
   */
  remove: async (ksMa, nhgMa) => {
    const hienTai = await TaiKhoanNhanTienModel.getOne(ksMa, nhgMa);
    if (!hienTai) throw AppError.notFound('Không tìm thấy tài khoản nhận tiền');

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await TaiKhoanNhanTienModel.remove(ksMa, nhgMa, client);

      if (hienTai.ttnt_ks_macdinh) {
        const conLai = await TaiKhoanNhanTienModel.listByKs(ksMa, { limit: 1, offset: 0 }, client);
        if (conLai.length) {
          await TaiKhoanNhanTienModel.setMacDinh(ksMa, conLai[0].nhg_ma, client);
        }
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      if (isForeignKeyError(error)) {
        throw new AppError(
          'FK_CONSTRAINT',
          409,
          'Không thể xoá vì tài khoản này đã có giao dịch thanh toán'
        );
      }
      throw error;
    } finally {
      client.release();
    }

    return { nhg_ma: nhgMa };
  },

  /**
   * Secret đã giải mã để xác thực webhook; `null` khi chưa cấu hình.
   * Không có endpoint nào trả về hàm này ngoài webhook (SEC-04).
   */
  getSecretForWebhook: async (ksMa, nhgMa) => {
    const secretMaHoa = await TaiKhoanNhanTienModel.getSecret(ksMa, nhgMa);
    if (!secretMaHoa) return null;
    return decryptSecret(secretMaHoa);
  },
};

module.exports = TaiKhoanNhanTienService;
