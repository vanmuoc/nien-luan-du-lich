// src/middlewares/upload.js
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const IMAGE_EXT = /jpeg|jpg|png|gif|webp/;
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

/**
 * Tạo middleware upload ảnh cho một thư mục con của `public/uploads`
 * (BE-MW-06). Tên file sinh ngẫu nhiên để không ghi đè.
 *
 * @param {string} folder thư mục con, ví dụ 'logos'
 * @param {string} prefix tiền tố tên file, ví dụ 'logo'
 */
function createImageUpload(folder, prefix) {
  const uploadDir = path.join(__dirname, '../../public/uploads', folder);
  fs.mkdirSync(uploadDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const suffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, `${prefix}-${suffix}${path.extname(file.originalname).toLowerCase()}`);
    },
  });

  return multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: (req, file, cb) => {
      const validMime = IMAGE_EXT.test(file.mimetype);
      const validExt = IMAGE_EXT.test(path.extname(file.originalname).toLowerCase());
      if (validMime && validExt) return cb(null, true);
      return cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Chỉ cho phép file ảnh (jpeg, jpg, png, gif, webp)'));
    },
  });
}

/** Đường dẫn tĩnh của ảnh vừa upload, ví dụ `/uploads/logos/logo-1.png`. */
const publicUrl = (folder, file) => (file ? `/uploads/${folder}/${file.filename}` : null);

/**
 * Ghi URL ảnh vừa upload vào `req.body[bodyKey]` để validator/service xử lý
 * như một trường text bình thường (BE-MW-06). Không có file thì giữ nguyên.
 *
 * @param {string} folder thư mục con của `public/uploads`
 * @param {string} bodyKey tên trường trong body, ví dụ 'nhg_logo'
 */
const attachUploadedFile = (folder, bodyKey) => (req, res, next) => {
  const url = publicUrl(folder, req.file);
  if (url) req.body[bodyKey] = url;
  return next();
};

module.exports = { createImageUpload, publicUrl, attachUploadedFile };
