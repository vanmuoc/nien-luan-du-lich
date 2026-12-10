const express = require('express');
const router = express.Router();
const AuthController = require('../../controllers/san/authController');
const { validate } = require('../../middlewares/validate');
const { loginRateLimit } = require('../../middlewares/loginRateLimit');
const {
  validateAdminLogin,
  validateAdminRegister,
} = require('../../validators/san/authValidator');

// Route: POST /api/auth/admin/register
router.post('/admin/register', validate(validateAdminRegister), AuthController.register);

// Route: POST /api/auth/admin/login
router.post('/admin/login', loginRateLimit, validate(validateAdminLogin), AuthController.login);

module.exports = router;
