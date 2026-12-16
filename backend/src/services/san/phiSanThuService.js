// src/services/san/phiSanThuService.js
const db = require('../../config/db');
const PhieuThuPhiSanModel = require('../../models/shared/phieuThuPhiSanModel');
const TaiKhoanNhanTienSanModel = require('../../models/san/taiKhoanNhanTienSanModel');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { buildQrUrl } = require('../../shared/utils/vietqr');
const { STMDTL_MAC_DINH } = require('../../shared/constants/giaPhong');
const {
  PREFIX_PHIEU_THU,
  PAD_PHIEU_THU,
  TTPS_CHUA_THANH_TOAN,
  TTPS_DA_THANH_TOAN,
  SO_NGAY_HAN_PHI_SAN,
  SO_PHUT_HAN_QR,
} = require('../../shared/constants/phiSan');

/**
 * Sổ thu **phí sàn** theo hạn trả của từng đơn (UC-ADM-PHISAN-01, UC-KS-PHISAN-01).
 *
 * Nguyên tắc (`PHISAN-01..11`):
 * - Khách sạn có **15 ngày** kể từ lúc khách thanh toán xong đơn để trả phí sàn của đơn
 *   đó. Hạn lưu trên đơn (`hoadonkhachsan.hdks_phisan_han`).
 * - Mỗi khách sạn tối đa **một phiếu mở**: phiếu gom **mọi** đơn đã thanh toán chưa
 *   thuộc phiếu nào, hạn phiếu = hạn **sớm nhất**; trễ tính theo từng đơn.
 * - Chỉ đơn có `hdks_phisan > 0` và chưa thuộc phiếu nào mới vào sổ; số tiền lấy đúng
 *   `hdks_phisan` snapshot trên đơn — không tính lại theo % hiện tại (`GIA-07`).
 * - **Lập lazy**: khi sàn mở sổ hoặc khách sạn mở "Phí sàn phải trả", service tự lập
 *   phiếu cho khách sạn có ít nhất một đơn **đến hạn** (không thêm `node-cron`).
 *   Khách sạn vẫn trả sớm được bằng nút **Trả ngay** (lập phiếu dù chưa đến hạn).
 * - Chỉ **sàn gốc** `ST00000002` (sàn đã dùng để tính `hdks_phisan`) được thu.
 * - Mã QR tất toán chỉ hiện **15 phút** kể từ lần đầu khách sạn mở phiếu (`PHISAN-13`);
 *   hết hạn thì trang khách sạn ẩn ảnh QR và cho bấm "Tạo mã mới". Hết hạn mã **không**
 *   chặn nhận tiền — webhook vẫn ghi nhận bình thường (`PHISAN-09`).
 */

/** Số khách sạn tối đa lập phiếu trong một lần quét — tránh khoá dài. */
const TOI_DA_NHOM_MOT_LAN = 200;

function soTien(value) {
  const so = Number(value);
  return Number.isFinite(so) ? so : 0;
}

/** Sàn gốc mới được thu phí (sàn đã dùng để tính `hdks_phisan`). */
function laSanGoc(stmdtlMa) {
  return stmdtlMa === STMDTL_MAC_DINH;
}

/** Chặn thao tác ghi (lập phiếu, xem chi tiết) của sàn khác — tránh hai sàn đòi một khoản. */
function damBaoSanGoc(stmdtlMa) {
  if (!laSanGoc(stmdtlMa)) {
    throw new AppError(
      'FORBIDDEN',
      403,
      'Chỉ sàn gốc được thu phí sàn — tài khoản quản trị này không có quyền'
    );
  }
}

