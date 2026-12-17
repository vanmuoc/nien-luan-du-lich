// src/controllers/khachsan/giaPhongController.js
const GiaPhongService = require('../../services/khachsan/giaPhongService');
const { getHotelId } = require('../../middlewares/auth');
const { ok } = require('../../shared/http/respond');

const GiaPhongController = {
  getCauHinhGia: async (req, res, next) => {
    try {
      const data = await GiaPhongService.getCauHinhGia(getHotelId(req), req.validatedQuery.phongMa);
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  saveGiaMacDinh: async (req, res, next) => {
    try {
      const { phongMa, dataArray, ngayBatDau } = req.body;
      const data = await GiaPhongService.saveGiaMacDinh(
        getHotelId(req),
        phongMa,
        dataArray,
        ngayBatDau
      );
      return ok(
        res,
        data,
        data.so_chen_truoc > 0
          ? `Lưu giá mặc định thành công, đã thêm giá bán trước cho ${data.so_chen_truoc} khung giờ`
          : 'Lưu giá mặc định thành công'
      );
    } catch (error) {
      return next(error);
    }
  },

  saveDotGia: async (req, res, next) => {
    try {
      await GiaPhongService.saveDotGia(getHotelId(req), req.body.phongMa, req.body.data);
      return ok(res, null, 'Lưu đợt giá thành công');
    } catch (error) {
      return next(error);
    }
  },

  deleteDotGia: async (req, res, next) => {
    try {
      const { phongMa, tenDot } = req.validatedQuery;
      await GiaPhongService.deleteDotGia(getHotelId(req), phongMa, tenDot);
      return ok(res, null, 'Đã xóa đợt giá');
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = GiaPhongController;
