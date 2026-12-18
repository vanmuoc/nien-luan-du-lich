// src/services/khachhang/thanhToanService.js
import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

/**
 * Thanh toán QR cho đơn đặt phòng của khách đang đăng nhập
 * (UC-KH-THANHTOAN-01). `kh_ma` lấy từ token ở backend — FE không gửi lên.
 *
 * Trả payload đã bóc vỏ (FE-SV-02); lỗi để `toApiError` xử lý ở hook/page.
 */
export const thanhToanService = {
  /**
   * Tạo giao dịch QR (hoặc lấy lại giao dịch còn hiệu lực — backend idempotent).
   * @param {string} hdksMa
   */
  create: (hdksMa) =>
    axiosClient
      .post(`/auth/customer/orders/${encodeURIComponent(hdksMa)}/payment`)
      .then(unwrap),

  /** Trạng thái tiền của đơn + giao dịch mới nhất (FE hỏi lại mỗi 5 giây). */
  getTrangThai: (hdksMa) =>
    axiosClient
      .get(`/auth/customer/orders/${encodeURIComponent(hdksMa)}/payment`)
      .then(unwrap),

  /**
   * Huỷ giữ chỗ của đơn **chưa thanh toán** (đóng mã QR): backend hoàn tồn phòng/dịch vụ và
   * **xoá cứng** đơn tạm (`TT-04`). Idempotent — gọi lại khi đơn đã bị xoá vẫn `200`.
   */
  huyDon: (hdksMa) =>
    axiosClient
      .post(`/auth/customer/orders/${encodeURIComponent(hdksMa)}/cancel`)
      .then(unwrap),
};
