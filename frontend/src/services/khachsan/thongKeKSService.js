// src/services/khachsan/thongKeKSService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Thống kê doanh thu + bộ lọc nhận xét của khách sạn
 * (UC-KS-THONGKE-01, UC-KS-THONGKE-02).
 * `ks_ma` lấy từ token ở backend (SEC-10) - FE không gửi lên.
 */
export const thongKeKSService = {
  /** `{ tuNgay, denNgay, cheDo, trangThai }` → một dòng tổng quan. */
  getDoanhThuTongQuan: (params) =>
    axiosClient.get('/thong-ke-ks/doanh-thu/tong-quan', { params }).then(unwrap),

  /** `{ tuNgay, denNgay, cheDo, trangThai, nhom, page, pageSize }` → `{ data, meta }`. */
  getDoanhThuTheoThoiGian: (params) =>
    axiosClient.get('/thong-ke-ks/doanh-thu/theo-thoi-gian', { params }).then(unwrapPage),

  /** `{ tuNgay, denNgay, cheDo, trangThai, nhom, page, pageSize }` → `{ data, meta }`. */
  getDoanhThuTheoNhom: (params) =>
    axiosClient.get('/thong-ke-ks/doanh-thu/theo-nhom', { params }).then(unwrapPage),

  /** `{ khu, phong, dich_vu, danh_muc_dich_vu }` cho bộ lọc trang thống kê nhận xét. */
  getBoLocDanhGia: (params) =>
    axiosClient.get('/thong-ke-ks/loc-danh-gia', { params }).then(unwrap),
};
