// src/routes/khachsan/phiSanKhachSanRoutes.js
const express = require('express');
const Controller = require('../../controllers/khachsan/phiSanKhachSanController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateTtpsMa,
  validatePhiSanQuery,
} = require('../../validators/san/phiSanValidator');

const router = express.Router();

// Chỉ khách sạn đang đăng nhập; `ks_ma` lấy từ token (BE-AUTH-10, SEC-10)
router.use(verifyToken, requireRole('hotel'));

const ttpsMaParam = validateParam('ttpsMa', validateTtpsMa);

router.get('/tong-hop', Controller.getTongHop);
router.post('/lap-phieu', Controller.lapPhieuNgay);
router.get('/', validateQuery(validatePhiSanQuery), Controller.getPage);
router.get(
  '/:ttpsMa/don',
  ttpsMaParam,
  validateQuery(validatePhiSanQuery),
  Controller.getDonCuaPhieu
);
// "Tạo mã mới": gia hạn mã QR thêm 15 phút, giữ nguyên số tiền/nội dung (PHISAN-13)
router.post('/:ttpsMa/ma-moi', ttpsMaParam, Controller.taoMaMoi);
router.get('/:ttpsMa', ttpsMaParam, Controller.getChiTiet);

module.exports = router;
