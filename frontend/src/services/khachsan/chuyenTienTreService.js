// src/services/khachsan/chuyenTienTreService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Tab **Chuyển tiền trễ** của khách sạn (UC-KS-CHUYENTIENTRE-01, `TT-09`, `TT-10`).
 * `ks_ma` lấy từ token ở backend (SEC-10) nên FE không gửi mã khách sạn.
 */
export const chuyenTienTreService = {
  /** Danh sách phân trang phía server; `trangThai` mặc định `TRA_TRE` do BE đặt. */
  getPage: (query) => axiosClient.get('/chuyen-tien-tre-ks', { params: query }).then(unwrapPage),

  /** Số dòng theo từng trạng thái (thẻ đầu trang). */
  getTongHop: () => axiosClient.get('/chuyen-tien-tre-ks/tong-hop').then(unwrap),

  /** Đánh dấu **Đã hoàn tiền** / **Bỏ qua** kèm ghi chú — chỉ đổi được dòng `TRA_TRE`. */
  xuLy: (lttMa, body) =>
    axiosClient.patch(`/chuyen-tien-tre-ks/${encodeURIComponent(lttMa)}`, body).then(unwrap),
};

export default chuyenTienTreService;
