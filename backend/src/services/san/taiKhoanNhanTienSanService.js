// src/services/san/taiKhoanNhanTienSanService.js
const db = require('../../config/db');
const TaiKhoanNhanTienSanModel = require('../../models/san/taiKhoanNhanTienSanModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { buildMeta } = require('../../shared/utils/paging');
const { encryptSecret, decryptSecret } = require('../../shared/utils/secretCrypto');

/**
 * Sàn cấu hình tài khoản ngân hàng **nhận phí sàn** + webhook secret
 * (UC-ADM-PHISAN-01) — cùng khuôn với tài khoản nhận tiền của khách sạn
 * (`taiKhoanNhanTienService`), chỉ khác khoá: `stmdtl_ma` lấy từ token admin (SEC-10).
 *
 * Secret do SePay sinh: người dùng dán vào, BE chỉ mã hoá và lưu; không endpoint nào
 * trả lại secret nguyên văn (SEC-04).
 */

/** Sàn chỉ có vài tài khoản nhận phí; trần này chặn dữ liệu rác. */
const TOI_DA_TAI_KHOAN = 10;

/** URL webhook công khai mà sàn phải dán vào my.sepay.vn. */
function webhookUrl(baseUrl, stmdtlMa, nhgMa) {
  return `${baseUrl}/api/webhook/sepay/stmdt/${encodeURIComponent(
    stmdtlMa
  )}/${encodeURIComponent(nhgMa)}`;
}

/**
 * Một dòng trả về FE. **Không** trả `ttnt_stmdtl_webhook_secret` (kể cả bản đã giải mã).
 */
function toItem(row, baseUrl) {
  return {
    nhg_ma: row.nhg_ma,
    nhg_ten: row.nhg_ten,
    nhg_bin: row.nhg_bin,
    nhg_logo: row.nhg_logo,
    sotaikhoan: row.ttnt_stmdtl_sotaikhoan,
    chutaikhoan: row.ttnt_stmdtl_chutaikhoan,
    macdinh: row.ttnt_stmdtl_macdinh,
    webhook_url: webhookUrl(baseUrl, row.stmdtl_ma, row.nhg_ma),
    webhook_secret_set: decryptSecret(row.ttnt_stmdtl_webhook_secret) !== null,
    webhook_secret_saved_at: row.ttnt_stmdtl_webhook_secret_saved_at,
  };
}

const TaiKhoanNhanTienSanService = {
  getPage: async (stmdtlMa, query, baseUrl) => {
    const [rows, total] = await Promise.all([
      TaiKhoanNhanTienSanModel.listBySan(stmdtlMa, { limit: query.limit, offset: query.offset }),
      TaiKhoanNhanTienSanModel.countBySan(stmdtlMa),
    ]);
    return { items: rows.map((row) => toItem(row, baseUrl)), meta: buildMeta(query, total) };
  },

  getByNganHang: async (stmdtlMa, nhgMa, baseUrl) => {
    const row = await TaiKhoanNhanTienSanModel.getOne(stmdtlMa, nhgMa);
    if (!row) throw AppError.notFound('Không tìm thấy tài khoản nhận phí');
    return toItem(row, baseUrl);
  },

  /**
   * Thêm tài khoản: tài khoản đầu tiên tự thành mặc định; đặt mặc định thì bỏ cờ
   * của các tài khoản còn lại (index `uq_ttnt_stmdtl_macdinh` chỉ cho phép 1).
   */
  create: async (stmdtlMa, body, baseUrl) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const total = await TaiKhoanNhanTienSanModel.countBySan(stmdtlMa, client);
      if (total >= TOI_DA_TAI_KHOAN) {
        throw AppError.validation([
          {
            field: 'nhg_ma',
            message: `Mỗi sàn tối đa ${TOI_DA_TAI_KHOAN} tài khoản nhận phí`,
          },
        ]);
      }

      const macDinh = total === 0 ? true : Boolean(body.macdinh);
      if (macDinh) await TaiKhoanNhanTienSanModel.clearMacDinh(stmdtlMa, client);

      await TaiKhoanNhanTienSanModel.insert(client, {
        stmdtl_ma: stmdtlMa,
        nhg_ma: body.nhg_ma,
        ttnt_stmdtl_sotaikhoan: body.sotaikhoan,
        ttnt_stmdtl_chutaikhoan: body.chutaikhoan,
        ttnt_stmdtl_macdinh: macDinh,
        ttnt_stmdtl_webhook_secret: null,
      });

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      if (error?.code === '23505') {
        throw new AppError(
          'DUPLICATE_RESOURCE',
          409,
          'Ngân hàng này đã có tài khoản nhận phí — hãy sửa tài khoản đang có'
        );
      }
      throw error;
    } finally {
      client.release();
    }

    return TaiKhoanNhanTienSanService.getByNganHang(stmdtlMa, body.nhg_ma, baseUrl);
  },

  update: async (stmdtlMa, nhgMa, body, baseUrl) => {
    const hienTai = await TaiKhoanNhanTienSanModel.getOne(stmdtlMa, nhgMa);
    if (!hienTai) throw AppError.notFound('Không tìm thấy tài khoản nhận phí');

    if (body.macdinh === false && hienTai.ttnt_stmdtl_macdinh) {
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

      await TaiKhoanNhanTienSanModel.update(client, {
        stmdtl_ma: stmdtlMa,
        nhg_ma: nhgMa,
        ttnt_stmdtl_sotaikhoan: body.sotaikhoan,
        ttnt_stmdtl_chutaikhoan: body.chutaikhoan,
      });

      if (body.macdinh === true && !hienTai.ttnt_stmdtl_macdinh) {
        await TaiKhoanNhanTienSanModel.setMacDinh(stmdtlMa, nhgMa, client);
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    return TaiKhoanNhanTienSanService.getByNganHang(stmdtlMa, nhgMa, baseUrl);
  },

  datMacDinh: async (stmdtlMa, nhgMa, baseUrl) => {
    const hienTai = await TaiKhoanNhanTienSanModel.getOne(stmdtlMa, nhgMa);
    if (!hienTai) throw AppError.notFound('Không tìm thấy tài khoản nhận phí');

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await TaiKhoanNhanTienSanModel.setMacDinh(stmdtlMa, nhgMa, client);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    return TaiKhoanNhanTienSanService.getByNganHang(stmdtlMa, nhgMa, baseUrl);
  },

  /** Lưu webhook secret do SePay sinh; secret cũ bị thay ngay. */
  luuSecret: async (stmdtlMa, nhgMa, secret, baseUrl) => {
    const hienTai = await TaiKhoanNhanTienSanModel.getOne(stmdtlMa, nhgMa);
    if (!hienTai) throw AppError.notFound('Không tìm thấy tài khoản nhận phí');

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await TaiKhoanNhanTienSanModel.saveSecret(client, {
        stmdtlMa,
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

    return TaiKhoanNhanTienSanService.getByNganHang(stmdtlMa, nhgMa, baseUrl);
  },

  /** Xoá tài khoản; đã dùng cho phiếu thu ⇒ FK chặn để giữ lịch sử đối soát. */
  remove: async (stmdtlMa, nhgMa) => {
    const hienTai = await TaiKhoanNhanTienSanModel.getOne(stmdtlMa, nhgMa);
    if (!hienTai) throw AppError.notFound('Không tìm thấy tài khoản nhận phí');

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await TaiKhoanNhanTienSanModel.remove(stmdtlMa, nhgMa, client);

      if (hienTai.ttnt_stmdtl_macdinh) {
        const conLai = await TaiKhoanNhanTienSanModel.listBySan(
          stmdtlMa,
          { limit: 1, offset: 0 },
          client
        );
        if (conLai.length) {
          await TaiKhoanNhanTienSanModel.setMacDinh(stmdtlMa, conLai[0].nhg_ma, client);
        }
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      if (isForeignKeyError(error)) {
        throw new AppError(
          'FK_CONSTRAINT',
          409,
          'Không thể xoá vì tài khoản này đã dùng cho phiếu thu phí sàn'
        );
      }
      throw error;
    } finally {
      client.release();
    }

    return { nhg_ma: nhgMa };
  },

  /** Secret đã giải mã để xác thực webhook; `null` khi chưa cấu hình. */
  getSecretForWebhook: async (stmdtlMa, nhgMa) => {
    const secretMaHoa = await TaiKhoanNhanTienSanModel.getSecret(stmdtlMa, nhgMa);
    if (!secretMaHoa) return null;
    return decryptSecret(secretMaHoa);
  },
};

module.exports = TaiKhoanNhanTienSanService;
