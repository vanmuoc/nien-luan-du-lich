// src/services/khachsan/checkinService.js
import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

/**
 * Lễ tân: danh sách suất phòng + nhận/trả phòng thực tế
 * (UC-KS-CHECKIN-01, UC-KS-TRAPHONG-01).
 * `ks_ma` do backend lấy từ token nên FE không truyền lên (BE-AUTH-10).
 *
 * Không dùng `unwrapPage` của `config/http`: `meta` của lễ tân còn `ngay`,
 * `gio_server`, `khung_gio`, `tong_quan` mà helper đó bỏ đi. Service vẫn trả
 * payload đã bóc vỏ `{ data, meta }` (FE-SV-03).
 */

const unwrapSuat = (response) => {
  const body = response?.data ?? {};
  return {
    data: Array.isArray(body.data) ? body.data : [],
    meta: body.meta ?? {},
  };
};

export const checkinService = {
  /** `{ ngay, kg_ma, trang_thai, tre_gio, q, page, pageSize }` ⇒ `{ data, meta }` (phân trang server). */
  getPage: (params) => axiosClient.get('/le-tan', { params }).then(unwrapSuat),

  /** Nhận phòng nhiều suất của **một** đơn trong một transaction (`CI-11`). */
  checkin: (hdksMa, body) =>
    axiosClient
      .post(`/dat-phong-ks/${encodeURIComponent(hdksMa)}/checkin`, body)
      .then(unwrap),

  /** Huỷ nhận phòng một suất (`CI-10`). */
  huyCheckin: (hdksMa, donVi) =>
    axiosClient
      .delete(`/dat-phong-ks/${encodeURIComponent(hdksMa)}/checkin/${Number(donVi)}`)
      .then(unwrap),

  /** Thay **toàn bộ** danh sách khách của một suất đang ở (`CI-24`). */
  thayKhach: (hdksMa, donVi, khach) =>
    axiosClient
      .put(`/dat-phong-ks/${encodeURIComponent(hdksMa)}/checkin/${Number(donVi)}/khach`, {
        khach,
      })
      .then(unwrap),

  /** Trả phòng nhiều suất của **một** đơn trong một transaction (`CI-16`). */
  checkout: (hdksMa, body) =>
    axiosClient
      .post(`/dat-phong-ks/${encodeURIComponent(hdksMa)}/checkout`, body)
      .then(unwrap),

  /** Huỷ trả phòng một suất khi phòng chưa có đánh giá (`CI-19`). */
  huyCheckout: (hdksMa, donVi) =>
    axiosClient
      .delete(`/dat-phong-ks/${encodeURIComponent(hdksMa)}/checkout/${Number(donVi)}`)
      .then(unwrap),
};

export default checkinService;
