// src/controllers/khachhang/authController.js
const AuthService = require('../../services/khachhang/authService');
const { ok, created } = require('../../shared/http/respond');

const AuthController = {
  /** POST /api/auth/customer/register */
  register: async (req, res, next) => {
    try {
      const data = await AuthService.registerKhachHang(req.body);
      return created(res, data, 'Đăng ký tài khoản thành công');
    } catch (error) {
      return next(error);
    }
  },

  /** POST /api/auth/customer/login */
  login: async (req, res, next) => {
    try {
      const { KH_Email, password } = req.body;
      const data = await AuthService.loginKhachHang(KH_Email, password);
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = AuthController;
