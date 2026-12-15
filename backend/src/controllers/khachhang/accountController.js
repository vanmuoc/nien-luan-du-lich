// src/controllers/khachhang/accountController.js
const AccountService = require('../../services/khachhang/accountService');
const { ok } = require('../../shared/http/respond');

const AccountController = {
  /** GET /api/auth/customer/profile */
  getProfile: async (req, res, next) => {
    try {
      return ok(res, await AccountService.getProfile(req.auth.id));
    } catch (error) {
      return next(error);
    }
  },

  /** PUT /api/auth/customer/profile */
  updateProfile: async (req, res, next) => {
    try {
      const data = await AccountService.updateProfile(req.auth.id, req.body);
      return ok(res, data, 'Đã cập nhật thông tin cá nhân');
    } catch (error) {
      return next(error);
    }
  },

  /** PUT /api/auth/customer/password */
  changePassword: async (req, res, next) => {
    try {
      await AccountService.changePassword(req.auth.id, req.body);
      return ok(res, null, 'Đổi mật khẩu thành công');
    } catch (error) {
      return next(error);
    }
  },

  /** PUT /api/auth/customer/address */
  updateAddress: async (req, res, next) => {
    try {
      const data = await AccountService.updateAddress(req.auth.id, req.body);
      return ok(res, data, 'Đã cập nhật địa chỉ');
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = AccountController;
