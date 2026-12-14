// src/components/hotel/phong/phongText.js

/** Nhãn tầng không lặp chữ "Tầng" khi dữ liệu đã có tiền tố (UC-KS-PHONG-02). */
export const floorLabel = (ten) => {
  const value = String(ten ?? "").trim();
  return /^tầng\b/i.test(value) ? value : `Tầng ${value}`;
};
