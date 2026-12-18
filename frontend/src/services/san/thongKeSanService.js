// src/services/san/thongKeSanService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Thống kê doanh thu + nhận xét nhìn từ sàn (UC-ADM-THONGKE-01).
 *
 * Cùng hợp đồng dữ liệu với 2 trang của khách sạn, chỉ khác:
 * - tiền tố `/thong-ke-san` (chỉ token `admin` gọi được - BE-AUTH-10);
 * - mọi endpoint nhận thêm `ksMa`: rỗng = **toàn sàn**, có mã = đúng khách sạn đó.
 */
export const thongKeSanService = {
  /** Danh sách `{ ma, ten }` của mọi khách sạn cho bộ lọc. */
  getKhachSan: () => axiosClient.get('/thong-ke-san/khach-san').then(unwrap),

  /** `{ tuNgay, denNgay, cheDo, trangThai, ksMa }` → một dòng tổng quan. */
  getDoanhThuTongQuan: (params) =>
    axiosClient.get('/thong-ke-san/doanh-thu/tong-quan', { params }).then(unwrap),

  /** `{ ...bộ lọc, nhom, page, pageSize }` → `{ data, meta }`. */
  getDoanhThuTheoThoiGian: (params) =>
    axiosClient.get('/thong-ke-san/doanh-thu/theo-thoi-gian', { params }).then(unwrapPage),

  /** `{ ...bộ lọc, nhom, page, pageSize }` → `{ data, meta }`. */
  getDoanhThuTheoNhom: (params) =>
    axiosClient.get('/thong-ke-san/doanh-thu/theo-nhom', { params }).then(unwrapPage),

  /** `{ ksMa }` → `{ khu, phong, dich_vu, danh_muc_dich_vu }` (rỗng = mọi khách sạn). */
  getBoLocDanhGia: (params) =>
    axiosClient.get('/thong-ke-san/loc-danh-gia', { params }).then(unwrap),

  /** `{ ...bộ lọc nhận xét, ksMa }` → thẻ tổng quan. */
  getTongQuan: (params) =>
    axiosClient.get('/thong-ke-san/danh-gia/tong-quan', { params }).then(unwrap),

  getTheoThoiGian: (params) =>
    axiosClient.get('/thong-ke-san/danh-gia/theo-thoi-gian', { params }).then(unwrapPage),

  getTheoNhom: (params) =>
    axiosClient.get('/thong-ke-san/danh-gia/theo-nhom', { params }).then(unwrapPage),
};
