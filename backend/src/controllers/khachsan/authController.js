// src/controllers/khachsan/authController.js
const AuthService = require('../../services/khachsan/authService');
const { getHotelId, resolveHotelId } = require('../../middlewares/auth');
const { ok, created } = require('../../shared/http/respond');

const AuthController = {
  register: async (req, res, next) => {
    try {
      const result = await AuthService.registerKhachSan(req.body);
      return created(res, result, 'Đăng ký tài khoản khách sạn thành công');
    } catch (error) {
      return next(error);
    }
  },

  login: async (req, res, next) => {
    try {
      const { KS_Email, password } = req.body;
      const result = await AuthService.loginKhachSan(KS_Email, password);
      return ok(res, result);
    } catch (error) {
      return next(error);
    }
  },

  getProfile: async (req, res, next) => {
    try {
      // Khách sạn chỉ đọc hồ sơ của mình; admin được đọc theo :id (BE-AUTH-10)
      const data = await AuthService.getProfile(resolveHotelId(req));
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  updateProfile: async (req, res, next) => {
    try {
      const result = await AuthService.updateProfile(getHotelId(req), req.body);
      return ok(res, result, 'Cập nhật hồ sơ thành công');
    } catch (error) {
      return next(error);
    }
  },

  getAddress: async (req, res, next) => {
    try {
      const data = await AuthService.getAddress(resolveHotelId(req));
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  updateAddress: async (req, res, next) => {
    try {
      const result = await AuthService.updateAddress(getHotelId(req), req.body);
      return ok(res, result, 'Cập nhật địa chỉ thành công');
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = AuthController;
