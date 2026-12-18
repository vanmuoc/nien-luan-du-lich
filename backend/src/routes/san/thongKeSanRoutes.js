// src/routes/san/thongKeSanRoutes.js
const express = require('express');
const Controller = require('../../controllers/san/thongKeSanController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validateQuery } = require('../../middlewares/validate');
const {
  validateDoanhThuTongQuanQuery,
  validateDoanhThuThoiGianQuery,
  validateDoanhThuNhomQuery,
  validateDanhGiaTongQuanQuery,
  validateDanhGiaThoiGianQuery,
  validateDanhGiaNhomQuery,
  validateLocDanhGiaQuery,
} = require('../../validators/san/thongKeSanValidator');

const router = express.Router();

// Chỉ quản trị sàn; `ksMa` là **bộ lọc** (null = toàn sàn), không phải danh tính (BE-AUTH-10).
router.use(verifyToken, requireRole('admin'));

// Bộ lọc dùng chung của 2 trang thống kê
router.get('/khach-san', Controller.getKhachSan);
router.get('/loc-danh-gia', validateQuery(validateLocDanhGiaQuery), Controller.getBoLocDanhGia);

// Thống kê doanh thu (UC-ADM-THONGKE-01)
router.get(
  '/doanh-thu/tong-quan',
  validateQuery(validateDoanhThuTongQuanQuery),
  Controller.getDoanhThuTongQuan
);
router.get(
  '/doanh-thu/theo-thoi-gian',
  validateQuery(validateDoanhThuThoiGianQuery),
  Controller.getDoanhThuTheoThoiGian
);
router.get(
  '/doanh-thu/theo-nhom',
  validateQuery(validateDoanhThuNhomQuery),
  Controller.getDoanhThuTheoNhom
);

// Thống kê nhận xét (UC-ADM-THONGKE-01)
router.get(
  '/danh-gia/tong-quan',
  validateQuery(validateDanhGiaTongQuanQuery),
  Controller.getDanhGiaTongQuan
);
router.get(
  '/danh-gia/theo-thoi-gian',
  validateQuery(validateDanhGiaThoiGianQuery),
  Controller.getDanhGiaTheoThoiGian
);
router.get(
  '/danh-gia/theo-nhom',
  validateQuery(validateDanhGiaNhomQuery),
  Controller.getDanhGiaTheoNhom
);

module.exports = router;
