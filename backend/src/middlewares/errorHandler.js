// src/middlewares/errorHandler.js
const { AppError } = require('../shared/errors/AppError');
const { ERROR_CODES, PG_ERROR_MAP } = require('../shared/errors/codes');

/** Message tiếng Việt cho từng mã lỗi PostgreSQL đã map. */
const PG_MESSAGES = {
  FK_CONSTRAINT: 'Không thể thực hiện vì dữ liệu đang được tham chiếu',
  DUPLICATE_RESOURCE: 'Dữ liệu đã tồn tại',
  VALIDATION_ERROR: 'Dữ liệu không hợp lệ',
};

/**
 * Chuyển lỗi PostgreSQL sang lỗi nghiệp vụ (BE-SV-05).
 * Không bao giờ trả `error.message` thô của PostgreSQL (BE-CT-05, SEC-06).
 */
function fromDatabaseError(error) {
  const code = PG_ERROR_MAP[error.code];
  if (!code) return null;
  return new AppError(code, ERROR_CODES[code], PG_MESSAGES[code]);
}

/** Middleware 404 cho route không tồn tại. */
function notFound(req, res, next) {
  next(new AppError('NOT_FOUND', 404, `Không tìm thấy đường dẫn ${req.method} ${req.originalUrl}`));
}

/**
 * Xử lý lỗi tập trung — đặt SAU tất cả route (BE-LOG-04).
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  if (error instanceof AppError) {
    return res.status(error.status).json({
      code: error.code,
      message: error.message,
      ...(error.errors && error.errors.length ? { errors: error.errors } : {}),
    });
  }

  if (error && error.name === 'JsonWebTokenError') {
    return res.status(401).json({ code: 'UNAUTHORIZED', message: 'Phiên đăng nhập không hợp lệ' });
  }

  if (error && error.name === 'MulterError') {
    const message =
      error.code === 'LIMIT_FILE_SIZE'
        ? 'File vượt quá dung lượng cho phép'
        : 'File tải lên không hợp lệ';
    return res.status(422).json({ code: 'INVALID_FILE', message });
  }

  const databaseError = fromDatabaseError(error);
  if (databaseError) {
    return res.status(databaseError.status).json({
      code: databaseError.code,
      message: databaseError.message,
    });
  }

  // 5xx: log kỹ thuật, trả message chung (BE-LOG-02, DATA 5xx)
  console.error(
    '[UNHANDLED]',
    req.method,
    req.originalUrl,
    error?.code || '',
    error?.message || error
  );
  return res.status(500).json({
    code: 'INTERNAL_ERROR',
    message: 'Đã có lỗi xảy ra, vui lòng thử lại',
  });
}

module.exports = { errorHandler, notFound };
