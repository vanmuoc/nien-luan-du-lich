// Nhận Request, Trả Response
const AuthService = require('../../services/khachsan/authService');
const { getHotelId, resolveHotelId } = require('../../middlewares/auth');

const AuthController = {
  // Xử lý API Đăng ký
  register: async (req, res, next) => {
    try {
      const result = await AuthService.registerKhachSan(req.body);
      res.status(201).json({
        message: 'Đăng ký tài khoản khách sạn thành công!',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  // Xử lý API Đăng nhập
  login: async (req, res, next) => {
    try {
      const { KS_Email, password } = req.body;
      const result = await AuthService.loginKhachSan(KS_Email, password);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  getProfile: async (req, res, next) => {
    try {
      // Khách sạn chỉ đọc hồ sơ của mình; admin được đọc theo :id (BE-AUTH-10)
      const data = await AuthService.getProfile(resolveHotelId(req));
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  },

  updateProfile: async (req, res, next) => {
    try {
      const result = await AuthService.updateProfile(getHotelId(req), req.body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  getAddress: async (req, res, next) => {
    try {
      const data = await AuthService.getAddress(resolveHotelId(req));
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  },

  updateAddress: async (req, res, next) => {
    try {
      const result = await AuthService.updateAddress(getHotelId(req), req.body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = AuthController;
