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

/**
 * Validate query string, gán kết quả vào `req.validatedQuery`.
 * Express 5 không cho ghi đè `req.query` nên không dùng lại tên đó.
 *
 * @param {(query:any)=>any} fn
 * @returns {import('express').RequestHandler}
 */
function validateQuery(fn) {
  return (req, res, next) => {
    try {
      req.validatedQuery = fn(req.query || {});
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

/**
 * Validate một tham số trên URL (ví dụ `:id`), ghi lại `req.params`.
 * Express 5 có thể coi `req.params` là getter nên gán cả object thay vì từng key.
 *
 * @param {string} name tên param, ví dụ 'id'
 * @param {(raw:any)=>any} fn
 * @returns {import('express').RequestHandler}
 */
function validateParam(name, fn) {
  return (req, res, next) => {
    try {
      req.params = { ...req.params, [name]: fn(req.params[name]) };
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = { validate, validateQuery, validateParam };
