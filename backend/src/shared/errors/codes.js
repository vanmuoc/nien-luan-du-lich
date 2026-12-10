// src/shared/errors/codes.js
/**
 * Mã lỗi machine-readable dùng chung toàn backend (YEU_CAU_KY_THUAT §6.3).
 * Key = `code` trả cho FE, value = HTTP status tương ứng.
 */
const ERROR_CODES = {
  VALIDATION_ERROR: 422,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  DUPLICATE_RESOURCE: 409,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  FK_CONSTRAINT: 409,
  INVALID_FILE: 422,
  PAYMENT_FAILED: 402,
};

/** Mã lỗi PostgreSQL → code nghiệp vụ (BE-SV-05). */
const PG_ERROR_MAP = {
  23001: 'FK_CONSTRAINT',      // restrict_violation (FK đang là RESTRICT)
  23503: 'FK_CONSTRAINT',      // foreign_key_violation
  23505: 'DUPLICATE_RESOURCE', // unique_violation
  23514: 'VALIDATION_ERROR',   // check_violation
  23502: 'VALIDATION_ERROR',   // not_null_violation
  '22P02': 'VALIDATION_ERROR',   // invalid_text_representation
  22001: 'VALIDATION_ERROR',   // string_data_right_truncation
};

/** Hai mã PostgreSQL đều là vi phạm khoá ngoại: 23001 = RESTRICT, 23503 = FK. */
const FK_ERROR_CODES = ['23001', '23503'];

/** Kiểm tra lỗi PostgreSQL có phải vi phạm khoá ngoại không (BE-SV-05). */
const isForeignKeyError = (error) => FK_ERROR_CODES.includes(error?.code);

module.exports = { ERROR_CODES, PG_ERROR_MAP, FK_ERROR_CODES, isForeignKeyError };
