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

  /** GET /cong-khai/khachsan/:ksMa → trang khách sạn + phòng theo danh mục (UC-KH-KHACHSAN-01). */
  getKhachSan: (ksMa) =>
    axiosClient
      .get(`/cong-khai/khachsan/${encodeURIComponent(ksMa)}`)
      .then(unwrap),
};