/** Một dòng phiếu trả FE (không lộ `ttps_raw`). */
function toPhieu(row) {
  const soNgayTre = soTien(row.so_ngay_tre);

  return {
    ttps_ma: row.ttps_ma,
    stmdtl_ma: row.stmdtl_ma,
    ks_ma: row.ks_ma,
    ks_ten: row.ks_ten,
    ttps_ky: row.ttps_ky,
    ttps_tungay: row.ttps_tungay,
    ttps_denngay: row.ttps_denngay,
    ttps_han: row.ttps_han,
    ttps_nhg_ma: row.ttps_nhg_ma,
    nhg_ten: row.nhg_ten,
    nhg_bin: row.nhg_bin,
    ttps_sotaikhoan: row.ttps_sotaikhoan,
    ttps_chutaikhoan: row.ttps_chutaikhoan,
    ttps_sotien: soTien(row.ttps_sotien),
    ttps_trangthai: row.ttps_trangthai,
    ttps_noidung: row.ttps_noidung,
    ttps_thoidiemtt: row.ttps_thoidiemtt,
    ttps_ma_giaodich: row.ttps_ma_giaodich,
    ttps_taoluc: row.ttps_taoluc,
    ttps_han_qr: row.ttps_han_qr ?? null,
    so_don: soTien(row.so_don),
    so_don_tre: soTien(row.so_don_tre),
    so_ngay_tre: soNgayTre,
    tre: soNgayTre > 0,
  };
}

/** Tóm tắt phiếu vừa lập (phản hồi `POST /phi-san/chot`, `POST /phi-san-ks/lap-phieu`). */
function tomTatPhieu(row) {
  return {
    ttps_ma: row.ttps_ma,
    ks_ma: row.ks_ma,
    ttps_han: row.ttps_han,
    ttps_sotien: soTien(row.ttps_sotien),
    so_don: soTien(row.so_don),
  };
}

/**
 * Bù snapshot tài khoản nhận phí cho phiếu lập lúc sàn chưa cấu hình tài khoản.
 * Chỉ làm khi phiếu **chưa thanh toán** và chưa có tài khoản — sau đó QR cố định.
 */
async function chuanBiThanhToan(phieu) {
  if (phieu.ttps_trangthai !== TTPS_CHUA_THANH_TOAN) return phieu;
  if (phieu.ttps_nhg_ma && phieu.ttps_sotaikhoan) return phieu;

  const taiKhoan = await TaiKhoanNhanTienSanModel.getMacDinh(phieu.stmdtl_ma);
  if (!taiKhoan) return phieu;

  const noiDung = `${phieu.ttps_ma} ${phieu.ks_ma}`.slice(0, 30);
  await PhieuThuPhiSanModel.capNhatTaiKhoan(db, {
    ttpsMa: phieu.ttps_ma,
    nhgMa: taiKhoan.nhg_ma,
    soTaiKhoan: taiKhoan.ttnt_stmdtl_sotaikhoan,
    chuTaiKhoan: taiKhoan.ttnt_stmdtl_chutaikhoan,
    noiDung,
  });

  return {
    ...phieu,
    ttps_nhg_ma: taiKhoan.nhg_ma,
    nhg_ten: taiKhoan.nhg_ten,
    nhg_bin: taiKhoan.nhg_bin,
    ttps_sotaikhoan: taiKhoan.ttnt_stmdtl_sotaikhoan,
    ttps_chutaikhoan: taiKhoan.ttnt_stmdtl_chutaikhoan,
    ttps_noidung: noiDung,
  };
}

/**
 * Chốt hạn hiệu lực **mã QR** của phiếu (`PHISAN-13`).
 *
 * Lần đầu khách sạn mở phiếu ⇒ `now() + 15 phút`; các lần sau giữ nguyên mốc cũ (hết hạn
 * thì phải bấm "Tạo mã mới"). Phiếu đã thanh toán hoặc **chưa có tài khoản nhận phí**
 * (không dựng được QR) thì không đặt hạn.
 */
async function chotHanQr(phieu) {
  if (phieu.ttps_trangthai !== TTPS_CHUA_THANH_TOAN) return phieu;
  if (!phieu.ttps_nhg_ma || !phieu.ttps_sotaikhoan) return phieu;
  if (phieu.ttps_han_qr) return phieu;

  const hanQr = await PhieuThuPhiSanModel.chotHanQr(db, {
    ttpsMa: phieu.ttps_ma,
    phut: SO_PHUT_HAN_QR,
  });

  return { ...phieu, ttps_han_qr: hanQr ?? phieu.ttps_han_qr ?? null };
}

