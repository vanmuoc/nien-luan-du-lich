// src/services/khachsan/danhGiaKSService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Khách sạn đọc + phản hồi nhận xét phòng/dịch vụ/vệ sinh/phục vụ
 * (UC-KS-DANHGIA-02, UC-KS-THONGKE-02).
 * `ks_ma` lấy từ token ở backend (SEC-10) - FE không gửi lên.
 */
export const danhGiaKSService = {
  /** `{ tuNgay, denNgay, loai, sao, khuMa, phongMa, dvksMa, dmdvksMa, trang_thai_phan_hoi }`. */
  getTongQuan: (params) =>
    axiosClient.get('/danh-gia-ks/tong-quan', { params }).then(unwrap),

  /**
   * `{ page, pageSize, loai, sao, chua_phan_hoi, hdksMa, ...bộ lọc }` → `{ data, meta }`.
   *
   * `hdksMa` (tuỳ chọn) lọc nhận xét của **một đơn** — trang chi tiết đơn khách sạn dùng
   * (`UC-KS-DONHANG-01`); bỏ trống = toàn khách sạn như trang `/hotel/danh-gia`.
   */
  getPage: (query) => axiosClient.get('/danh-gia-ks', { params: query }).then(unwrapPage),

  /** `{ nhom: 'ngay'|'thang'|'nam', ...bộ lọc, page, pageSize }` → `{ data, meta }`. */
  getTheoThoiGian: (params) =>
    axiosClient.get('/danh-gia-ks/theo-thoi-gian', { params }).then(unwrapPage),

  /** `{ nhom: 'loai'|'sao'|'khu'|'phong'|'dichvu'|'danh_muc_dich_vu', ... }` → `{ data, meta }`. */
  getTheoNhom: (params) =>
    axiosClient.get('/danh-gia-ks/theo-nhom', { params }).then(unwrapPage),

  /** Phản hồi một nhận xét phòng/dịch vụ - mỗi nhận xét chỉ phản hồi một lần. */
  phanHoi: (loai, hdksMa, maDoiTuong, phanHoi) =>
    axiosClient
      .put(
        `/danh-gia-ks/${encodeURIComponent(loai)}/${encodeURIComponent(
          hdksMa
        )}/${encodeURIComponent(maDoiTuong)}/phan-hoi`,
        { phan_hoi: phanHoi }
      )
      .then(unwrap),

  /** Phản hồi nhận xét vệ sinh/phục vụ (`loai` = `vesinh`/`phucvu`) - một lần/mục. */
  phanHoiTieuChi: (hdksMa, loai, phanHoi) =>
    axiosClient
      .put(
        `/danh-gia-ks/tieu-chi/${encodeURIComponent(hdksMa)}/${encodeURIComponent(
          String(loai).toLowerCase()
        )}/phan-hoi`,
        { phan_hoi: phanHoi }
      )
      .then(unwrap),
};
