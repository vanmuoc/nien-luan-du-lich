// src/routes/san/phiSanThuRoutes.js
const express = require('express');
const Controller = require('../../controllers/san/phiSanThuController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateTtpsMa,
  validatePhiSanQuery,
} = require('../../validators/san/phiSanValidator');

const router = express.Router();

// Sổ thu phí sàn: chỉ quản trị sàn (BE-AUTH-01/10)
router.use(verifyToken, requireRole('admin'));

const ttpsMaParam = validateParam('ttpsMa', validateTtpsMa);

// Đặt trước `/:ttpsMa` để không bị hiểu là mã phiếu
router.get('/tong-hop', Controller.getTongHop);
router.post('/chot', Controller.chotDenHan);

router.get('/', validateQuery(validatePhiSanQuery), Controller.getPage);

router.get(
  '/:ttpsMa/don',
  ttpsMaParam,
  validateQuery(validatePhiSanQuery),
  Controller.getDonCuaPhieu
);
router.get('/:ttpsMa', ttpsMaParam, Controller.getChiTiet);

module.exports = router;
