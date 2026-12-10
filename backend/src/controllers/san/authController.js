// Nhận Request, Trả Response
const AuthService = require('../../services/san/authService');
const { AppError } = require('../../shared/errors/AppError');

const AuthController = {
  // Xử lý API Đăng ký
  register: async (req, res, next) => {
    try {
      const result = await AuthService.registerSan(req.body);
      res.status(201).json({
        message: 'Đăng ký tài khoản Sàn thành công!',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  // Xử lý API Đăng nhập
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
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = AuthController;
