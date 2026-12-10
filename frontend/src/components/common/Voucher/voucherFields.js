// frontend/src/components/common/Voucher/voucherFields.js
/**
 * Ánh xạ tên trường giữa hai bảng mã giảm giá:
 * - `magiamgiasan`  → tiền tố `mgg_san_*`
 * - `magiamgiakhachsan` → tiền tố `mgg_ks_*`
 * Nhờ vậy 3 component hiển thị dùng lại được cho cả admin và khách sạn.
 */

export const SAN_VOUCHER_FIELDS = {
  ma: 'mgg_san_ma',
  ten: 'mgg_san_ten',
  mota: 'mgg_san_mota',
  hinhanh: 'mgg_san_hinhanh',
  trangthai: 'mgg_san_trangthai',
  batdau: 'mgg_san_thoidiembatdau',
  ketthuc: 'mgg_san_thoidiemketthuc',
  donToiThieu: 'mgg_san_giatridontoithieu',
  phanTram: 'mgg_san_phantramgiam',
  soLuongBanDau: 'mgg_san_soluongbandau',
  soLuongConLai: 'mgg_san_soluongconlai',
  giamToiDa: 'mgg_san_sotiengiamtoidamoilan',
  chuSoHuu: 'stmdtl_ma',
  nhanChuSoHuu: 'Danh mục / Gian hàng (stmdtl_ma)',
};

export const KS_VOUCHER_FIELDS = {
  ma: 'mgg_ks_ma',
  ten: 'mgg_ks_ten',
  mota: 'mgg_ks_mota',
  hinhanh: 'mgg_ks_hinhanh',
  trangthai: 'mgg_ks_trangthai',
  batdau: 'mgg_ks_thoigianbatdau',
  ketthuc: 'mgg_ks_thoigianketthuc',
  donToiThieu: 'mgg_ks_giatritoithieu',
  phanTram: 'mgg_ks_phantram',
  soLuongBanDau: 'mgg_ks_soluongbandau',
  soLuongConLai: 'mgg_ks_soluongconlai',
  giamToiDa: 'mgg_ks_tiengiamtoidamoilan',
  chuSoHuu: 'ks_ma',
  nhanChuSoHuu: 'Khách sạn sở hữu (ks_ma)',
};

/** Giá trị trường theo bảng ánh xạ, ví dụ `pick(voucher, fields, 'ten')`. */
export const pickField = (item, fields, key) => (item ? item[fields[key]] : undefined);
