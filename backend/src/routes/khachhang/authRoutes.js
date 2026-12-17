// src/routes/khachhang/authRoutes.js
const express = require('express');
const router = express.Router();

const AuthController = require('../../controllers/khachhang/authController');
const AccountController = require('../../controllers/khachhang/accountController');
const DatPhongController = require('../../controllers/khachhang/datPhongController');
const DanhGiaController = require('../../controllers/khachhang/danhGiaController');
const ThanhToanController = require('../../controllers/khachhang/thanhToanController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const { loginRateLimit } = require('../../middlewares/loginRateLimit');
const { createImageListHandler } = require('../../middlewares/upload');
const {
  validateCustomerRegister,
  validateCustomerLogin,
} = require('../../validators/khachhang/authValidator');
const {
  validateCustomerProfileUpdate,
  validateCustomerPasswordUpdate,
  validateCustomerAddress,
} = require('../../validators/khachhang/accountValidator');
const {
  validateTaoDon,
  validateHdksMa,
  validateDonCuaToiQuery,
} = require('../../validators/khachhang/datPhongValidator');
const {
  validateDanhGiaBody,
  validateTieuChiBody,
  validateTieuChiParam,
  validateMaTrenUrl,
} = require('../../validators/khachhang/danhGiaValidator');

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

// Đơn đặt phòng của khách (UC-KH-DATPHONG-03, UC-KH-TAIKHOAN-03)
const hdksMaParam = validateParam('hdksMa', validateHdksMa);
router.post(
  '/customer/orders',
  ...customerOnly,
  validate(validateTaoDon),
  DatPhongController.taoDon
);
router.get(
  '/customer/orders',
  ...customerOnly,
  validateQuery(validateDonCuaToiQuery),
  DatPhongController.getDanhSach
);
router.get('/customer/orders/:hdksMa', ...customerOnly, hdksMaParam, DatPhongController.getChiTiet);

// Thanh toán QR của một đơn (UC-KH-THANHTOAN-01): tạo/lấy lại giao dịch + hỏi trạng thái
router.post(
  '/customer/orders/:hdksMa/payment',
  ...customerOnly,
  hdksMaParam,
  ThanhToanController.taoThanhToan
);
router.get(
  '/customer/orders/:hdksMa/payment',
  ...customerOnly,
  hdksMaParam,
  ThanhToanController.getTrangThai
);

// Khách đánh giá phòng, dịch vụ, vệ sinh, phục vụ của đơn đã thanh toán
// (UC-KH-DANHGIA-01/02). Ảnh gửi riêng sau khi nhận xét tồn tại (DG-13).
const uploadAnhDanhGia = createImageListHandler('danh-gia', 'dg', 10);
router.get(
  '/customer/orders/:hdksMa/danh-gia',
  ...customerOnly,
  hdksMaParam,
  DanhGiaController.getCuaDon
);
router.post(
  '/customer/orders/:hdksMa/danh-gia',
  ...customerOnly,
  hdksMaParam,
  validate(validateDanhGiaBody),
  DanhGiaController.taoDanhGia
);
router.post(
  '/customer/orders/:hdksMa/danh-gia/tieu-chi',
  ...customerOnly,
  hdksMaParam,
  validate(validateTieuChiBody),
  DanhGiaController.taoTieuChi
);
router.post(
  '/customer/orders/:hdksMa/danh-gia/phong/:phongMa/hinh-anh',
  ...customerOnly,
  hdksMaParam,
  validateParam('phongMa', validateMaTrenUrl),
  uploadAnhDanhGia,
  DanhGiaController.themAnhPhong
);
router.post(
  '/customer/orders/:hdksMa/danh-gia/dichvu/:dvksMa/hinh-anh',
  ...customerOnly,
  hdksMaParam,
  validateParam('dvksMa', validateMaTrenUrl),
  uploadAnhDanhGia,
  DanhGiaController.themAnhDichVu
);
router.post(
  '/customer/orders/:hdksMa/danh-gia/tieu-chi/:loai/hinh-anh',
  ...customerOnly,
  hdksMaParam,
  validateParam('loai', validateTieuChiParam),
  uploadAnhDanhGia,
  DanhGiaController.themAnhTieuChi
);

// Khách huỷ đơn khi chưa thanh toán (đóng mã QR ⇒ hoàn tồn, TTD02)
router.post(
  '/customer/orders/:hdksMa/cancel',
  ...customerOnly,
  hdksMaParam,
  ThanhToanController.huyDon
);

module.exports = router;
