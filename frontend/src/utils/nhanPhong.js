// src/utils/nhanPhong.js

/**
 * Tên hiển thị (`phong_ten`) và số phòng vật lý (`phong_so`) là hai cột riêng từ
 * 15/12/2026 (UC-KS-PHONG-03). Ba hàm dưới đây giữ quy ước hiển thị thống nhất:
 * - Tên hiển thị là nhãn chính người dùng đọc.
 * - Số phòng chỉ hiện khi **khác** tên, tránh lặp "AA.101 · AA.101" với dữ liệu backfill.
 */

/** Nhãn chính: tên hiển thị, thiếu thì lấy số phòng. */
export function nhanPhong(phong) {
  return phong?.phong_ten || phong?.phong_so || "";
}

/** Số phòng, chỉ trả về khi khác tên hiển thị (nếu không thì `null`). */
export function soPhongRieng(phong) {
  const so = phong?.phong_so;
  if (!so) return null;
  return so === phong?.phong_ten ? null : so;
}

/** Một dòng "Tên (số phòng)" cho tiêu đề, toast, danh sách. */
export function moTaPhong(phong) {
  const ten = nhanPhong(phong);
  const so = soPhongRieng(phong);
  return so ? `${ten} (${so})` : ten;
}
