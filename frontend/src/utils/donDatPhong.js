// src/utils/donDatPhong.js
/**
 * Định dạng dùng chung cho màn đơn đặt phòng của **khách** và **khách sạn**
 * (UC-KH-TAIKHOAN-03, UC-KH-DATPHONG-03, UC-KS-DONHANG-01).
 *
 * Hàm thuần, không gọi API, không đọc state (FE-CP-01).
 */

import { formatVnd } from '../components/hotel/phong/phongShared';

/** `2026-12-16 08:30:00` (hoặc ISO) ⇒ `16/12/2026 08:30`; rỗng/sai ⇒ `''`. */
export const formatThoiDiem = (value) => {
  if (!value) return '';
  const date = new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return '';
  const hai = (so) => String(so).padStart(2, '0');
  return `${hai(date.getDate())}/${hai(date.getMonth() + 1)}/${date.getFullYear()} ${hai(
    date.getHours()
  )}:${hai(date.getMinutes())}`;
};

/** `2026-12-20` ⇒ `20/12/2026`; chuỗi lạ giữ nguyên. */
export const formatNgay = (value) => {
  const [year, month, day] = String(value || '').split('-');
  return day && month && year ? `${day}/${month}/${year}` : String(value || '');
};

/**
 * Số ngày từ hôm nay tới `han` (`YYYY-MM-DD`, theo giờ máy); âm = đã trễ.
 * `null` khi `han` rỗng/sai — FE hiện "—" thay vì đoán.
 */
export const soNgayToiHan = (han) => {
  const khop = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(han || ''));
  if (!khop) return null;

  const dich = new Date(Number(khop[1]), Number(khop[2]) - 1, Number(khop[3]));
  const homNay = new Date();
  homNay.setHours(0, 0, 0, 0);
  return Math.round((dich.getTime() - homNay.getTime()) / 86400000);
};

/** `150000` ⇒ `150.000 đ`. */
export const formatTien = (value) => `${formatVnd(value)} đ`;

/**
 * Nhãn trạng thái đơn — trạng thái là **dữ liệu** bảng `trangthaidon` nên đọc `ttd_ten`
 * từ API, không hard-code danh sách.
 */
export const nhanTrangThai = (don) => don?.ttd_ten || 'Chưa cập nhật';

/**
 * Chip trạng thái: dùng token theme, không phụ thuộc mã cụ thể.
 *
 * `TTD03 Hoàn thành` tô xanh lá để khách/khách sạn phân biệt với đơn đang mở (`DH-01`).
 */
export const lopTrangThai = (ma) => {
  if (ma === 'TTD01') return 'bg-primary-container/15 text-primary';
  if (ma === 'TTD03') return 'bg-emerald-500/15 text-emerald-700';
  return 'bg-surface-container text-on-surface-variant';
};

/**
 * Mô tả khoảng ngày của đơn từ danh sách phòng: `20/12/2026` hoặc `18/12 – 20/12/2026`.
 * Đơn chưa có dòng phòng ⇒ `''`.
 */
export const moTaKhoangNgay = (don) => {
  const tu = don?.ngay_nhan;
  const den = don?.ngay_tra;
  if (!tu && !den) return '';
  if (!den || tu === den) return formatNgay(tu || den);
  return `${formatNgay(tu)} – ${formatNgay(den)}`;
};

/**
 * Nhãn trạng thái **tiền** của đơn (`hoadonkhachsan.hdks_trangthai_tt`) —
 * tách khỏi trạng thái đơn (UC-KH-THANHTOAN-01):
 * - `CHUA_THANH_TOAN` + đơn chưa huỷ ⇒ còn hạn giữ chỗ, hiện nút thanh toán.
 * - `DA_THANH_TOAN` ⇒ đã nhận tiền (webhook SePay).
 * - `HOAN_TIEN` ⇒ đã hoàn tiền tay.
 */
export const nhanTrangThaiTien = (trangThai) => {
  if (trangThai === 'DA_THANH_TOAN') return 'Đã thanh toán';
  if (trangThai === 'HOAN_TIEN') return 'Đã hoàn tiền';
  if (trangThai === 'CHUA_THANH_TOAN') return 'Chưa thanh toán';
  return 'Chưa cập nhật';
};

