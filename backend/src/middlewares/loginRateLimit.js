// src/middlewares/loginRateLimit.js
const { AppError } = require('../shared/errors/AppError');

const MAX_ATTEMPTS = 5;
const BLOCK_MS = 15 * 60 * 1000; // 15 phút (SEC-09)
const MAX_ENTRIES = 5000;

/** Khóa đăng nhập tạm sau nhiều lần sai, lưu trong bộ nhớ tiến trình (SEC-09). */
function createLoginRateLimit({ maxAttempts = MAX_ATTEMPTS, blockMs = BLOCK_MS } = {}) {
  /** @type {Map<string, {count:number, blockedUntil:number}>} */
  const attempts = new Map();

  /** Xóa bớt entry cũ để Map không phình vô hạn. */
  function prune(now) {
    if (attempts.size < MAX_ENTRIES) return;
    for (const [key, value] of attempts) {
      if (!value.blockedUntil || value.blockedUntil <= now) attempts.delete(key);
    }
  }

  return (req, res, next) => {
    // Ba actor đăng nhập bằng email: sàn (STMDTL_Email), khách sạn (KS_Email), khách (KH_Email)
    const email = String(
      req.body?.STMDTL_Email || req.body?.KS_Email || req.body?.KH_Email || ''
    ).toLowerCase();
    const key = `${req.ip}|${email}`;
    const now = Date.now();
    const entry = attempts.get(key);

    if (entry && entry.blockedUntil > now) {
      const minutes = Math.ceil((entry.blockedUntil - now) / 60000);
      return next(
        new AppError(
          'RATE_LIMITED',
          429,
          `Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ${minutes} phút`
        )
      );
    }

    if (entry && entry.blockedUntil && entry.blockedUntil <= now) {
      attempts.delete(key);
    }

    res.on('finish', () => {
      if (res.statusCode === 401) {
        const current = attempts.get(key) || { count: 0, blockedUntil: 0 };
        current.count += 1;
        if (current.count >= maxAttempts) {
          current.blockedUntil = Date.now() + blockMs;
          current.count = 0;
        }
        attempts.set(key, current);
        prune(Date.now());
      } else if (res.statusCode < 400) {
        attempts.delete(key);
      }
    });

    return next();
  };
}

const loginRateLimit = createLoginRateLimit();

module.exports = { loginRateLimit, createLoginRateLimit };
