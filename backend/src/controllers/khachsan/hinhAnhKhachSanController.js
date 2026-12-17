// src/controllers/khachsan/hinhAnhKhachSanController.js
const HinhAnhKhachSanService = require('../../services/khachsan/hinhAnhKhachSanService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, created, noContent } = require('../../shared/http/respond');
const { publicUrl, cleanupUploadedFiles } = require('../../middlewares/upload');
const { AppError } = require('../../shared/errors/AppError');

const FOLDER = 'hinhanh_khachsan';

const HinhAnhKhachSanController = {
  /** GET /api/hinh-anh-khach-san — ảnh giới thiệu của khách sạn đang đăng nhập. */
  getAll: async (req, res, next) => {
    try {
      const data = await HinhAnhKhachSanService.getAll(getHotelId(req));
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  /** POST /api/hinh-anh-khach-san — thêm nhiều ảnh (multipart `images` + `metadata`). */
  addImages: async (req, res, next) => {
    try {
      const files = req.files || [];
      if (!files.length) {
        return next(
          AppError.validation([{ field: 'images', message: 'Vui lòng chọn ít nhất một ảnh' }])
        );
      }

      const { metadata } = req.body;
      const images = files.map((file, index) => ({
        link: publicUrl(FOLDER, file),
        mota: metadata[index]?.mota ?? null,
        anhchinh: metadata[index]?.anhchinh === true,
      }));

      const data = await HinhAnhKhachSanService.addImages(getHotelId(req), { images });
      return created(res, data, 'Thêm ảnh khách sạn thành công');
    } catch (error) {
      cleanupUploadedFiles(FOLDER, req);
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const data = await HinhAnhKhachSanService.updateImage(
        getHotelId(req),
        req.params.id,
        req.body
      );
      return ok(res, data, 'Cập nhật ảnh khách sạn thành công');
    } catch (error) {
      return next(error);
    }
  },

  updateOrder: async (req, res, next) => {
    try {
      const { items } = req.body;
      await HinhAnhKhachSanService.updateOrder(getHotelId(req), items);
      return ok(res, null, 'Cập nhật thứ tự ảnh thành công');
    } catch (error) {
      return next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      await HinhAnhKhachSanService.removeImage(getHotelId(req), req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = HinhAnhKhachSanController;