/** Chip trạng thái tiền: xanh khi đã thu, vàng khi chờ, xám khi hoàn. */
export const lopTrangThaiTien = (trangThai) => {
  if (trangThai === 'DA_THANH_TOAN') return 'bg-emerald-500/15 text-emerald-700';
  if (trangThai === 'HOAN_TIEN') return 'bg-surface-container text-on-surface-variant';
  if (trangThai === 'CHUA_THANH_TOAN') return 'bg-amber-500/15 text-amber-700';
  return 'bg-surface-container text-on-surface-variant';
};

/**
 * Số giây còn lại tới hạn thanh toán (âm/không có hạn ⇒ `0`).
 * @param {string|Date|null|undefined} han
 * @param {number} [now] mốc hiện tại (ms) — cho phép truyền vào để test
 */
export const giayConLai = (han, now = Date.now()) => {
  if (!han) return 0;
  const moc = new Date(String(han).replace(' ', 'T')).getTime();
  if (Number.isNaN(moc)) return 0;
  return Math.max(0, Math.floor((moc - now) / 1000));
};

/** `754` ⇒ `12:34` (đếm ngược giữ chỗ). */
export const formatDemNguoc = (giay) => {
  const tong = Math.max(0, Math.floor(Number(giay) || 0));
  const phut = Math.floor(tong / 60);
  const le = tong % 60;
  return `${String(phut).padStart(2, '0')}:${String(le).padStart(2, '0')}`;
};

/** Đơn còn thanh toán được: chưa trả tiền và chưa huỷ. */
export const coTheThanhToan = (don) =>
  Boolean(don) && don.trang_thai_tt === 'CHUA_THANH_TOAN' && don.ttd_ma !== 'TTD02';

/**
 * Gom các dòng phòng của **một đơn** theo phòng bán được (mỗi dòng là một cặp ngày +
 * khung giờ) để màn khách sạn đọc theo phòng thay vì một bảng dài (UC-KS-DONHANG-01).
 *
 * `cong_khai` = `true` khi BE báo phòng đã được sàn duyệt và là phòng bán được — chỉ khi
 * đó mới tạo được liên kết `/phong/:phongMa`. Hàm thuần, không gọi API (FE-CP-01).
 *
 * @param {Array<object>} rows
 * @returns {Array<{phong_ma:string, phong_ten:string, phong_so:string,
 *   cong_khai:boolean, dong:object[], so_dong:number, so_luong:number,
 *   tong_thanh_tien:number, tong_ks_nhan:number}>}
 */
export const gomPhongTheoMa = (rows) => {
  const ds = Array.isArray(rows) ? rows : [];
  const theoPhong = new Map();

  ds.forEach((row) => {
    const ma = row?.phong_ma;
    if (!ma) return;

    if (!theoPhong.has(ma)) {
      theoPhong.set(ma, {
        phong_ma: ma,
        phong_ten: row.phong_ten || '',
        phong_so: row.phong_so || '',
        cong_khai: row.cong_khai === true,
        dong: [],
      });
    }

    const phong = theoPhong.get(ma);
    if (row.cong_khai === true) phong.cong_khai = true;
    phong.dong.push(row);
  });

  return [...theoPhong.values()].map((phong) => ({
    ...phong,
    so_dong: phong.dong.length,
    so_luong: phong.dong.reduce((tong, row) => tong + (Number(row.so_luong) || 0), 0),
    tong_thanh_tien: phong.dong.reduce((tong, row) => tong + (Number(row.thanh_tien) || 0), 0),
    tong_ks_nhan: phong.dong.reduce((tong, row) => tong + (Number(row.giathue) || 0), 0),
  }));
};

/**
 * Tổng giá khách sạn **thực nhận** của đơn = tổng `giathue` các dòng phòng + dịch vụ.
 * Không tự trừ phí sàn ở FE: đơn có mã giảm giá thì `tổng − phí sàn` sẽ lệch.
 *
 * @param {object} don
 */
export const tongTienKsNhan = (don) => {
  const phong = Array.isArray(don?.phong) ? don.phong : [];
  const dichVu = Array.isArray(don?.dichVu) ? don.dichVu : [];
  return [...phong, ...dichVu].reduce((tong, row) => tong + (Number(row.giathue) || 0), 0);
};
