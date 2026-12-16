// src/services/san/taiKhoanNhanTienSanService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Tài khoản ngân hàng **nhận phí sàn** + webhook secret của sàn đang đăng nhập
 * (UC-ADM-PHISAN-01). `stmdtl_ma` lấy từ token ở backend (SEC-10).
 *
 * `nhg_ma` là khoá chính một phần nên không đổi được khi sửa — muốn đổi ngân hàng
 * thì xoá và thêm lại.
 */
export const taiKhoanNhanTienSanService = {
  getPage: (query) =>
    axiosClient.get('/tai-khoan-nhan-tien-san', { params: query }).then(unwrapPage),

  getById: (nhgMa) =>
    axiosClient.get(`/tai-khoan-nhan-tien-san/${encodeURIComponent(nhgMa)}`).then(unwrap),

  /** `{ nhg_ma, sotaikhoan, chutaikhoan, macdinh }` */
  create: (payload) =>
    axiosClient.post('/tai-khoan-nhan-tien-san', payload).then(unwrap),

  update: (nhgMa, payload) =>
    axiosClient
      .put(`/tai-khoan-nhan-tien-san/${encodeURIComponent(nhgMa)}`, payload)
      .then(unwrap),

  datMacDinh: (nhgMa) =>
    axiosClient
      .put(`/tai-khoan-nhan-tien-san/${encodeURIComponent(nhgMa)}/mac-dinh`)
      .then(unwrap),

  /** Secret do SePay sinh, người dùng dán vào; BE mã hoá, không trả lại. */
  luuSecret: (nhgMa, secret) =>
    axiosClient
      .put(`/tai-khoan-nhan-tien-san/${encodeURIComponent(nhgMa)}/secret`, { secret })
      .then(unwrap),

  remove: (nhgMa) =>
    axiosClient.delete(`/tai-khoan-nhan-tien-san/${encodeURIComponent(nhgMa)}`),
};
