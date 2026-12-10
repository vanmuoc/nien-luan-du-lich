const express = require('express');
const router = express.Router();
const AuthController = require('../../controllers/khachsan/authController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate } = require('../../middlewares/validate');
const { loginRateLimit } = require('../../middlewares/loginRateLimit');
const {
  validateHotelLogin,
  validateHotelRegister,
  validateHotelProfileUpdate,
  validateHotelAddress,
} = require('../../validators/khachsan/authValidator');

// Công khai: đăng ký / đăng nhập
router.post('/hotel/register', validate(validateHotelRegister), AuthController.register);
router.post('/hotel/login', loginRateLimit, validate(validateHotelLogin), AuthController.login);

// Hồ sơ & địa chỉ: chỉ khách sạn đang đăng nhập (BE-AUTH-10).
// :id trên URL được giữ để không đổi hợp đồng, nhưng controller bỏ qua và dùng token.
router.get('/address/:id', verifyToken, requireRole('admin', 'hotel'), AuthController.getAddress);
router.put(
  '/address/:id',
  verifyToken,
  requireRole('hotel'),
  validate(validateHotelAddress),
  AuthController.updateAddress
);
router.get('/profile/:id', verifyToken, requireRole('admin', 'hotel'), AuthController.getProfile);
router.put(
  '/profile/:id',
  verifyToken,
  requireRole('hotel'),
  validate(validateHotelProfileUpdate),
  AuthController.updateProfile
);

module.exports = router;
