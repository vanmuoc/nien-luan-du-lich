// src/services/khachsan/taiKhoanNhanTienService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Tài khoản ngân hàng nhận tiền + webhook secret của khách sạn đang đăng nhập
 * (UC-KS-TAIKHOAN-02). `ks_ma` lấy từ token ở backend (SEC-10).
 *
 * `nhg_ma` là khoá chính một phần nên không đổi được khi sửa — muốn đổi ngân hàng
 * thì xoá và thêm lại.
 */
export const taiKhoanNhanTienService = {
  /** `{ page, pageSize }` ⇒ `{ data, meta }` (phân trang phía server — FE-PAG-04). */
  getPage: (query) => axiosClient.get('/tai-khoan-nhan-tien', { params: query }).then(unwrapPage),

  getById: (nhgMa) =>
    axiosClient.get(`/tai-khoan-nhan-tien/${encodeURIComponent(nhgMa)}`).then(unwrap),

  /** `{ nhg_ma, sotaikhoan, chutaikhoan, macdinh }` */
  create: (payload) => axiosClient.post('/tai-khoan-nhan-tien', payload).then(unwrap),

  /** `{ sotaikhoan, chutaikhoan, macdinh }` — không gửi `nhg_ma`. */
  update: (nhgMa, payload) =>
    axiosClient.put(`/tai-khoan-nhan-tien/${encodeURIComponent(nhgMa)}`, payload).then(unwrap),

  datMacDinh: (nhgMa) =>
    axiosClient
      .put(`/tai-khoan-nhan-tien/${encodeURIComponent(nhgMa)}/mac-dinh`)
      .then(unwrap),

  /**
   * Lưu **secret do SePay sinh** cho một tài khoản (người dùng dán vào).
   * Backend mã hoá rồi lưu, không trả lại secret — chỉ `webhook_secret_set`.
   */
  luuSecret: (nhgMa, secret) =>
    axiosClient
      .put(`/tai-khoan-nhan-tien/${encodeURIComponent(nhgMa)}/secret`, { secret })
      .then(unwrap),

  remove: (nhgMa) =>
    axiosClient.delete(`/tai-khoan-nhan-tien/${encodeURIComponent(nhgMa)}`),
};
