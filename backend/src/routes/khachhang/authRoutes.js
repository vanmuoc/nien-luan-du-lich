// src/routes/khachhang/authRoutes.js
const express = require('express');
const router = express.Router();

const AuthController = require('../../controllers/khachhang/authController');
const AccountController = require('../../controllers/khachhang/accountController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate } = require('../../middlewares/validate');
const { loginRateLimit } = require('../../middlewares/loginRateLimit');
const {
  validateCustomerRegister,
  validateCustomerLogin,
} = require('../../validators/khachhang/authValidator');
const {
  validateCustomerProfileUpdate,
  validateCustomerPasswordUpdate,
  validateCustomerAddress,
} = require('../../validators/khachhang/accountValidator');

// Công khai (không cần token): đăng ký / đăng nhập khách hàng (UC-KH-TAIKHOAN-01)
router.post('/customer/register', validate(validateCustomerRegister), AuthController.register);
router.post('/customer/login', loginRateLimit, validate(validateCustomerLogin), AuthController.login);

// Trang tài khoản: chỉ khách hàng đang đăng nhập, `:id` lấy từ token (UC-KH-TAIKHOAN-02)
const customerOnly = [verifyToken, requireRole('customer')];
router.get('/customer/profile', ...customerOnly, AccountController.getProfile);
router.put(
  '/customer/profile',
  ...customerOnly,
  validate(validateCustomerProfileUpdate),
  AccountController.updateProfile
);
router.put(
  '/customer/password',
  ...customerOnly,
  validate(validateCustomerPasswordUpdate),
  AccountController.changePassword
);
router.put(
  '/customer/address',
  ...customerOnly,
  validate(validateCustomerAddress),
  AccountController.updateAddress
);

module.exports = router;
