// src/shared/utils/kienNghiAttachments.js
const { nextCodeWithLock } = require('./codeGenerator');
const KienNghiModel = require('../../models/san/kienNghiModel');

/**
 * Ghi ảnh/tệp của một tin nhắn kiến nghị trong transaction hiện tại.
 * Dùng chung cho khách sạn và quản trị sàn (UC-KS-KIENNGHI-01, UC-ADM-KIENNGHI-01).
 *
 * @param {{query:Function}} client client của transaction
 * @param {string} kntdMa mã tin nhắn
 * @param {{hinhAnh?:Array, tepDinhKem?:Array}} files file do multer trả về
 * @param {string} folder thư mục con của `public/uploads`
 */
async function insertAttachments(client, kntdMa, files = {}, folder = 'kiennghi') {
  const hinhAnh = files.hinhAnh || [];
  const tepDinhKem = files.tepDinhKem || [];

  for (let index = 0; index < hinhAnh.length; index += 1) {
    const file = hinhAnh[index];
    const ma = await nextCodeWithLock(
      client,
      'KNH',
      'kiennghi_hinhanh',
      'knh_ma',
      6
    );
    await KienNghiModel.insertImage(
      {
        knh_ma: ma,
        knh_link: `/uploads/${folder}/${file.filename}`,
        knh_mota: file.originalname || null,
        knh_sothutu: index + 1,
        kntd_ma: kntdMa,
      },
      client
    );
  }

  for (const file of tepDinhKem) {
    const ma = await nextCodeWithLock(
      client,
      'KNT',
      'kiennghi_tepdinhkem',
      'knt_ma',
      6
    );
    await KienNghiModel.insertFile(
      {
        knt_ma: ma,
        knt_ten: file.originalname || file.filename,
        knt_link: `/uploads/${folder}/${file.filename}`,
        knt_mime: file.mimetype || null,
        knt_kichthuoc: file.size || null,
        kntd_ma: kntdMa,
      },
      client
    );
  }
}

/** Xóa file vật lý của một request vừa upload (khi transaction thất bại). */
function removeUploadedByFiles(files = {}, folder = 'kiennghi') {
  const { removeUploadedFile } = require('./fileStorage');
  Object.values(files)
    .flat()
    .forEach((file) => removeUploadedFile(`/uploads/${folder}/${file.filename}`));
}

module.exports = { insertAttachments, removeUploadedByFiles };
