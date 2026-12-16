// src/shared/utils/phongTheoDanhMuc.js

/** Nhãn khối gom các phòng không thuộc danh mục nào (UC-KH-KHACHSAN-01 §2). */
const NHAN_PHONG_KHAC = 'Phòng khác';

/**
 * Gom phòng công khai của **một khách sạn** vào các danh mục phòng của khách sạn đó
 * (UC-KH-KHACHSAN-01 §5).
 *
 * Quy tắc (giữ đúng một chỗ, không rải ở service/FE):
 * 1. Giữ **thứ tự danh mục** do model trả về (đã sắp theo tên).
 * 2. Danh mục **không có phòng nào** bị bỏ — trang khách không vẽ khối rỗng.
 * 3. Phòng có `dmp_ma` rỗng **hoặc** trỏ danh mục không thuộc khách sạn này được gom vào khối
 *    cuối cùng tên **“Phòng khác”**; khối này chỉ xuất hiện khi thật có phòng như vậy.
 * 4. `so_phong` của danh mục **giữ nguyên số model đếm được** (tổng phòng đang bán), không bị thay
 *    bằng số phòng thực trả về — model chỉ trả tối đa 12 phòng/danh mục nên hai số này khác nhau.
 *    Riêng khối “Phòng khác”, `so_phong` lấy `soPhongKhongDanhMuc` (tổng đếm riêng) vì danh sách
 *    phòng cũng đã bị cắt; không truyền thì dùng số phòng đang có.
 *
 * Hàm thuần, không đụng DB — kiểm bằng `node --test`.
 *
 * @param {Array<{dmp_ma:string, dmp_ten:string, so_phong?:number}>} danhMuc
 * @param {Array<{dmp_ma?:string|null}>} phong phòng công khai (đã cắt tối đa N/danh mục)
 * @param {number|null} soPhongKhongDanhMuc tổng phòng công khai không có danh mục
 * @returns {Array<object>} `{ ...danhMuc, phong }` theo thứ tự danh mục, “Phòng khác” ở cuối
 */
function gomPhongTheoDanhMuc(danhMuc = [], phong = [], soPhongKhongDanhMuc = null) {
  const danhMucList = Array.isArray(danhMuc) ? danhMuc : [];
  const phongList = Array.isArray(phong) ? phong : [];

  const theoDanhMuc = new Map(danhMucList.map((item) => [item.dmp_ma, []]));
  const phongKhac = [];

  for (const row of phongList) {
    const ma = row ? row.dmp_ma : null;
    if (ma && theoDanhMuc.has(ma)) {
      theoDanhMuc.get(ma).push(row);
    } else {
      phongKhac.push(row);
    }
  }

  const ketQua = danhMucList
    .map((item) => ({ ...item, phong: theoDanhMuc.get(item.dmp_ma) || [] }))
    .filter((item) => item.phong.length > 0);

  if (phongKhac.length > 0) {
    const tong = Number(soPhongKhongDanhMuc);
    ketQua.push({
      dmp_ma: null,
      dmp_ten: NHAN_PHONG_KHAC,
      dmp_mota: null,
      dmp_icon: null,
      dmp_danhgia: null,
      so_phong: Number.isFinite(tong) && tong > 0 ? tong : phongKhac.length,
      phong: phongKhac,
    });
  }

  return ketQua;
}

module.exports = { NHAN_PHONG_KHAC, gomPhongTheoDanhMuc };
