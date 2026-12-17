// src/services/khachhang/diemDenService.js
const DiemDenModel = require('../../models/khachhang/diemDenModel');
const { boDauTiengViet } = require('../../shared/utils/boDauTiengViet');

/** Số gợi ý tối đa trả cho một lần gõ (đủ cho dropdown, không tải cả danh mục). */
const GIOI_HAN_GOI_Y = 10;

/** `COUNT(*)::int` đã là number; `null` phòng khi dữ liệu lạ. */
function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

/**
 * Lọc theo từ khoá **không dấu** và xếp hạng: khớp đầu tên → khớp trong tên → khớp tỉnh/thành.
 * Không có từ khoá thì giữ nguyên thứ tự model trả về (tên A→Z).
 *
 * @param {Array<{ten:string, th_ten?:string|null}>} items
 * @param {string} khoa từ khoá đã bỏ dấu
 */
function locVaXep(items, khoa) {
  if (!khoa) return items;

  const ketQua = [];
  for (const item of items) {
    const ten = boDauTiengViet(item.ten);
    const phu = boDauTiengViet(item.th_ten);

    let hang = -1;
    if (ten.startsWith(khoa)) hang = 0;
    else if (ten.includes(khoa)) hang = 1;
    else if (phu.includes(khoa)) hang = 2;

    if (hang >= 0) ketQua.push({ item, hang });
  }

  ketQua.sort(
    (a, b) => a.hang - b.hang || a.item.ten.localeCompare(b.item.ten, 'vi')
  );
  return ketQua.map((muc) => muc.item);
}

const DiemDenService = {
  /**
   * Gợi ý điểm đến cho ô “Điểm đến” của thanh tìm kiếm.
   *
   * Gõ không dấu vẫn tìm được (“nha trang” ra “Nha Trang”) vì so khớp trên chuỗi đã bỏ dấu;
   * đây là lý do phải lọc ở service thay vì `ILIKE` (PostgreSQL của repo không có `unaccent`).
   *
   * @param {string} [tuKhoa] tối đa 50 ký tự (validator đã kiểm)
   * @returns {Promise<{q:string, items:Array<object>}>}
   */
  getGoiY: async (tuKhoa = '') => {
    const khoa = String(tuKhoa ?? '').trim();

    const [tinhRows, khachSanRows] = await Promise.all([
      DiemDenModel.listTinhCoPhong(),
      DiemDenModel.listKhachSanCoPhong(),
    ]);

    const dsTinh = tinhRows.map((row) => ({
      loai: 'tinh',
      ma: row.ma,
      ten: row.ten,
      th_ten: null,
      so_phong: toNumber(row.so_phong),
    }));

    const dsKhachSan = khachSanRows.map((row) => ({
      loai: 'khach_san',
      ma: row.ma,
      ten: row.ten,
      th_ten: row.th_ten || null,
      so_phong: toNumber(row.so_phong),
    }));

    // Tỉnh/thành trước (phạm vi rộng), rồi khách sạn cụ thể; mỗi nhóm đã lọc + xếp riêng.
    const khoaKhongDau = boDauTiengViet(khoa);
    const items = [
      ...locVaXep(dsTinh, khoaKhongDau),
      ...locVaXep(dsKhachSan, khoaKhongDau),
    ].slice(0, GIOI_HAN_GOI_Y);

    return { q: khoa, items };
  },
};

module.exports = DiemDenService;
