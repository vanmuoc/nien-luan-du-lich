// src/controllers/khachsan/thongKeKSController.js
const ThongKeKSService = require('../../services/khachsan/thongKeKSService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, paginated } = require('../../shared/http/respond');

/** Thống kê doanh thu + bộ lọc nhận xét của khách sạn (UC-KS-THONGKE-01/02). */
const ThongKeKSController = {
  /** GET /api/thong-ke-ks/doanh-thu/tong-quan */
  getDoanhThuTongQuan: async (req, res, next) => {
    try {
      const data = await ThongKeKSService.getTongQuan(getHotelId(req), req.validatedQuery);
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/thong-ke-ks/doanh-thu/theo-thoi-gian?nhom=ngay|thang|nam */
  getDoanhThuTheoThoiGian: async (req, res, next) => {
    try {
      const { items, meta } = await ThongKeKSService.getTheoThoiGian(
        getHotelId(req),
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/thong-ke-ks/doanh-thu/theo-nhom?nhom=khu|... */
  getDoanhThuTheoNhom: async (req, res, next) => {
    try {
      const { items, meta } = await ThongKeKSService.getTheoNhom(
        getHotelId(req),
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/thong-ke-ks/loc-danh-gia - khu/phòng/dịch vụ/danh mục cho bộ lọc. */
  getBoLocDanhGia: async (req, res, next) => {
    try {
      return ok(res, await ThongKeKSService.getBoLocDanhGia(getHotelId(req)));
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = ThongKeKSController;
