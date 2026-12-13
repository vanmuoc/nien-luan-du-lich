// src/utils/initials.js
// Chữ viết tắt cho hình/icon còn thiếu (dùng chung toàn FE).
// Quy ước: bỏ dấu tiếng Việt, lấy chữ cái đầu của 2 từ đầu ("Phòng Giường Đôi" → PG);
// nếu tên chỉ có 1 từ thì lấy 2 ký tự đầu ("Spa" → SP).

/**
 * Bỏ dấu thanh nhưng GIỮ chữ đ/Đ (dùng cho chữ viết tắt).
 * @param {string} value
 * @returns {string}
 */
const boDauThanh = (value = "") =>
  String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/**
 * Bỏ dấu tiếng Việt và ký tự đ/Đ (dùng cho hash màu).
 * @param {string} value
 * @returns {string}
 */
export const boDau = (value = "") =>
  boDauThanh(value).replace(/đ/g, "d").replace(/Đ/g, "D");

/**
 * Lấy chữ viết tắt của một tên.
 * @param {string} name Tên bản ghi (có thể có dấu)
 * @param {number} [maxWords=2] Số từ lấy chữ đầu
 * @returns {string} Ví dụ "PG", "SP", "?" khi không có tên
 */
export const initialsOf = (name = "", maxWords = 2) => {
  const words = boDauThanh(name)
    .trim()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return words
    .slice(0, maxWords)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
};

// Bảng màu nền cố định — Tailwind quét class trong file này nên không bị purge.
const MAU_NEN = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-teal-600",
  "bg-indigo-500",
  "bg-cyan-600",
  "bg-orange-500",
  "bg-fuchsia-600",
];

/**
 * Màu nền ổn định theo tên: cùng một tên luôn ra cùng một màu.
 * @param {string} name
 * @returns {string} class Tailwind, ví dụ `bg-blue-500`
 */
export const colorFromName = (name = "") => {
  let hash = 0;
  for (const ch of boDau(name)) {
    hash = (hash * 31 + ch.codePointAt(0)) % 100000007;
  }
  return MAU_NEN[hash % MAU_NEN.length];
};
