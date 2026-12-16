// src/controllers/khachsan/taiKhoanNhanTienController.js
const TaiKhoanNhanTienService = require('../../services/khachsan/taiKhoanNhanTienService');
const { getHotelId } = require('../../middlewares/auth');
const { getBaseUrl } = require('../../shared/http/baseUrl');
const { ok, created, paginated, noContent } = require('../../shared/http/respond');

/**
 * Khách sạn cấu hình tài khoản ngân hàng nhận tiền + webhook SePay
 * (UC-KS-TAIKHOAN-02). `ks_ma` luôn lấy từ token (`getHotelId`) — SEC-10.
 */
const TaiKhoanNhanTienController = {
  /** GET /api/tai-khoan-nhan-tien */
  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await TaiKhoanNhanTienService.getPage(
        getHotelId(req),
        req.validatedQuery,
        getBaseUrl(req)
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/tai-khoan-nhan-tien/:nhgMa */
  getById: async (req, res, next) => {
    try {
      return ok(
        res,
        await TaiKhoanNhanTienService.getByNganHang(
          getHotelId(req),
          req.params.nhgMa,
          getBaseUrl(req)
        )
      );
    } catch (error) {
      return next(error);
    }
  },

  /** POST /api/tai-khoan-nhan-tien */
  create: async (req, res, next) => {
    try {
      const data = await TaiKhoanNhanTienService.create(
        getHotelId(req),
        req.body,
        getBaseUrl(req)
      );
      return created(res, data, 'Đã thêm tài khoản nhận tiền');
    } catch (error) {
      return next(error);
    }
  },

  /** PUT /api/tai-khoan-nhan-tien/:nhgMa */
  update: async (req, res, next) => {
    try {
      return ok(
        res,
        await TaiKhoanNhanTienService.update(
          getHotelId(req),
          req.params.nhgMa,
          req.body,
          getBaseUrl(req)
        ),
        'Đã lưu tài khoản nhận tiền'
      );
    } catch (error) {
      return next(error);
    }
  },

  /** PUT /api/tai-khoan-nhan-tien/:nhgMa/mac-dinh */
  datMacDinh: async (req, res, next) => {
    try {
      return ok(
        res,
        await TaiKhoanNhanTienService.datMacDinh(
          getHotelId(req),
          req.params.nhgMa,
          getBaseUrl(req)
        ),
        'Đã đặt làm tài khoản nhận tiền mặc định'
      );
    } catch (error) {
      return next(error);
    }
  },

  /** PUT /api/tai-khoan-nhan-tien/:nhgMa/secret — lưu secret dán từ SePay */
  luuSecret: async (req, res, next) => {
    try {
      return ok(
        res,
        await TaiKhoanNhanTienService.luuSecret(
          getHotelId(req),
          req.params.nhgMa,
          req.body.secret,
          getBaseUrl(req)
        ),
        'Đã lưu webhook secret — hãy kiểm tra bằng “Gửi thử” trên my.sepay.vn'
      );
    } catch (error) {
      return next(error);
    }
  },

  /** DELETE /api/tai-khoan-nhan-tien/:nhgMa */
  remove: async (req, res, next) => {
    try {
      await TaiKhoanNhanTienService.remove(getHotelId(req), req.params.nhgMa);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = TaiKhoanNhanTienController;