/** Phiếu + ảnh VietQR (chỉ khi còn nợ và đã có tài khoản nhận). */
function kemQr(phieu) {
  const conNo = phieu.ttps_trangthai === TTPS_CHUA_THANH_TOAN;
  const qrUrl =
    conNo && phieu.ttps_nhg_ma
      ? buildQrUrl({
          bankBin: phieu.nhg_bin,
          accountNumber: phieu.ttps_sotaikhoan,
          amount: phieu.ttps_sotien,
          addInfo: phieu.ttps_noidung,
          accountName: phieu.ttps_chutaikhoan,
        })
      : null;

  return { ...toPhieu(phieu), qr_url: qrUrl };
}

/**
 * Tạo phiếu cho **một** khách sạn từ các đơn chưa thu đang được khoá trong transaction.
 *
 * @returns {Promise<{ttps_ma:string, ks_ma:string, ttps_han:string,
 *   ttps_sotien:number, so_don:number}|null>} `null` khi không còn đơn nào
 */
async function taoPhieuMotKs(client, { ksMa, taiKhoan }) {
  const don = await PhieuThuPhiSanModel.khoaDonChuaThu(client, { ksMa });
  if (don.length === 0) return null;

  const tongTien = don.reduce((tong, dong) => tong + soTien(dong.hdks_phisan), 0);
  if (tongTien <= 0) return null;

  const han = don
    .map((dong) => dong.han)
    .filter(Boolean)
    .sort()[0];
  if (!han) return null;
  const ngayLap = don.map((dong) => dong.ngay_lap).filter(Boolean).sort();
  const tungay = ngayLap[0] ?? han;
  const denngay = ngayLap[ngayLap.length - 1] ?? han;

  const ttpsMa = await nextCodeWithLock(
    client,
    PREFIX_PHIEU_THU,
    'thanhtoan_phisan',
    'ttps_ma',
    PAD_PHIEU_THU
  );
  const noiDung = taiKhoan ? `${ttpsMa} ${ksMa}`.slice(0, 30) : null;

  await PhieuThuPhiSanModel.insert(client, {
    ttps_ma: ttpsMa,
    stmdtl_ma: STMDTL_MAC_DINH,
    ks_ma: ksMa,
    ttps_ky: han.slice(0, 7),
    ttps_tungay: tungay,
    ttps_denngay: denngay,
    ttps_han: han,
    ttps_nhg_ma: taiKhoan ? taiKhoan.nhg_ma : null,
    ttps_sotaikhoan: taiKhoan ? taiKhoan.ttnt_stmdtl_sotaikhoan : null,
    ttps_chutaikhoan: taiKhoan ? taiKhoan.ttnt_stmdtl_chutaikhoan : null,
    ttps_sotien: tongTien,
    ttps_noidung: noiDung,
    ttps_trangthai: TTPS_CHUA_THANH_TOAN,
  });

  const soDon = await PhieuThuPhiSanModel.ganDonVaoPhieu(client, {
    ttpsMa,
    dsHdksMa: don.map((dong) => dong.hdks_ma),
  });

  return {
    ttps_ma: ttpsMa,
    ks_ma: ksMa,
    ttps_han: han,
    ttps_sotien: tongTien,
    so_don: soDon,
  };
}

