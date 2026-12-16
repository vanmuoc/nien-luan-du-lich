// src/services/khachsan/phiSanKhachSanService.js
const PhieuThuPhiSanModel = require('../../models/shared/phieuThuPhiSanModel');
const TaiKhoanNhanTienSanModel = require('../../models/san/taiKhoanNhanTienSanModel');
const PhiSanThuService = require('../san/phiSanThuService');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const { STMDTL_MAC_DINH } = require('../../shared/constants/giaPhong');
const { TTPS_CHUA_THANH_TOAN } = require('../../shared/constants/phiSan');

/**
 * Khách sạn xem **phiếu thu phí sàn** của mình và quét VietQR trả
 * (UC-KS-PHISAN-01).
 *
 * - `ksMa` lấy từ token (`getHotelId`) — không nhận từ query/body (SEC-10).
 * - Mở trang ⇒ quét lazy lập phiếu cho các đơn đã đến hạn (dùng chung service sàn).
 * - Mỗi khách sạn tối đa một phiếu mở; khách sạn trả sớm được bằng `lapPhieuNgay`.
 * - QR chỉ dựng khi phiếu còn nợ và sàn đã cấu hình tài khoản nhận phí; thiếu cấu hình
 *   thì trả `qr_url: null` để FE báo "chờ sàn cấu hình tài khoản".
 */

function soTien(value) {
  const so = Number(value);
  return Number.isFinite(so) ? so : 0;
}

/** Một dòng phiếu trả màn khách sạn (không cần tài khoản/thông tin nội bộ của sàn). */
function toPhieuKs(row) {
  const soNgayTre = soTien(row.so_ngay_tre);

  return {
    ttps_ma: row.ttps_ma,
    ttps_ky: row.ttps_ky,
    ttps_tungay: row.ttps_tungay,
    ttps_denngay: row.ttps_denngay,
    ttps_han: row.ttps_han,
    ttps_sotien: soTien(row.ttps_sotien),
    ttps_trangthai: row.ttps_trangthai,
    ttps_thoidiemtt: row.ttps_thoidiemtt,
    so_don: soTien(row.so_don),
    so_don_tre: soTien(row.so_don_tre),
    so_ngay_tre: soNgayTre,
    tre: soNgayTre > 0,
  };
}

const PhiSanKhachSanService = {
  getPage: async (ksMa, query) => {
    await PhiSanThuService.quetDenHan();

    const [rows, total] = await Promise.all([
      PhieuThuPhiSanModel.listTheoKs({
        ksMa,
        trangThai: query.trangThai,
        han: query.han,
        limit: query.limit,
        offset: query.offset,
      }),
      PhieuThuPhiSanModel.countTheoKs({
        ksMa,
        trangThai: query.trangThai,
        han: query.han,
      }),
    ]);

    return { items: rows.map(toPhieuKs), meta: buildMeta(query, total) };
  },

  /** Khách sạn trả sớm — lập phiếu gom mọi đơn chưa trả (hoặc trả lại phiếu đang mở). */
  lapPhieuNgay: (ksMa) => PhiSanThuService.lapPhieuNgay(ksMa),

  getTongHop: async (ksMa) => {
    // Quét trước khi tổng hợp để thẻ "còn phải trả" và khối "đơn chưa lập phiếu" khớp
    // với danh sách (danh sách cũng quét; quét lại khi không có đơn đến hạn là rẻ).
    await PhiSanThuService.quetDenHan();

    const [tong, taiKhoan, donCho] = await Promise.all([
      PhieuThuPhiSanModel.tongHopTheoKs(ksMa),
      TaiKhoanNhanTienSanModel.getMacDinh(STMDTL_MAC_DINH),
      PhieuThuPhiSanModel.donChuaLapPhieu({ ksMa }),
    ]);

    return {
      chua_tra: soTien(tong.chua_tra),
      qua_tra: soTien(tong.qua_tra),
      da_tra: soTien(tong.da_tra),
      so_phieu_chua_tra: soTien(tong.so_phieu_chua_tra),
      so_phieu_qua_tra: soTien(tong.so_phieu_qua_tra),
      don_cho: {
        so_don: soTien(donCho?.so_don),
        tong_tien: soTien(donCho?.tong_tien),
        han_gan_nhat: donCho?.han_gan_nhat || null,
        so_don_tre: soTien(donCho?.so_don_tre),
      },
      tai_khoan_san: taiKhoan
        ? {
            nhg_ten: taiKhoan.nhg_ten,
            nhg_bin: taiKhoan.nhg_bin,
            sotaikhoan: taiKhoan.ttnt_stmdtl_sotaikhoan,
            chutaikhoan: taiKhoan.ttnt_stmdtl_chutaikhoan,
          }
        : null,
    };
  },

  /** Chi tiết phiếu **của chính khách sạn** + QR chuyển khoản. */
  getChiTiet: async (ksMa, ttpsMa) => {
    let phieu = await PhieuThuPhiSanModel.getCuaKs(ksMa, ttpsMa);
    if (!phieu) throw AppError.notFound('Không tìm thấy phiếu thu phí sàn');

    phieu = await PhiSanThuService.chuanBiThanhToan(phieu);
    const kemQr = PhiSanThuService.kemQr(phieu);

    return {
      ...kemQr,
      con_no: phieu.ttps_trangthai === TTPS_CHUA_THANH_TOAN,
    };
  },

  /** Đơn trong phiếu của **chính** khách sạn (phân trang phía server). */
  getDonCuaPhieu: async (ksMa, ttpsMa, query) => {
    const phieu = await PhieuThuPhiSanModel.getCuaKs(ksMa, ttpsMa);
    if (!phieu) throw AppError.notFound('Không tìm thấy phiếu thu phí sàn');

    return PhiSanThuService.layDonCuaPhieu(ttpsMa, query);
  },
};

module.exports = PhiSanKhachSanService;
