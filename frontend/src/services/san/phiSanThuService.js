// src/services/san/phiSanThuService.js
import axiosClient from '../../config/axiosClient';
import { unwrap, unwrapPage } from '../../config/http';

/**
 * Sổ thu **phí sàn** của sàn đang đăng nhập (UC-ADM-PHISAN-01).
 *
 * `stmdtl_ma` lấy từ token ở backend (SEC-10) nên FE không gửi mã sàn.
 * Sàn khác sàn gốc nhận `duoc_thu: false` ở `/tong-hop` và danh sách rỗng.
 */
export const phiSanThuService = {
  /** `{ page, pageSize, trangThai?, han? }` ⇒ `{ data, meta }` (FE-PAG-04). */
  getPage: (query) => axiosClient.get('/phi-san', { params: query }).then(unwrapPage),

  getTongHop: () => axiosClient.get('/phi-san/tong-hop').then(unwrap),

  getChiTiet: (ttpsMa) =>
    axiosClient.get(`/phi-san/${encodeURIComponent(ttpsMa)}`).then(unwrap),

  /** Đơn trong phiếu — phân trang phía server. */
  getDon: (ttpsMa, query) =>
    axiosClient
      .get(`/phi-san/${encodeURIComponent(ttpsMa)}/don`, { params: query })
      .then(unwrapPage),

  /** Lập phiếu cho mọi khách sạn đang có đơn **đến hạn** trả phí sàn. */
  lapPhieu: () => axiosClient.post('/phi-san/chot').then(unwrap),
};

export default phiSanThuService;
