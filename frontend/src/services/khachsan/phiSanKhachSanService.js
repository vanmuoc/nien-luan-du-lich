// src/services/khachsan/phiSanKhachSanService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Phiếu thu **phí sàn** của khách sạn đang đăng nhập (UC-KS-PHISAN-01).
 * `ks_ma` lấy từ token ở backend (SEC-10) nên FE không gửi mã khách sạn.
 */
export const phiSanKhachSanService = {
  getPage: (query) =>
    axiosClient.get('/phi-san-ks', { params: query }).then(unwrapPage),

  getTongHop: () => axiosClient.get('/phi-san-ks/tong-hop').then(unwrap),

  /** Chi tiết phiếu + QR chuyển khoản (`qr_url` do BE dựng). */
  getChiTiet: (ttpsMa) =>
    axiosClient.get(`/phi-san-ks/${encodeURIComponent(ttpsMa)}`).then(unwrap),

  /** Đơn trong phiếu — phân trang phía server. */
  getDon: (ttpsMa, query) =>
    axiosClient
      .get(`/phi-san-ks/${encodeURIComponent(ttpsMa)}/don`, { params: query })
      .then(unwrapPage),

  /** "Trả ngay": lập phiếu sớm (hoặc trả lại phiếu đang mở). */
  lapPhieu: () => axiosClient.post('/phi-san-ks/lap-phieu').then(unwrap),

  /**
   * "Tạo mã mới": gia hạn mã QR thêm 15 phút (PHISAN-13) — trả lại chi tiết phiếu
   * với `qr_url` + `ttps_han_qr` mới; số tiền/nội dung không đổi.
   */
  taoMaMoi: (ttpsMa) =>
    axiosClient.post(`/phi-san-ks/${encodeURIComponent(ttpsMa)}/ma-moi`).then(unwrap),
};

export default phiSanKhachSanService;
