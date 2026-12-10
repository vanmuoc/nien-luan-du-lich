// src/shared/utils/fileStorage.js
const fs = require('fs');
const path = require('path');

const UPLOAD_ROOT = path.resolve(__dirname, '../../../public/uploads');

/**
 * Xoá file đã upload theo URL tĩnh (`/uploads/<folder>/<file>`).
 * Chỉ xoá trong `public/uploads`, chặn đường dẫn thoát thư mục (SEC-04).
 * Lỗi file hệ thống được bỏ qua — không làm hỏng nghiệp vụ.
 *
 * @param {string|null|undefined} fileUrl
 * @returns {boolean} true nếu đã xoá được file
 */
function removeUploadedFile(fileUrl) {
  if (!fileUrl || typeof fileUrl !== 'string' || !fileUrl.startsWith('/uploads/')) return false;

  const target = path.resolve(UPLOAD_ROOT, `.${fileUrl.slice('/uploads'.length)}`);
  if (!target.startsWith(UPLOAD_ROOT + path.sep)) return false;

  try {
    if (!fs.existsSync(target)) return false;
    fs.unlinkSync(target);
    return true;
  } catch {
    return false;
  }
}

module.exports = { removeUploadedFile };
