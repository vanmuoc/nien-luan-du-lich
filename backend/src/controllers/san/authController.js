// src/controllers/san/authController.js
const AuthService = require('../../services/san/authService');
const { AppError } = require('../../shared/errors/AppError');
const { ok, created } = require('../../shared/http/respond');

const AuthController = {
  register: async (req, res, next) => {
    try {
      const result = await AuthService.registerSan(req.body);
      return created(res, result, 'Đăng ký tài khoản sàn thành công');
    } catch (error) {
      return next(error);
    }
  },

  login: async (req, res, next) => {
    try {
      const { STMDTL_Email, password } = req.body;
      if (!STMDTL_Email || !password) {
        throw AppError.validation(
          [{ field: 'password', message: 'Vui lòng nhập đầy đủ Email và Mật khẩu' }],
          'Vui lòng nhập đầy đủ Email và Mật khẩu.'
        );
      }

      const result = await AuthService.loginSan(STMDTL_Email, password);
      return ok(res, result);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = AuthController;
