//Định tuyến API
const express = require('express');
const router = express.Router();
const AuthController = require('../../controllers/khachsan/authController');

// Route: POST /api/auth/admin/register
router.post('/hotel/register', AuthController.register);

// Route: POST /api/auth/admin/login
router.post('/hotel/login', AuthController.login);
router.get('/address/:id', AuthController.getAddress);
router.put('/address/:id', AuthController.updateAddress);
router.get('/profile/:id', AuthController.getProfile);
router.put('/profile/:id', AuthController.updateProfile);

module.exports = router;