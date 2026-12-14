// src/shared/utils/phongCompleteness.js
/**
 * Điều kiện hồ sơ phòng trước khi gửi duyệt (UC-KS-PHONG-01 §3).
 *
 * Sáu mục, đúng thứ tự hiển thị ở panel thông tin phòng:
 * danh mục phòng, ngành dịch vụ, loại phòng, tiện nghi, hình ảnh, bảng giá.
 *
 * - Hình ảnh: ảnh phòng (`hinhanhphong.haphong_link`) hoặc ảnh tiện nghi
 *   (`tiennghi_phong.pha_link`) — có ít nhất một ảnh là đủ.
 * - Bảng giá: ít nhất một khung giờ có giá mặc định (`gp_ten_dot = 'MẶC ĐỊNH'`)
 *   đang hiệu lực tại ngày hiện tại với `gp_giathue > 0`.
 */

const ROOM_REQUIREMENTS = [
  { code: 'danh_muc_phong', field: 'dmp_ma', label: 'Danh mục phòng' },
  { code: 'nganh_dich_vu', field: 'ndv_ma', label: 'Ngành dịch vụ' },
  { code: 'loai_phong', field: 'lp_ma', label: 'Loại phòng' },
  { code: 'tien_nghi', field: 'tien_nghi', label: 'Tiện nghi' },
  { code: 'hinh_anh', field: 'hinh_anh', label: 'Hình ảnh' },
  { code: 'bang_gia', field: 'bang_gia', label: 'Bảng giá' },
];

/**
 * Các mục hồ sơ còn thiếu của một phòng.
 *
 * @param {{
 *   dmp_ma?: string|null,
 *   ndv_ma?: string|null,
 *   lp_ma?: string|null,
 *   soTienNghi?: number,
 *   soAnh?: number,
 *   soGia?: number,
 * }} [room]
 * @returns {Array<{ code: string, field: string, label: string }>}
 */
function missingRoomInfo(room = {}) {
  const daCo = {
    dmp_ma: Boolean(room.dmp_ma),
    ndv_ma: Boolean(room.ndv_ma),
    lp_ma: Boolean(room.lp_ma),
    tien_nghi: Number(room.soTienNghi) > 0,
    hinh_anh: Number(room.soAnh) > 0,
    bang_gia: Number(room.soGia) > 0,
  };

  return ROOM_REQUIREMENTS.filter((item) => !daCo[item.field]);
}

module.exports = { ROOM_REQUIREMENTS, missingRoomInfo };
