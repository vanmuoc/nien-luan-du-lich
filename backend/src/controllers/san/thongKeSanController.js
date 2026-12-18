// src/controllers/san/thongKeSanController.js
const ThongKeSanService = require('../../services/san/thongKeSanService');
const { ok, paginated } = require('../../shared/http/respond');

/**
 * Thống kê doanh thu + nhận xét của sàn (UC-ADM-THONGKE-01).
 * Controller chỉ bóc `ksMa` khỏi query đã validate rồi gọi service; bộ lọc còn lại
 * giữ nguyên hợp đồng của màn khách sạn.
 */
async function goi(res, next, viec, phanTrang = false) {
  try {
    const data = await viec();
    if (!phanTrang) return ok(res, data);
    return paginated(res, data.items, data.meta);
  } catch (error) {
    return next(error);
  }
}

const ThongKeSanController = {
  /** GET /api/thong-ke-san/khach-san */
  getKhachSan: (req, res, next) => goi(res, next, () => ThongKeSanService.getKhachSan()),

  /** GET /api/thong-ke-san/doanh-thu/tong-quan */
  getDoanhThuTongQuan: (req, res, next) => {
    const { ksMa, ...query } = req.validatedQuery;
    return goi(res, next, () => ThongKeSanService.getDoanhThuTongQuan(ksMa, query));
  },

  /** GET /api/thong-ke-san/doanh-thu/theo-thoi-gian */
  getDoanhThuTheoThoiGian: (req, res, next) => {
    const { ksMa, ...query } = req.validatedQuery;
    return goi(res, next, () => ThongKeSanService.getDoanhThuTheoThoiGian(ksMa, query), true);
  },

  /** GET /api/thong-ke-san/doanh-thu/theo-nhom */
  getDoanhThuTheoNhom: (req, res, next) => {
    const { ksMa, ...query } = req.validatedQuery;
    return goi(res, next, () => ThongKeSanService.getDoanhThuTheoNhom(ksMa, query), true);
  },

  /** GET /api/thong-ke-san/loc-danh-gia */
  getBoLocDanhGia: (req, res, next) => {
    const { ksMa } = req.validatedQuery;
    return goi(res, next, () => ThongKeSanService.getBoLocDanhGia(ksMa));
  },

  /** GET /api/thong-ke-san/danh-gia/tong-quan */
  getDanhGiaTongQuan: (req, res, next) => {
    const { ksMa, ...query } = req.validatedQuery;
    return goi(res, next, () => ThongKeSanService.getDanhGiaTongQuan(ksMa, query));
  },

  /** GET /api/thong-ke-san/danh-gia/theo-thoi-gian */
  getDanhGiaTheoThoiGian: (req, res, next) => {
    const { ksMa, ...query } = req.validatedQuery;
    return goi(res, next, () => ThongKeSanService.getDanhGiaTheoThoiGian(ksMa, query), true);
  },

  /** GET /api/thong-ke-san/danh-gia/theo-nhom */
  getDanhGiaTheoNhom: (req, res, next) => {
    const { ksMa, ...query } = req.validatedQuery;
    return goi(res, next, () => ThongKeSanService.getDanhGiaTheoNhom(ksMa, query), true);
  },
};

module.exports = ThongKeSanController;
