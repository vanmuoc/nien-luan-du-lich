// src/shared/utils/thongKe.js
/**
 * Hàm thuần dùng chung cho thống kê doanh thu và đánh giá (UC-KS-THONGKE-01,
 * UC-KS-THONGKE-02). Không đọc DB, không đọc `req/res` (BE-SV-01).
 */

/**
 * Cách tính tiền của một dòng hóa đơn (`TK-03`). Chỉ có **hai** cách:
 * - `ks_nhan`   = `SUM(giathue × SL)` = khách sạn **thực nhận sau khi trả phí sàn**
 *   (khách chuyển `dongia` vào tài khoản khách sạn, sàn thu lại `dongia − giathue`);
 * - `khach_tra` = `SUM(dongia × SL)` = số tiền khách đã chuyển.
 * KHÔNG có cách thứ ba "sau phí sàn": nó chính là `ks_nhan`, trừ thêm lần nữa là trừ hai lần.
 */
const CHE_DO_DOANH_THU = ['ks_nhan', 'khach_tra'];
const TRANG_THAI_DOANH_THU = ['da_tt', 'chua_tt', 'tat_ca'];

/** Alias cũ → giá trị hiện hành; giữ để link/bookmark cũ không trả `422` (`TK-03`). */
const ALIAS_CHE_DO = {
  khach_san_nhan: 'ks_nhan',
  sau_phi: 'ks_nhan',
};
const NHOM_THOI_GIAN = ['ngay', 'thang', 'nam'];
/**
 * Các chiều phân tích của bảng theo nhóm (`TK-07`, `TK-15`). `khach_san` chỉ có nghĩa
 * khi gộp toàn sàn (màn quản trị); màn khách sạn không vẽ lựa chọn này nhưng API vẫn
 * nhận và trả đúng một dòng của chính khách sạn đó.
 */
const NHOM_DOANH_THU = [
  'khach_san',
  'khu',
  'danh_muc_phong',
  'loai_phong',
  'phong',
  'danh_muc_dich_vu',
  'dich_vu',
];
const NHOM_DANH_GIA = ['loai', 'sao', 'khu', 'phong', 'dichvu', 'danh_muc_dich_vu'];

const NHAN_LOAI_DANH_GIA = {
  phong: 'Phòng',
  dichvu: 'Dịch vụ',
  vesinh: 'Vệ sinh',
  phucvu: 'Phục vụ',
};

/** `150000.4` → `150000`; null/NaN → 0. Tiền trả về số nguyên đồng. */
function toMoney(value) {
  const so = Number(value);
  return Number.isFinite(so) ? Math.round(so) : 0;
}

/** Số đếm/điểm trả về number; null/NaN → 0. */
function toNumber(value) {
  const so = Number(value);
  return Number.isFinite(so) ? so : 0;
}

/** Điểm trung bình 1 chữ số thập phân; null/0 cấu hình → null. */
function toDiem(value) {
  if (value === null || value === undefined || value === '') return null;
  const so = Number(value);
  return Number.isFinite(so) ? Math.round(so * 100) / 100 : null;
}

/** Nhãn tiếng Việt của loại nhận xét. */
function nhanLoaiDanhGia(loai) {
  return NHAN_LOAI_DANH_GIA[loai] || loai;
}

/** `2026-12` → `Tháng 12/2026`; `2026` → `Năm 2026`; `2026-12-18` → `18/12/2026`. */
function nhanKy(nhom, ky) {
  const text = String(ky || '');
  if (nhom === 'nam') return `Năm ${text}`;
  if (nhom === 'thang') {
    const [year, month] = text.split('-');
    return month && year ? `Tháng ${Number(month)}/${year}` : text;
  }
  const [year, month, day] = text.split('-');
  return day && month && year ? `${day}/${month}/${year}` : text;
}

/** Ngày `YYYY-MM-DD` có tồn tại trên lịch không (không dùng `Date` múi giờ UTC). */
function laNgayHopLe(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  const khop = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!khop) return false;
  const year = Number(khop[1]);
  const month = Number(khop[2]);
  const day = Number(khop[3]);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

module.exports = {
  CHE_DO_DOANH_THU,
  ALIAS_CHE_DO,
  TRANG_THAI_DOANH_THU,
  NHOM_THOI_GIAN,
  NHOM_DOANH_THU,
  NHOM_DANH_GIA,
  NHAN_LOAI_DANH_GIA,
  toMoney,
  toNumber,
  toDiem,
  nhanLoaiDanhGia,
  nhanKy,
  laNgayHopLe,
};
