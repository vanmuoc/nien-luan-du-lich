// src/components/letan/HopThoaiKhachSuat.jsx
import CenterModal from '../common/CenterModal';
import {
  NHAN_GIOI_TINH,
  NHAN_LOAI_GIAY_TO,
  gioHen,
  gioTraDuKien,
} from '../../utils/leTan';
import { formatNgay, formatThoiDiem } from '../../utils/donDatPhong';

/**
 * Hộp thoại **khách lưu trú của một suất** mở từ bảng lễ tân (`CI-29`).
 *
 * - Chỉ nhận props, không gọi API (FE-CP-01): hook `useKhachSuat` tải
 *   `GET /api/dat-phong-ks/:hdksMa` rồi lọc đúng `phongVatLy[].khach`.
 * - Đầu hộp thoại: phòng/suất, số khách / sức chứa, **giờ nhận thực tế**, **giờ trả**
 *   (thực tế khi đã trả, còn lại là dự kiến) và ghi chú nhận/trả.
 * - Mỗi khách một thẻ đủ **8 trường** khai báo (`CI-21`): họ tên, loại + số giấy tờ,
 *   ngày sinh, giới tính, quốc tịch, quê quán, thường trú.
 * - Hộp thoại nổi giữa vùng nội dung, cao theo nội dung, trần 80dvh; khách nhiều thì
 *   phần thân tự cuộn (FE-RSP-22/23).
 *
 * @param {{
 *   isOpen: boolean,
 *   onClose: () => void,
 *   suat: object|null,
 *   khach: object[],
 *   loading?: boolean,
 *   error?: string,
 *   onThuLai?: () => void,
 * }} props
 */

const NHAN = 'text-[11px] font-medium uppercase tracking-wide text-outline';
const GIA_TRI = 'mt-0.5 break-words text-sm text-on-surface';

