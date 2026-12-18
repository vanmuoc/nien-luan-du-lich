// src/services/khachsan/checkinDvksService.js
import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

/**
 * Lễ tân: danh sách lượt dịch vụ trong ngày + nhận/huỷ lượt đã dùng
 * (UC-KS-CHECKINDV-01). `ks_ma` do backend lấy từ token nên FE không truyền lên.
 *
 * `meta` của danh sách còn `ngay`, `gio_server`, `tong_quan` nên không dùng
 * `unwrapPage` (helper đó bỏ các trường ngoài phân trang).
 */

const unwrapDong = (response) => {
  const body = response?.data ?? {};
  return {
    data: Array.isArray(body.data) ? body.data : [],
    meta: body.meta ?? {},
  };
};

export const checkinDvksService = {
  /** `{ ngay, trang_thai, q, page, pageSize }` ⇒ `{ data, meta }` (phân trang server). */
  getPage: (params) => axiosClient.get('/le-tan/dich-vu', { params }).then(unwrapDong),

  /** Nhận nhiều lượt của **một** đơn trong một transaction (`DVCI-07`). */
  checkin: (hdksMa, body) =>
    axiosClient
      .post(`/dat-phong-ks/${encodeURIComponent(hdksMa)}/dich-vu/checkin`, body)
      .then(unwrap),

  /** Huỷ một lượt đã nhận (`DVCI-09`). */
  huyCheckin: (hdksMa, { dvksMa, ngay, donVi }) =>
    axiosClient
      .delete(
        `/dat-phong-ks/${encodeURIComponent(hdksMa)}/dich-vu/checkin/` +
          `${encodeURIComponent(dvksMa)}/${encodeURIComponent(ngay)}/${Number(donVi)}`
      )
      .then(unwrap),
};

export default checkinDvksService;
