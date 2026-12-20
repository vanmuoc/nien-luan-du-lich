// src/services/khachsan/phiSanKhachSanService.js
const PhieuThuPhiSanModel = require('../../models/shared/phieuThuPhiSanModel');
const TaiKhoanNhanTienSanModel = require('../../models/san/taiKhoanNhanTienSanModel');
const PhiSanThuService = require('../san/phiSanThuService');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const { STMDTL_MAC_DINH } = require('../../shared/constants/giaPhong');
const { TTPS_CHUA_THANH_TOAN } = require('../../shared/constants/phiSan');
const { conHieuLuc } = require('../../shared/utils/hanQrMa');

/**
 * Khách sạn xem **phiếu thu phí sàn** của mình và quét VietQR trả
 * (UC-KS-PHISAN-01).
 *
 * - `ksMa` lấy từ token (`getHotelId`) — không nhận từ query/body (SEC-10).
 * - Mở trang ⇒ quét lazy lập phiếu cho các đơn đã đến hạn (dùng chung service sàn).
 * - Mỗi khách sạn tối đa một phiếu mở; khách sạn trả sớm được bằng `lapPhieuNgay`.
 * - QR chỉ dựng khi phiếu còn nợ và sàn đã cấu hình tài khoản nhận phí; thiếu cấu hình
 *   thì trả `qr_url: null` để FE báo "chờ sàn cấu hình tài khoản".
 * - Mã QR chỉ hiện **15 phút** kể từ lần đầu mở phiếu (`PHISAN-13`): hết hạn ⇒ trả
 *   `qr_url: null` + `qr_het_han: true`, FE ẩn ảnh và hiện nút "Tạo mã mới".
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
      // "Còn phải trả" = phiếu chưa thanh toán + đơn đã thanh toán mà **chưa lập phiếu**.
      // Hai tập rời nhau (đơn trong phiếu có `hdks_ttps_ma`, đơn chưa lập phiếu thì `NULL`)
      // nên cộng lại không trùng tiền; đơn chưa đến hạn vẫn được tính là còn nợ.
      chua_tra: soTien(tong.chua_tra) + soTien(donCho?.tong_tien),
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
    // Lần mở đầu tiên chốt hạn 15 phút cho mã QR; các lần sau giữ nguyên (PHISAN-13).
    phieu = await PhiSanThuService.chotHanQr(phieu);

    const kemQr = PhiSanThuService.kemQr(phieu);
    // Không có tài khoản nhận phí ⇒ không có QR để hết hạn (FE báo "chờ sàn cấu hình").
    const coQr = Boolean(phieu.ttps_nhg_ma && phieu.ttps_sotaikhoan);
    const qrHetHan = coQr && !conHieuLuc(phieu.ttps_han_qr);

    return {
      ...kemQr,
      // Hết hạn mã ⇒ ẩn ảnh QR (tiền về muộn vẫn được ghi nhận — PHISAN-09).
      qr_url: qrHetHan ? null : kemQr.qr_url,
      qr_het_han: qrHetHan,
      con_no: phieu.ttps_trangthai === TTPS_CHUA_THANH_TOAN,
    };
  },

  /**
   * "Tạo mã mới" (`PHISAN-13`): gia hạn mã QR thêm 15 phút với **đúng** số tiền/nội dung
   * cũ, rồi trả lại chi tiết phiếu để FE vẽ lại QR + đồng hồ đếm ngược.
   */
  taoMaMoi: async (ksMa, ttpsMa) => {
    const phieu = await PhieuThuPhiSanModel.getCuaKs(ksMa, ttpsMa);
    if (!phieu) throw AppError.notFound('Không tìm thấy phiếu thu phí sàn');

    await PhiSanThuService.taoMaMoi(ttpsMa);
    return PhiSanKhachSanService.getChiTiet(ksMa, ttpsMa);
  },

  /** Đơn trong phiếu của **chính** khách sạn (phân trang phía server). */
  getDonCuaPhieu: async (ksMa, ttpsMa, query) => {
    const phieu = await PhieuThuPhiSanModel.getCuaKs(ksMa, ttpsMa);
    if (!phieu) throw AppError.notFound('Không tìm thấy phiếu thu phí sàn');

    return PhiSanThuService.layDonCuaPhieu(ttpsMa, query);
  },
};

module.exports = PhiSanKhachSanService;
