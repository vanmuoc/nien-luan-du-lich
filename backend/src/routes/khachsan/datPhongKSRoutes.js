// src/routes/khachsan/datPhongKSRoutes.js
const express = require('express');
const DatPhongKSController = require('../../controllers/khachsan/datPhongKSController');
const CheckinKSController = require('../../controllers/khachsan/checkinKSController');
const CheckinDvksController = require('../../controllers/khachsan/checkinDvksController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateHdksMa,
  validateDonCuaKhachSanQuery,
} = require('../../validators/khachhang/datPhongValidator');
const {
  validateCheckinBody,
  validateKhachBody,
  validateCheckoutBody,
  validateDonViParam,
} = require('../../validators/khachsan/checkinKSValidator');
const {
  validateCheckinBody: validateCheckinDvksBody,
  validateDvksMaParam,
  validateNgayParam,
} = require('../../validators/khachsan/checkinDvksValidator');

const router = express.Router();

// Đơn của khách sạn đang đăng nhập (BE-AUTH-10, SEC-10)
router.use(verifyToken, requireRole('hotel'));

router.get(
  '/',
  validateQuery(validateDonCuaKhachSanQuery),
  DatPhongKSController.getPage
);
router.get(
  '/:hdksMa',
  validateParam('hdksMa', validateHdksMa),
  DatPhongKSController.getChiTiet
);

// Nhận phòng theo **suất** (UC-KS-CHECKIN-01, CI-11): lưu nhiều suất trong một lượt,
// mỗi suất kèm danh sách khách lưu trú (CI-21).
router.post(
  '/:hdksMa/checkin',
  validateParam('hdksMa', validateHdksMa),
  validate(validateCheckinBody),
  CheckinKSController.checkin
);
// Sửa **toàn bộ** danh sách khách của một suất đang ở (CI-24).
router.put(
  '/:hdksMa/checkin/:donVi/khach',
  validateParam('hdksMa', validateHdksMa),
  validateParam('donVi', validateDonViParam),
  validate(validateKhachBody),
  CheckinKSController.suaKhach
);
router.delete(
  '/:hdksMa/checkin/:donVi',
  validateParam('hdksMa', validateHdksMa),
  validateParam('donVi', validateDonViParam),
  CheckinKSController.huyCheckin
);

// Trả phòng theo **suất** (UC-KS-TRAPHONG-01, CI-13..CI-19): lưu nhiều suất trong một lượt.
router.post(
  '/:hdksMa/checkout',
  validateParam('hdksMa', validateHdksMa),
  validate(validateCheckoutBody),
  CheckinKSController.checkout
);
router.delete(
  '/:hdksMa/checkout/:donVi',
  validateParam('hdksMa', validateHdksMa),
  validateParam('donVi', validateDonViParam),
  CheckinKSController.huyCheckout
);

// Nhận **lượt dùng dịch vụ** của một đơn (UC-KS-CHECKINDV-01, DVCI-07) và huỷ lượt nhận nhầm
// (DVCI-09). `ngay` nằm trên URL để huỷ đúng lượt của đúng ngày.
router.post(
  '/:hdksMa/dich-vu/checkin',
  validateParam('hdksMa', validateHdksMa),
  validate(validateCheckinDvksBody),
  CheckinDvksController.checkin
);
router.delete(
  '/:hdksMa/dich-vu/checkin/:dvksMa/:ngay/:donVi',
  validateParam('hdksMa', validateHdksMa),
  validateParam('dvksMa', validateDvksMaParam),
  validateParam('ngay', validateNgayParam),
  validateParam('donVi', validateDonViParam),
  CheckinDvksController.huyCheckin
);

module.exports = router;
