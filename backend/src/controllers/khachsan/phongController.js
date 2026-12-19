// src/controllers/khachsan/phongController.js
const PhongService = require('../../services/khachsan/phongService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, created, paginated } = require('../../shared/http/respond');
const { publicUrl } = require('../../middlewares/upload');
const { AppError } = require('../../shared/errors/AppError');

const PhongController = {
  getAll: async (req, res, next) => {
    try {
      // ks_ma lấy từ token, không tin query (BE-AUTH-10)
      const data = await PhongService.getAll(getHotelId(req), req.validatedQuery.tangStt);
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await PhongService.getPage(getHotelId(req), req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** Đếm phòng của tầng theo trạng thái — 3 badge dashboard (UC-KS-PHONG-01). */
  getStats: async (req, res, next) => {
    try {
      const data = await PhongService.getStats(getHotelId(req), req.validatedQuery.tangStt);
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  /** Đếm phòng theo khu + tầng cho cây chọn Khu → Tầng (UC-KS-PHONG-02). */
  getTreeStats: async (req, res, next) => {
    try {
      const data = await PhongService.getTreeStats(getHotelId(req));
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  /** Chi tiết phòng + phòng cha/con cho cột chọn phòng (UC-KS-PHONG-01). */
  getById: async (req, res, next) => {
    try {
      const data = await PhongService.getRoom(getHotelId(req), req.params.id);
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const data = await PhongService.create(getHotelId(req), req.body);
      const message =
        req.body.mode === 'bulk'
          ? `Đã thêm ${data.length} phòng thành công`
          : 'Thêm phòng thành công';
      return created(res, data, message);
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await PhongService.update(getHotelId(req), req.params.id, req.body);
      return ok(res, data, 'Cập nhật phòng thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      const result = await PhongService.delete(getHotelId(req), req.params.id);
      return ok(res, null, result.message);
    } catch (error) {
      return next(error);
    }
  },

  submitForApproval: async (req, res, next) => {
    try {
      const result = await PhongService.submitForApproval(
        getHotelId(req),
        req.params.id,
        req.body.yeu_cau_ks
      );
      return ok(res, null, result.message);
    } catch (error) {
      return next(error);
    }
  },

  bulkUpdateGia: async (req, res, next) => {
    try {
      const { phongMas, dataArray, ngayApDung } = req.body;
      const data = await PhongService.bulkUpdateGia(
        getHotelId(req),
        phongMas,
        dataArray,
        ngayApDung
      );
      const message =
        data.so_cap_nhat === 0
          ? `Không có thay đổi: ${data.so_giu_nguyen} phòng đã có đúng giá này`
          : `Đã cập nhật ${data.so_cap_nhat}/${data.so_phong} phòng` +
            (data.so_chen_truoc > 0
              ? `, ${data.so_chen_truoc} phòng được thêm giá bán trước`
              : '') +
            (data.so_giu_nguyen > 0 ? `, ${data.so_giu_nguyen} phòng đã có giá này` : '');
      return ok(res, data, message);
    } catch (error) {
      return next(error);
    }
  },

  /** Tổng hợp khung giờ + giá tại ngày áp dụng của các phòng đang chọn (UC-KS-PHONG-02). */
  bulkGiaSummary: async (req, res, next) => {
    try {
      const data = await PhongService.getBulkGiaSummary(
        getHotelId(req),
        req.validatedQuery.phongMas,
        req.validatedQuery.ngay
      );
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  bulkUpdateTienNghi: async (req, res, next) => {
    try {
      const { phongMas, tn_ma, mota, anhchinh } = req.body;
      const count = await PhongService.bulkUpdateTienNghi(
        getHotelId(req),
        phongMas,
        tn_ma,
        mota,
        anhchinh === true || anhchinh === 'true',
        publicUrl('tiennghi_phong', req.file)
      );
      return ok(res, null, `Đã thêm tiện nghi cho ${count} phòng`);
    } catch (error) {
      return next(error);
    }
  },

  /** Upload một ảnh tiện nghi, trả URL tĩnh để form dùng lại. */
  uploadImage: async (req, res, next) => {
    try {
      const url = publicUrl('tiennghi_phong', req.file);
      if (!url) {
        return next(
          AppError.validation([{ field: 'image', message: 'Không có file nào được tải lên' }])
        );
      }
      return created(res, { url });
    } catch (error) {
      return next(error);
    }
  },

  /** Admin xem phòng của khách sạn bất kỳ; khách sạn chỉ xem của mình (BE-AUTH-10, FE-PAG-01). */
  getByKhachSan: async (req, res, next) => {
    try {
      const ksMa = req.auth?.role === 'admin' ? req.params.ksMa : getHotelId(req);
      const { items, meta } = await PhongService.getByKhachSan(ksMa, req.validatedQuery);
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** Số liệu bộ lọc phòng của một khách sạn (UC-ADM-KHACHSAN-02). */
  getBoLoc: async (req, res, next) => {
    try {
      const ksMa = req.auth?.role === 'admin' ? req.params.ksMa : getHotelId(req);
      return ok(res, await PhongService.getBoLoc(ksMa, req.validatedQuery));
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = PhongController;
