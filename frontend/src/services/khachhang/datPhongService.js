// src/services/khachhang/datPhongService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Đơn đặt phòng + dịch vụ của khách đang đăng nhập (UC-KH-DATPHONG-03,
 * UC-KH-TAIKHOAN-03). `kh_ma` lấy từ token ở backend, FE không gửi lên.
 *
 * Mọi hàm trả **payload đã bóc vỏ** (FE-SV-02); lỗi để `toApiError` xử lý ở hook/page.
 */
export const datPhongService = {
  /** `{ phong_ma, phong[], dichVu[], tenKhach, sdt, email, ghiChu }` ⇒ chi tiết đơn vừa tạo. */
  create: (payload) => axiosClient.post('/auth/customer/orders', payload).then(unwrap),

  /** Danh sách đơn của tôi (phân trang phía server — FE-PAG-04). */
  getPage: (query) =>
    axiosClient.get('/auth/customer/orders', { params: query }).then(unwrapPage),

  /** Chi tiết một đơn của tôi; đơn của khách khác ⇒ 404. */
  getById: (hdksMa) =>
    axiosClient
      .get(`/auth/customer/orders/${encodeURIComponent(hdksMa)}`)
      .then(unwrap),
};
