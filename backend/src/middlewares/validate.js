// src/middlewares/validate.js
/**
 * Bọc hàm validator thuần (không dùng thư viện schema) — BE-VL-06..08.
 * Validator trả dữ liệu đã chuẩn hóa và ném AppError('VALIDATION_ERROR', 422, ...).
 *
 * @param {(body:any)=>any} fn
 * @returns {import('express').RequestHandler}
 */
function validate(fn) {
  return (req, res, next) => {
    try {
      req.body = fn(req.body);
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = { validate };
