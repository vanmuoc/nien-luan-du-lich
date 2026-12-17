// src/services/khachsan/danhGiaKSService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Khách sạn đọc + phản hồi nhận xét phòng/dịch vụ/vệ sinh/phục vụ (UC-KS-DANHGIA-02).
 * `ks_ma` lấy từ token ở backend (SEC-10) — FE không gửi lên.
 */
export const danhGiaKSService = {
  /** `{ diem_phong, diem_dichvu, diem_vesinh, diem_phucvu, so_nhan_xet, so_chua_phan_hoi }`. */
  getTongQuan: () => axiosClient.get('/danh-gia-ks/tong-quan').then(unwrap),

  /** `{ page, pageSize, loai, sao, chua_phan_hoi }` ⇒ `{ data, meta }`. */
  getPage: (query) => axiosClient.get('/danh-gia-ks', { params: query }).then(unwrapPage),

  /** Phản hồi một nhận xét phòng/dịch vụ — mỗi nhận xét chỉ phản hồi một lần. */
  phanHoi: (loai, hdksMa, maDoiTuong, phanHoi) =>
    axiosClient
      .put(
        `/danh-gia-ks/${encodeURIComponent(loai)}/${encodeURIComponent(
          hdksMa
        )}/${encodeURIComponent(maDoiTuong)}/phan-hoi`,
        { phan_hoi: phanHoi }
      )
      .then(unwrap),

  /** Phản hồi nhận xét vệ sinh/phục vụ (`loai` = `vesinh`/`phucvu`) — một lần/mục. */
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