const HopThoaiKhachSuat = ({
  isOpen,
  onClose,
  suat = null,
  khach = [],
  loading = false,
  error = '',
  onThuLai,
}) => {
  const phong = suat?.phong_so || suat?.phong_ma || '—';
  const soKhach = Array.isArray(khach) ? khach.length : 0;
  const sucChua = suat?.phong_succhua ?? null;
  const nhanLuc = formatThoiDiem(suat?.checkin?.luc);
  const daTra = Boolean(suat?.checkout?.luc);
  const traLuc = daTra ? formatThoiDiem(suat?.checkout?.luc) : '';
  const traDuKien = gioTraDuKien(suat);
  const ghiChuNhan = String(suat?.checkin?.ghi_chu || '').trim();
  const ghiChuTra = String(suat?.checkout?.ghi_chu || '').trim();

  const gioTraText = daTra ? traLuc : traDuKien ? `${traDuKien} (dự kiến)` : 'Chưa trả';

  return (
    <CenterModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel={`Khách lưu trú của phòng ${phong}`}
      size="lg"
    >
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-outline-variant/60 bg-surface-container-low px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-on-surface sm:text-lg">
            Khách phòng {phong}
          </h2>
          <p className="truncate text-xs text-on-surface-variant">
            Suất {suat?.don_vi ?? '—'} · Đơn {suat?.hdks_ma || '—'} · {soKhach} khách
            {sucChua === null ? '' : ` / sức chứa ${sucChua}`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition hover:bg-surface-container-lowest"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </header>

      <div className="min-h-0 flex-auto space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl border border-outline-variant/60 bg-surface-container-low/60 p-3 sm:grid-cols-3">
          <div className="min-w-0">
            <dt className={NHAN}>Nhận phòng</dt>
            <dd className={`${GIA_TRI} tabular-nums`}>{nhanLuc || '—'}</dd>
          </div>
          <div className="min-w-0">
            <dt className={NHAN}>Trả phòng</dt>
            <dd className={`${GIA_TRI} tabular-nums ${daTra ? '' : 'text-on-surface-variant'}`}>
              {gioTraText}
            </dd>
          </div>
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <dt className={NHAN}>Giờ hẹn</dt>
            <dd className={`${GIA_TRI} tabular-nums`}>
              {gioHen(suat) || '—'}
              {traDuKien ? ` → ${traDuKien}` : ''}
            </dd>
          </div>
          {(ghiChuNhan || ghiChuTra) && (
            <div className="col-span-2 min-w-0 sm:col-span-3">
              <dt className={NHAN}>Ghi chú</dt>
              <dd className="mt-0.5 space-y-0.5 break-words text-sm text-on-surface">
                {ghiChuNhan && <p>Nhận: {ghiChuNhan}</p>}
                {ghiChuTra && <p>Trả: {ghiChuTra}</p>}
              </dd>
            </div>
          )}
        </dl>

        {loading ? (
          <div className="space-y-2" aria-hidden="true">
            {[0, 1].map((item) => (
              <div key={item} className="h-24 animate-pulse rounded-xl bg-surface-container" />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-error-container p-3 text-sm text-on-error-container"
          >
            <span className="min-w-0">{error}</span>
            {onThuLai && (
              <button
                type="button"
                onClick={onThuLai}
                className="min-h-11 rounded-lg border border-on-error-container/40 px-3 text-xs font-semibold sm:min-h-9"
              >
                Thử lại
              </button>
            )}
          </div>
        ) : soKhach === 0 ? (
          <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest px-4 py-6 text-center text-sm text-on-surface-variant">
            Suất này chưa khai báo khách lưu trú. Mở chi tiết đơn để bổ sung nếu khách đang ở.
          </p>
        ) : (
          <section aria-label="Danh sách khách lưu trú" className="space-y-2">
            <p className="text-xs text-on-surface-variant">
              {soKhach} khách đã khai · khách #1 là người đại diện
            </p>
            {khach.map((nguoi, index) => (
              <article
                key={`${nguoi?.stt ?? index}-${nguoi?.so_giay_to ?? ''}`}
                className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <p className="min-w-0 truncate text-sm font-semibold text-on-surface">
                    Khách {nguoi?.stt ?? index + 1} · {nguoi?.ho_ten || '—'}
                  </p>
                  <span className="rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-semibold text-on-surface-variant">
                    {NHAN_GIOI_TINH[nguoi?.gioi_tinh] || nguoi?.gioi_tinh || '—'}
                  </span>
                </div>

                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-3">
                  <div className="min-w-0">
                    <dt className={NHAN}>Loại giấy tờ</dt>
                    <dd className={GIA_TRI}>
                      {NHAN_LOAI_GIAY_TO[nguoi?.loai_giay_to] || nguoi?.loai_giay_to || '—'}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className={NHAN}>Số giấy tờ</dt>
                    <dd className={`${GIA_TRI} tabular-nums`}>{nguoi?.so_giay_to || '—'}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className={NHAN}>Ngày sinh</dt>
                    <dd className={`${GIA_TRI} tabular-nums`}>
                      {nguoi?.ngay_sinh ? formatNgay(nguoi.ngay_sinh) : '—'}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className={NHAN}>Giới tính</dt>
                    <dd className={GIA_TRI}>
                      {NHAN_GIOI_TINH[nguoi?.gioi_tinh] || nguoi?.gioi_tinh || '—'}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className={NHAN}>Quốc tịch</dt>
                    <dd className={GIA_TRI}>{nguoi?.quoc_tich || '—'}</dd>
                  </div>
                  <div className="col-span-2 min-w-0 sm:col-span-1">
                    <dt className={NHAN}>Quê quán</dt>
                    <dd className={GIA_TRI}>{nguoi?.que_quan || '—'}</dd>
                  </div>
                  <div className="col-span-2 min-w-0 sm:col-span-3">
                    <dt className={NHAN}>Thường trú</dt>
                    <dd className={GIA_TRI}>{nguoi?.thuong_tru || '—'}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </section>
        )}
      </div>

      <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-outline-variant/60 px-4 py-3 sm:px-5">
        <p className="min-w-0 text-[11px] text-outline">
          Chỉ đọc — sửa khách ở chi tiết đơn (khi suất đang ở).
        </p>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-outline-variant px-4 text-sm font-medium text-on-surface transition hover:bg-surface-container-low sm:min-h-9"
        >
          Đóng
        </button>
      </footer>
    </CenterModal>
  );
};

export default HopThoaiKhachSuat;