const PhiSanThuService = {
  damBaoSanGoc,
  laSanGoc,
  chuanBiThanhToan,
  chotHanQr,
  kemQr,

  /**
   * "Tạo mã mới": gia hạn mã QR thêm 15 phút (`PHISAN-13`).
   *
   * Số tiền, nội dung chuyển khoản và hạn trả **không đổi** nên tiền chuyển theo mã cũ
   * vẫn khớp phiếu; phiếu đã thanh toán thì không tạo lại (`409`).
   *
   * @returns {Promise<Date>} mốc hết hiệu lực mới
   */
  taoMaMoi: async (ttpsMa) => {
    const hanQr = await PhieuThuPhiSanModel.datLaiHanQr(db, {
      ttpsMa,
      phut: SO_PHUT_HAN_QR,
    });

    if (!hanQr) {
      throw new AppError('CONFLICT', 409, 'Phiếu đã thanh toán — không tạo được mã mới');
    }

    return hanQr;
  },

  /**
   * Quét đơn **đến hạn**: lập phiếu cho mọi khách sạn có ít nhất một đơn đã tới hạn
   * trả phí sàn và chưa có phiếu mở.
   *
   * @returns {Promise<{tao_moi:number, phieu:object[]}>}
   */
  lapPhieuDenHan: async () => {
    const client = await db.connect();
    const daTao = [];

    try {
      await client.query('BEGIN');

      const khachSan = await PhieuThuPhiSanModel.nhomDonDenHan(client, {
        limit: TOI_DA_NHOM_MOT_LAN,
        soNgayHan: SO_NGAY_HAN_PHI_SAN,
      });

      // Snapshot tài khoản mặc định của sàn tại thời điểm lập phiếu.
      const taiKhoan = await TaiKhoanNhanTienSanModel.getMacDinh(STMDTL_MAC_DINH, client);

      for (const nhom of khachSan) {
        // Mỗi khách sạn một savepoint: một khách sạn lỗi (vd. request khác vừa lập
        // phiếu) không làm hỏng cả lượt quét.
        await client.query('SAVEPOINT lap_phieu');
        try {
          const phieu = await taoPhieuMotKs(client, { ksMa: nhom.ks_ma, taiKhoan });
          if (phieu) daTao.push(phieu);
          await client.query('RELEASE SAVEPOINT lap_phieu');
        } catch (error) {
          await client.query('ROLLBACK TO SAVEPOINT lap_phieu');
          // Request khác vừa tạo phiếu mở cho khách sạn: bỏ qua, không 500.
          if (error?.code === '23505') continue;
          throw error;
        }
      }

      await client.query('COMMIT');
      return { tao_moi: daTao.length, phieu: daTao };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /**
   * Quét lazy: lập phiếu cho các đơn đã đến hạn. Lỗi quét **không** làm hỏng việc hiển
   * thị sổ (chỉ ghi cảnh báo) — lần mở sau sẽ thử lại.
   */
  quetDenHan: async () => {
    try {
      return await PhiSanThuService.lapPhieuDenHan();
    } catch (error) {
      console.warn('[phí sàn] bỏ qua lần lập phiếu tự động:', error.message);
      return { tao_moi: 0, phieu: [] };
    }
  },

  /**
   * Khách sạn trả **sớm** ("Trả ngay"): lập phiếu gom mọi đơn chưa trả dù chưa đến hạn.
   * Đã có phiếu mở ⇒ trả lại đúng phiếu đó (`da_co: true`), không tạo phiếu thứ hai.
   */
  lapPhieuNgay: async (ksMa) => {
    const client = await db.connect();

    try {
      await client.query('BEGIN');

      const mo = await PhieuThuPhiSanModel.getMoCuaKs(ksMa, client);
      let ketQua;

      if (mo) {
        ketQua = { tao_moi: 0, da_co: true, phieu: [tomTatPhieu(mo)] };
      } else {
        const taiKhoan = await TaiKhoanNhanTienSanModel.getMacDinh(STMDTL_MAC_DINH, client);
        const phieu = await taoPhieuMotKs(client, { ksMa, taiKhoan });
        ketQua = {
          tao_moi: phieu ? 1 : 0,
          da_co: false,
          phieu: phieu ? [phieu] : [],
        };
      }

      await client.query('COMMIT');
      return ketQua;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      // Hai tab cùng bấm "Trả ngay": unique `uq_ttps_ks_mo` chặn phiếu thứ hai.
      if (error?.code === '23505') {
        const hienTai = await PhieuThuPhiSanModel.getMoCuaKs(ksMa);
        return {
          tao_moi: 0,
          da_co: true,
          phieu: hienTai ? [tomTatPhieu(hienTai)] : [],
        };
      }
      throw error;
    } finally {
      client.release();
    }
  },

  /** Danh sách phiếu thu của sàn (phân trang phía server — FE-PAG-01..14). */
  getPage: async (stmdtlMa, query) => {
    // Sàn khác không có sổ: trả danh sách rỗng để trang hiện thông báo thay vì 403.
    if (!laSanGoc(stmdtlMa)) return { items: [], meta: buildMeta(query, 0) };

    await PhiSanThuService.quetDenHan();

    const [rows, total] = await Promise.all([
      PhieuThuPhiSanModel.listTheoSan({
        stmdtlMa,
        trangThai: query.trangThai,
        han: query.han,
        limit: query.limit,
        offset: query.offset,
      }),
      PhieuThuPhiSanModel.countTheoSan({
        stmdtlMa,
        trangThai: query.trangThai,
        han: query.han,
      }),
    ]);

    return { items: rows.map(toPhieu), meta: buildMeta(query, total) };
  },

  /** Thẻ tổng hợp đầu trang + tình trạng tài khoản nhận phí. */
  getTongHop: async (stmdtlMa) => {
    if (!laSanGoc(stmdtlMa)) {
      return {
        duoc_thu: false,
        chua_thu: 0,
        qua_han: 0,
        da_thu: 0,
        so_phieu_chua_thu: 0,
        so_phieu_qua_han: 0,
        tai_khoan: null,
      };
    }

    await PhiSanThuService.quetDenHan();

    const [tong, taiKhoan] = await Promise.all([
      PhieuThuPhiSanModel.tongHopTheoSan(stmdtlMa),
      TaiKhoanNhanTienSanModel.getMacDinh(stmdtlMa),
    ]);

    return {
      duoc_thu: true,
      chua_thu: soTien(tong.chua_thu),
      qua_han: soTien(tong.qua_han),
      da_thu: soTien(tong.da_thu),
      so_phieu_chua_thu: soTien(tong.so_phieu_chua_thu),
      so_phieu_qua_han: soTien(tong.so_phieu_qua_han),
      tai_khoan: taiKhoan
        ? {
            nhg_ma: taiKhoan.nhg_ma,
            nhg_ten: taiKhoan.nhg_ten,
            nhg_bin: taiKhoan.nhg_bin,
            sotaikhoan: taiKhoan.ttnt_stmdtl_sotaikhoan,
            chutaikhoan: taiKhoan.ttnt_stmdtl_chutaikhoan,
          }
        : null,
    };
  },

  /** Chi tiết phiếu + QR (sàn xem để đối soát). */
  getChiTiet: async (stmdtlMa, ttpsMa) => {
    damBaoSanGoc(stmdtlMa);

    let phieu = await PhieuThuPhiSanModel.getOne(ttpsMa);
    if (!phieu || phieu.stmdtl_ma !== stmdtlMa) {
      throw AppError.notFound('Không tìm thấy phiếu thu phí sàn');
    }

    phieu = await chuanBiThanhToan(phieu);
    return kemQr(phieu);
  },

  /** Đơn nằm trong một phiếu (phân trang phía server). */
  getDonCuaPhieu: async (stmdtlMa, ttpsMa, query) => {
    damBaoSanGoc(stmdtlMa);

    const phieu = await PhieuThuPhiSanModel.getOne(ttpsMa);
    if (!phieu || phieu.stmdtl_ma !== stmdtlMa) {
      throw AppError.notFound('Không tìm thấy phiếu thu phí sàn');
    }

    return PhiSanThuService.layDonCuaPhieu(ttpsMa, query);
  },

  /** Dùng chung cho sàn và khách sạn sau khi đã kiểm quyền sở hữu phiếu. */
  layDonCuaPhieu: async (ttpsMa, query) => {
    const [rows, total] = await Promise.all([
      PhieuThuPhiSanModel.listDonCuaPhieu({
        ttpsMa,
        limit: query.limit,
        offset: query.offset,
      }),
      PhieuThuPhiSanModel.countDonCuaPhieu(ttpsMa),
    ]);

    return {
      items: rows.map((row) => ({
        hdks_ma: row.hdks_ma,
        hdks_thoidiemlaphd: row.hdks_thoidiemlaphd,
        hdks_tongtienthanhtoan: soTien(row.hdks_tongtienthanhtoan),
        hdks_phisan: soTien(row.hdks_phisan),
        hdks_trangthai_tt: row.hdks_trangthai_tt,
        hdks_phisan_han: row.hdks_phisan_han,
        so_ngay_tre: soTien(row.so_ngay_tre),
        tre: soTien(row.so_ngay_tre) > 0,
      })),
      meta: buildMeta(query, total),
    };
  },

  /** Hằng trạng thái dùng cho validator/FE, tránh lệch chuỗi. */
  TRANG_THAI: [TTPS_CHUA_THANH_TOAN, TTPS_DA_THANH_TOAN],
};

module.exports = PhiSanThuService;
