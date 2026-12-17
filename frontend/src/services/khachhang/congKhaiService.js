// src/services/khachhang/congKhaiService.js
import axiosClient from "../../config/axiosClient";
import { unwrap, unwrapPage } from "../../config/http";

/** Phòng công khai cho khách xem (UC-KH-PHONG-01) — không cần token. */
export const phongCongKhaiService = {
  /** GET /cong-khai/phong → { data, meta }. */
  getDanhSach: (params) =>
    axiosClient.get("/cong-khai/phong", { params }).then(unwrapPage),

  /** GET /cong-khai/phong/:phongMa?soNgay=14 */
  getChiTiet: (phongMa, params) =>
    axiosClient
      .get(`/cong-khai/phong/${encodeURIComponent(phongMa)}`, { params })
      .then(unwrap),

  /** GET /cong-khai/khachsan/:ksMa — hồ sơ khách sạn + bộ lọc (UC-KH-KHACHSAN-01). */
  getKhachSan: (ksMa, params) =>
    axiosClient
      .get(`/cong-khai/khachsan/${encodeURIComponent(ksMa)}`, { params })
      .then(unwrap),

  /**
   * GET /cong-khai/khachsan/:ksMa/dich-vu — dịch vụ công khai của khách sạn,
   * phân trang phía server, lọc theo danh mục dịch vụ (UC-KH-KHACHSAN-01 §4).
   */
  getDichVuKhachSan: (ksMa, params) =>
    axiosClient
      .get(`/cong-khai/khachsan/${encodeURIComponent(ksMa)}/dich-vu`, { params })
      .then(unwrapPage),
};
