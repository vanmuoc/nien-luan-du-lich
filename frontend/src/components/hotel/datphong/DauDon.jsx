// src/components/hotel/datphong/DauDon.jsx
import {
  formatNgay,
  formatThoiDiem,
  formatTien,
  lopTrangThai,
  lopTrangThaiTien,
  nhanTrangThai,
  nhanTrangThaiTien,
} from '../../../utils/donDatPhong';

/**
 * Đầu trang chi tiết đơn của khách sạn (UC-KS-DONHANG-01): mã đơn, trạng thái đơn/tiền,
 * khách sạn, khách đặt, khoảng ngày lưu trú và tổng khách đã trả.
 *
 * Chỉ nhận props, không gọi API (FE-CP-01). Khoảng ngày lấy từ chính các dòng phòng vì
 * payload **chi tiết** không trả `ngay_nhan`/`ngay_tra` (chỉ dòng danh sách mới có).
 *
 * @param {{don:object}} props
 */
const DauDon = ({ don }) => {
  const phong = Array.isArray(don?.phong) ? don.phong : [];
  const ngay = phong
    .map((row) => row.ngay)
    .filter(Boolean)
    .sort();
  const tuNgay = ngay[0] || '';
  const denNgay = ngay[ngay.length - 1] || '';
  const soPhong = phong.reduce((tong, row) => tong + (Number(row.so_luong) || 0), 0);
  const moTaNgay =
    tuNgay && tuNgay !== denNgay
      ? `${formatNgay(tuNgay)} – ${formatNgay(denNgay)}`
      : formatNgay(tuNgay);

  return (
    <section className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-bold text-on-surface sm:text-xl">{don.hdks_ma}</h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${lopTrangThai(
                don.ttd_ma
              )}`}
            >
              {nhanTrangThai(don)}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${lopTrangThaiTien(
                don.trang_thai_tt
              )}`}
            >
              {nhanTrangThaiTien(don.trang_thai_tt)}
            </span>
          </div>
          <p className="mt-1 break-words text-sm text-on-surface-variant">{don.ks_ten || '—'}</p>
          <p className="mt-0.5 break-words text-xs text-on-surface-variant">
            Đặt lúc {formatThoiDiem(don.hdks_thoidiemlaphd) || '—'} · Khách đặt:{' '}
            {don.hdks_tenkhach || '—'}
          </p>
        </div>

        <div className="text-right">
          <p className="text-xs uppercase tracking-wide text-outline">Khách đã thanh toán</p>
          <p className="text-xl font-bold tabular-nums text-primary sm:text-2xl">
            {formatTien(don.tong_tien_thanhtoan)}
          </p>
          <p className="mt-0.5 text-xs text-on-surface-variant">
            {soPhong} phòng{moTaNgay ? ` · ${moTaNgay}` : ''}
          </p>
        </div>
      </div>
    </section>
  );
};

export default DauDon;
