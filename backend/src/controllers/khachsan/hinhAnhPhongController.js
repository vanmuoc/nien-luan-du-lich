// src/controllers/khachsan/hinhAnhPhongController.js
const HinhAnhPhongService = require('../../services/khachsan/hinhAnhPhongService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, created, noContent } = require('../../shared/http/respond');
const { publicUrl, cleanupUploadedFiles } = require('../../middlewares/upload');
const { AppError } = require('../../shared/errors/AppError');

const FOLDER = 'hinhanh_phong';

const HinhAnhPhongController = {
  getByPhong: async (req, res, next) => {
    try {
      const data = await HinhAnhPhongService.getAllByPhong(
        getHotelId(req),
        req.validatedQuery.phongMa
      );
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  /** Upload một ảnh tạm, trả URL tĩnh cho form tạo phòng dùng lại. */
  upload: async (req, res, next) => {
    try {
      const url = publicUrl(FOLDER, req.file);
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

  addImages: async (req, res, next) => {
    try {
      const files = req.files || [];
      if (!files.length) {
        return next(
          AppError.validation([{ field: 'images', message: 'Vui lòng chọn ít nhất một ảnh' }])
        );
      }

      const { phong_ma: phongMa, metadata } = req.body;
      const images = files.map((file, index) => ({
        link: publicUrl(FOLDER, file),
        mota: metadata[index]?.mota ?? null,
        anhchinh: metadata[index]?.anhchinh === true,
      }));

      const data = await HinhAnhPhongService.addImages(getHotelId(req), {
        phong_ma: phongMa,
        images,
      });
      return created(res, data, 'Thêm ảnh phòng thành công');
    } catch (error) {
      cleanupUploadedFiles(FOLDER, req);
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await HinhAnhPhongService.updateImage(
        getHotelId(req),
        req.params.id,
        req.body
      );
      return ok(res, data, 'Cập nhật ảnh phòng thành công');
    } catch (error) {
      return next(error);
    }
  },

  updateOrder: async (req, res, next) => {
    try {
      const { phongMa, items } = req.body;
      await HinhAnhPhongService.updateOrder(getHotelId(req), phongMa, items);
      return ok(res, null, 'Cập nhật thứ tự ảnh thành công');
    } catch (error) {
      return next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      await HinhAnhPhongService.removeImage(getHotelId(req), req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = HinhAnhPhongController;
