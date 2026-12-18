// src/controllers/khachsan/danhGiaKSController.js
const DanhGiaKSService = require('../../services/khachsan/danhGiaKSService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, paginated } = require('../../shared/http/respond');

/** Khách sạn đọc + phản hồi nhận xét của mình (UC-KS-DANHGIA-02, UC-KS-THONGKE-02). */
const DanhGiaKSController = {
  /** GET /api/danh-gia-ks/tong-quan */
  getTongQuan: async (req, res, next) => {
    try {
      return ok(
        res,
        await DanhGiaKSService.getTongQuan(getHotelId(req), req.validatedQuery)
      );
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/danh-gia-ks */
  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await DanhGiaKSService.getPage(
        getHotelId(req),
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/danh-gia-ks/theo-thoi-gian?nhom=ngay|thang|nam */
  getTheoThoiGian: async (req, res, next) => {
    try {
      const { items, meta } = await DanhGiaKSService.getTheoThoiGian(
        getHotelId(req),
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/danh-gia-ks/theo-nhom?nhom=loai|sao|khu|phong|dichvu|danh_muc_dich_vu */
  getTheoNhom: async (req, res, next) => {
    try {
      const { items, meta } = await DanhGiaKSService.getTheoNhom(
        getHotelId(req),
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** PUT /api/danh-gia-ks/tieu-chi/:hdksMa/:loai/phan-hoi (vệ sinh/phục vụ) */
  phanHoiTieuChi: async (req, res, next) => {
    try {
      const data = await DanhGiaKSService.phanHoiTieuChi(getHotelId(req), {
        hdksMa: req.params.hdksMa,
        loai: req.params.loai,
        phanHoi: req.body.phan_hoi,
      });
      return ok(res, data, 'Đã gửi phản hồi');
    } catch (error) {
      return next(error);
    }
  },

  /** PUT /api/danh-gia-ks/:loai/:hdksMa/:maDoiTuong/phan-hoi */
  phanHoi: async (req, res, next) => {
    try {
      const data = await DanhGiaKSService.phanHoi(getHotelId(req), {
        loai: req.params.loai,
        hdksMa: req.params.hdksMa,
        maDoiTuong: req.params.maDoiTuong,
        phanHoi: req.body.phan_hoi,
      });
      return ok(res, data, 'Đã gửi phản hồi');
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = DanhGiaKSController;
