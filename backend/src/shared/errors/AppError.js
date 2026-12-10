// src/shared/errors/AppError.js
const { ERROR_CODES } = require('./codes');

/**
 * Lỗi nghiệp vụ có mã + HTTP status + danh sách lỗi theo trường.
 * Chỉ service/middleware được ném; controller để errorHandler xử lý (BE-SV-04).
 */
class AppError extends Error {
  /**
   * @param {keyof typeof ERROR_CODES} code
   * @param {number} status
   * @param {string} message
   * @param {Array<{field:string, message:string}>} [errors]
   */
  constructor(code, status, message, errors = []) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.errors = errors;
  }

  /** Tạo nhanh lỗi 422 kèm danh sách trường sai. */
  static validation(errors, message = 'Dữ liệu không hợp lệ') {
    return new AppError('VALIDATION_ERROR', ERROR_CODES.VALIDATION_ERROR, message, errors);
  }

  /** Tạo nhanh lỗi 404. */
  static notFound(message = 'Không tìm thấy dữ liệu') {
    return new AppError('NOT_FOUND', ERROR_CODES.NOT_FOUND, message);
  }

  /** Tạo nhanh lỗi 409 trùng dữ liệu. */
  static duplicate(message = 'Dữ liệu đã tồn tại') {
    return new AppError('DUPLICATE_RESOURCE', ERROR_CODES.DUPLICATE_RESOURCE, message);
  }
}

module.exports = { AppError };
