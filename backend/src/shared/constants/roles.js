// src/shared/constants/roles.js
/**
 * Role của hệ thống. Role được suy ra từ BẢNG ĐĂNG NHẬP, không phải từ cột DB
 * (schema hiện tại không có cột role) - xem BE-AUTH-03 trong tài liệu.
 */
const ROLES = {
  ADMIN: 'admin',
  HOTEL: 'hotel',
  CUSTOMER: 'customer',
};

/** Tài khoản đăng nhập ở bảng nào → role tương ứng. */
const ROLE_BY_ACCOUNT = {
  santhuongmaidientudulich: ROLES.ADMIN,
  khachsan: ROLES.HOTEL,
  khachhang: ROLES.CUSTOMER,
};

module.exports = { ROLES, ROLE_BY_ACCOUNT };
