// src/components/hotel/phong/phongText.js

/** Nhãn tầng không lặp chữ "Tầng" khi dữ liệu đã có tiền tố (UC-KS-PHONG-02). */
export const floorLabel = (ten) => {
  const value = String(ten ?? "").trim();
  return /^tầng\b/i.test(value) ? value : `Tầng ${value}`;
};

/**
 * Diện tích phòng (`phong.phong_dientich`, m²) → "42,7 m²" (UC-KS-PHONG-03 §4).
 * Trả chuỗi rỗng khi chưa khai báo để chỗ gọi tự quyết định ẩn hay ghi "—".
 * Cột là `numeric(5,1)` nên tối đa 1 chữ số thập phân.
 */
export const formatDienTich = (n) => {
  const value = Number(n);
  if (!Number.isFinite(value) || value <= 0) return "";
  return `${value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} m²`;
};
