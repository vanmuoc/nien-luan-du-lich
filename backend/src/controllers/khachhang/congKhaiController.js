// src/controllers/khachhang/congKhaiController.js
const PhongCongKhaiService = require('../../services/khachhang/phongCongKhaiService');
const DiemDenService = require('../../services/khachhang/diemDenService');
const { ok, paginated } = require('../../shared/http/respond');

const CongKhaiController = {
  /** GET /api/cong-khai/phong */
  getDanhSachPhong: async (req, res, next) => {
    try {
      const { data, meta } = await PhongCongKhaiService.getDanhSachPhong(
        req.validatedQuery || {}
      );
      return paginated(res, data, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/cong-khai/diem-den?q= — gợi ý tỉnh/thành + khách sạn cho thanh tìm kiếm. */
  getDiemDen: async (req, res, next) => {
    try {
      const { q } = req.validatedQuery || {};
      const data = await DiemDenService.getGoiY(q);
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/cong-khai/phong/:phongMa */
  getChiTietPhong: async (req, res, next) => {
    try {
      const { soNgay } = req.validatedQuery || {};
      const data = await PhongCongKhaiService.getChiTietPhong(req.params.phongMa, soNgay);
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/cong-khai/khachsan/:ksMa — hồ sơ khách sạn + bộ lọc (UC-KH-KHACHSAN-01) */
  getChiTietKhachSan: async (req, res, next) => {
    try {
      const data = await PhongCongKhaiService.getChiTietKhachSan(req.params.ksMa);
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/cong-khai/khachsan/:ksMa/dich-vu — dịch vụ công khai, phân trang server */
  getDichVuKhachSan: async (req, res, next) => {
    try {
      const { data, meta } = await PhongCongKhaiService.getDichVuKhachSan(
        req.params.ksMa,
        req.validatedQuery || {}
      );
      return paginated(res, data, meta);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = CongKhaiController;
