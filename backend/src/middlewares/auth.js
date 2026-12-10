// src/middlewares/auth.js
const jwt = require('jsonwebtoken');
const { AppError } = require('../shared/errors/AppError');
const { ROLES } = require('../shared/constants/roles');

/**
 * Gắn `req.auth = { id, role }` từ JWT (BE-AUTH-02).
 * Không đọc role từ body/query.
 */
function verifyToken(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new AppError('UNAUTHORIZED', 401, 'Vui lòng đăng nhập'));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.auth = { id: payload.id, role: payload.role };
    return next();
  } catch {
    return next(new AppError('UNAUTHORIZED', 401, 'Phiên đăng nhập đã hết hạn'));
  }
}

/**
 * Chặn theo role (BE-AUTH-01/10).
 * @param {...string} roles
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return next(new AppError('FORBIDDEN', 403, 'Bạn không có quyền thực hiện'));
    }
    return next();
  };
}

/**
 * Lấy `ks_ma` của khách sạn đang đăng nhập (BE-AUTH-10, SEC-10).
 * Không tin `ks_ma` từ query/body/params.
 * @param {import('express').Request} req
 * @returns {string}
 */
function getHotelId(req) {
  if (req.auth?.role !== ROLES.HOTEL || !req.auth.id) {
    throw new AppError('FORBIDDEN', 403, 'Bạn không có quyền thực hiện');
  }
  return req.auth.id;
}

/**
 * Mã khách sạn cần đọc: admin được đọc theo `:id`, khách sạn chỉ đọc của chính mình.
 * @param {import('express').Request} req
 * @returns {string}
 */
function resolveHotelId(req) {
  if (req.auth?.role === ROLES.ADMIN) {
    const id = String(req.params.id || '').trim();
    if (!id) throw AppError.validation([{ field: 'id', message: 'Thiếu mã khách sạn' }]);
    return id;
  }
  return getHotelId(req);
}

module.exports = { verifyToken, requireRole, getHotelId, resolveHotelId, ROLES };
