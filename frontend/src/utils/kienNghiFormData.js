// src/utils/kienNghiFormData.js
/**
 * Dựng FormData cho tạo/sửa/trả lời kiến nghị.
 * Chỉ gửi các trường có mặt để không ghi đè dữ liệu không đổi.
 *
 * @param {{tieude?:string, noidung:string, images?:File[], documents?:File[]}} payload
 */
export function buildKienNghiFormData({ tieude, noidung, images = [], documents = [] }) {
  const formData = new FormData();
  if (tieude !== undefined) formData.append('tieude', tieude);
  formData.append('noidung', noidung);
  images.forEach((file) => formData.append('hinhAnh', file));
  documents.forEach((file) => formData.append('tepDinhKem', file));
  return formData;
}
