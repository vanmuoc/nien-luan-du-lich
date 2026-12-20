// src/services/khachsan/tonPhongKSService.js
import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

/**
 * Tra cứu tồn phòng/dịch vụ của khách sạn đang đăng nhập (UC-KS-TRACUU-01).
 * `ks_ma` do backend lấy từ token nên không truyền lên (BE-AUTH-10, FE-SV-03).
 *
 * Không dùng `unwrapPage` của `config/http`: `meta` của lưới còn có `ngay`,
 * `khung_gio`, `tong_quan`, `canh_bao` mà helper đó bỏ đi. Service vẫn trả payload
 * đã bóc vỏ `{ data, meta }` (FE-SV-03).
 */

const unwrapLuoi = (response) => {
  const body = response?.data ?? {};
  return {
    data: Array.isArray(body.data) ? body.data : [],
    meta: body.meta ?? {},
  };
};

/**
 * Bóc `{ data, message }` của hai route ghi: giữ câu `message` BE đã soạn (vô hiệu phòng đại
 * diện khác vô hiệu phòng vật lý) — `unwrap` chỉ trả `data` nên toast mất câu này.
 */
const unwrapGhi = (response) => {
  const body = response?.data ?? {};
  return { ...(body.data ?? {}), message: body.message ?? '' };
};

export const tonPhongKSService = {
  /** Lưới phòng vật lý × khung giờ của một ngày (§5.1) — phân trang phía server. */
  getLuoi: (params) => axiosClient.get('/ton-phong-ks', { params }).then(unwrapLuoi),

  /** Chi tiết một ô (phòng × khung giờ × ngày) — §5.2. */
  getChiTietO: (params) => axiosClient.get('/ton-phong-ks/chi-tiet', { params }).then(unwrap),

  /** Bảng dịch vụ × N ngày (§5.3) — trả `{ data, meta }`. */
  getTonDichVu: (params) =>
    axiosClient.get('/ton-dich-vu-ks', { params }).then(unwrapLuoi),

  /**
   * Vô hiệu phòng hoặc **một khung giờ** của phòng từ hôm nay (UC-KS-VOHIEU-01, `VH-01`, `VH-09`):
   * `{ phong_ma }` ⇒ cả phòng, `{ phong_ma, kg_ma }` ⇒ đúng khung giờ đó.
   */
  voHieu: (phongMa, kgMa = null) =>
    axiosClient
      .post('/ton-phong-ks/vo-hieu', kgMa ? { phong_ma: phongMa, kg_ma: kgMa } : { phong_ma: phongMa })
      .then(unwrapGhi),

  /** Mở lại phòng / một khung giờ đang vô hiệu — cùng hợp đồng body với `voHieu`. */
  moLai: (phongMa, kgMa = null) =>
    axiosClient
      .post('/ton-phong-ks/mo-lai', kgMa ? { phong_ma: phongMa, kg_ma: kgMa } : { phong_ma: phongMa })
      .then(unwrapGhi),
};

export default tonPhongKSService;
