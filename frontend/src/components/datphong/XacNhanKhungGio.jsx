// src/components/datphong/XacNhanKhungGio.jsx
import { dm, homNay, moTaKhoangThoiGian, thuCuaNgay } from '../khachhang/phongLichGia';
import { moTaGioPhucVu } from '../khachhang/datPhong';
import { formatTien } from '../../utils/donDatPhong';

/**
 * Cửa sổ **xác nhận khung giờ** trước khi tạo đơn (`DP-01..DP-06`).
 *
 * - Hiện giữa form đặt phòng và lần gọi `POST /api/auth/customer/orders`: khách đọc
 *   thông báo xong bấm **Xác nhận & thanh toán** mới tạo đơn + giữ tồn 15 phút
 *   (`UC-KH-DATPHONG-03` §6.1). Đóng cửa sổ = chưa có gì xảy ra.
 * - Mốc so sánh là **giờ nhận phòng** (`kg_checkin`) của khung **sớm nhất** trong đơn,
 *   tính bằng đồng hồ máy khách tại lúc bấm nút; chỉ **cảnh báo**, không chặn.
 * - **Chỉ nhận props** (FE-CP-01): không gọi API, không đọc localStorage, không tự tính tiền.
 *
 * @param {{thongTin: object|null, phong: object|null, tongTien?: number,
 *   soKhungGio?: number, soPhong?: number,
 *   submitting?: boolean, onXacNhan?: Function, onQuayLai?: Function}} props
 */
const XacNhanKhungGio = ({
  thongTin,
  phong,
  tongTien = 0,
  soKhungGio = 0,
  soPhong = 0,
  submitting = false,
  onXacNhan,
  onQuayLai,
}) => {
  const conLaiPhut = thongTin?.conLaiPhut ?? null;
  const daQuaNgay = thongTin?.daQuaNgay === true;
  const chuaRoGio = !daQuaNgay && conLaiPhut === null;
  const daTre = !daQuaNgay && conLaiPhut !== null && conLaiPhut < 0;

  const nhanNgay = thongTin?.ngay
    ? thongTin.ngay === homNay()
      ? 'hôm nay'
      : `ngày ${dm(thongTin.ngay)} (${thuCuaNgay(thongTin.ngay)})`
    : '';
  const nhanGio = moTaGioPhucVu(thongTin?.checkin, thongTin?.checkout);
  const tenKhung = thongTin?.kg_ten || 'khung giờ đã chọn';
  const soKhungKhac = Math.max(0, Number(thongTin?.soKhungKhac) || 0);

  const trangThai = daQuaNgay
    ? {
        icon: 'event_busy',
        lop: 'text-error',
        nhan: 'Khung giờ không còn hiệu lực',
        ghiChu:
          'Trang có thể đã được mở từ hôm trước. Hãy quay lại bảng giá để chọn ngày mới.',
      }
    : daTre
      ? {
          icon: 'history',
          lop: 'text-amber-600',
          nhan: 'Khung giờ đã bắt đầu',
          ghiChu:
            'Khách sạn có thể không giữ phòng nếu bạn tới muộn. Bạn vẫn có thể đặt và thanh toán.',
        }
      : chuaRoGio
        ? {
            icon: 'help',
            lop: 'text-on-surface-variant',
            nhan: 'Kiểm tra lại khung giờ',
            ghiChu: 'Không đọc được giờ nhận phòng — khách sạn sẽ liên hệ để xác nhận giờ.',
          }
        : {
            icon: 'schedule',
            lop: 'text-primary',
            nhan: 'Khung giờ sắp tới',
            ghiChu:
              'Sau khi xác nhận, hệ thống tạo đơn và giữ chỗ 15 phút để bạn quét mã QR.',
          };

  return (
    <>
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-outline-variant/60 bg-surface-container-low px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-on-surface sm:text-lg">
            Xác nhận khung giờ
          </h2>
          <p className="truncate text-xs text-on-surface-variant">
            {phong?.phong_ten || 'Phòng đang xem'}
          </p>
        </div>
        <button
          type="button"
          onClick={onQuayLai}
          disabled={submitting}
          aria-label="Quay lại chọn khung giờ"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition hover:bg-surface-container-lowest disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </button>
      </header>

      <div className="min-h-0 flex-auto space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3 rounded-xl bg-surface-container-low px-3 py-3">
          <span className={`material-symbols-outlined text-2xl ${trangThai.lop}`}>
            {trangThai.icon}
          </span>
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-semibold text-on-surface">{trangThai.nhan}</p>

            {daQuaNgay ? (
              <p className="text-sm text-on-surface-variant">
                Ngày <strong className="text-on-surface">{dm(thongTin?.ngay)}</strong> đã qua — hãy
                quay lại chọn khung giờ khác trong bảng giá.
              </p>
            ) : chuaRoGio ? (
              <p className="text-sm text-on-surface-variant">
                Khung giờ <strong className="text-on-surface">“{tenKhung}”</strong>
                {nhanGio ? ` (${nhanGio})` : ''} {nhanNgay}. Chưa xác định được giờ nhận phòng.
              </p>
            ) : (
              <p className="text-sm text-on-surface-variant">
                Khung giờ <strong className="text-on-surface">“{tenKhung}”</strong>
                {nhanGio ? ` (${nhanGio})` : ''} {nhanNgay}
                {daTre ? ' đã qua giờ nhận phòng ' : ' sẽ bắt đầu sau '}
                <strong className="text-on-surface">{moTaKhoangThoiGian(conLaiPhut)}</strong>.
              </p>
            )}

            <p className="text-xs text-on-surface-variant">{trangThai.ghiChu}</p>
          </div>
        </div>

        {soKhungKhac > 0 && (
          <p className="text-xs text-on-surface-variant">
            Và {soKhungKhac} khung giờ khác trong đơn.
          </p>
        )}

        <div className="rounded-xl border border-outline-variant/60 px-3 py-2">
          <p className="text-xs text-on-surface-variant">
            {phong?.phong_ten || 'Phòng đang xem'}
            {soKhungGio > 0 && (
              <>
                {' · '}
                {soKhungGio} khung giờ
                {soPhong > soKhungGio ? ` · ${soPhong} phòng` : ''}
              </>
            )}
          </p>
          <p className="text-sm text-on-surface">
            Tạm tính{' '}
            <span className="font-semibold text-primary">{formatTien(tongTien)}</span>
          </p>
        </div>

        <p className="text-xs text-on-surface-variant">
          Giá cuối cùng do hệ thống tính lại theo giá tại thời điểm đặt.
        </p>
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-outline-variant/60 bg-surface-container-low px-4 py-3 sm:px-5">
        <button
          type="button"
          onClick={onQuayLai}
          disabled={submitting}
          autoFocus={daQuaNgay}
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-outline-variant px-4 text-sm font-medium text-on-surface transition hover:bg-surface-container-lowest disabled:cursor-not-allowed disabled:opacity-60"
        >
          Quay lại chọn giờ
        </button>

        {!daQuaNgay && (
          <button
            type="button"
            onClick={onXacNhan}
            disabled={submitting}
            autoFocus
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary transition hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span
              className={`material-symbols-outlined text-[18px] ${
                submitting ? 'animate-spin' : ''
              }`}
            >
              {submitting ? 'progress_activity' : 'qr_code_2'}
            </span>
            {submitting ? 'Đang tạo đơn…' : 'Xác nhận & thanh toán'}
          </button>
        )}
      </footer>
    </>
  );
};

export default XacNhanKhungGio;
