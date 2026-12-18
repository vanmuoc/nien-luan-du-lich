// src/components/letan/HopThoaiTraPhong.jsx
import { Link } from 'react-router-dom';
import CenterModal from '../common/CenterModal';
import {
  GHI_CHU_TOI_DA,
  dsKhungGioSuat,
  gioHen,
  gioTraDuKien,
  khoaSuat,
} from '../../utils/leTan';

/**
 * Hộp thoại trả phòng nhiều suất của một hay nhiều đơn (UC-KS-TRAPHONG-01 §6.3).
 *
 * - Chỉ nhận props, không gọi API (FE-CP-01).
 * - Giờ trả là **giờ máy chủ**, không nhập tay (`CI-14`); suất trả sớm vẫn lưu bình thường (`CI-15`).
 * - Suất quá giờ trả hiện cảnh báo ngay trong hộp thoại, **không** chặn (`CI-18`).
 *
 * @param {{
 *   isOpen: boolean,
 *   onClose: () => void,
 *   nhom: Array<{hdks_ma: string, hdks_tenkhach: string, suats: object[]}>,
 *   ngay: string,
 *   ghiChu: string,
 *   onChangeGhiChu: (value: string) => void,
 *   submitting: boolean,
 *   error: string,
 *   onSubmit: () => void,
 * }} props
 */

const HopThoaiTraPhong = ({
  isOpen,
  onClose,
  nhom = [],
  ngay = '',
  ghiChu = '',
  onChangeGhiChu,
  submitting = false,
  error = '',
  onSubmit,
}) => {
  const tongSuat = nhom.reduce((tong, don) => tong + don.suats.length, 0);

  return (
    <CenterModal isOpen={isOpen} onClose={onClose} ariaLabel="Trả phòng" size="lg">
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-outline-variant/60 bg-surface-container-low px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-on-surface sm:text-lg">
            Trả phòng
          </h2>
          <p className="truncate text-xs text-on-surface-variant">
            {tongSuat} suất · {nhom.length} đơn · giờ trả là giờ máy chủ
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

      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit?.();
        }}
        className="flex min-h-0 flex-auto flex-col"
      >
        <div className="min-h-0 flex-auto space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-error-container p-3 text-sm text-on-error-container"
            >
              {error}
            </p>
          )}

          <p className="rounded-lg bg-surface-container-low p-3 text-xs text-on-surface-variant">
            Trả sớm luôn được và không nhả suất đã bán; khách đánh giá được ngay sau khi trả
            phòng.
          </p>

          {nhom.map((don) => (
            <section
              key={don.hdks_ma}
              className="space-y-3 rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface">{don.hdks_ma}</p>
                  <p className="truncate text-xs text-on-surface-variant">
                    {don.hdks_tenkhach || '—'} · {don.suats.length} suất
                  </p>
                </div>
                <Link
                  to={`/hotel/dat-phong/${encodeURIComponent(don.hdks_ma)}`}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-outline-variant px-2 text-xs font-semibold text-on-surface hover:bg-surface-container-low"
                >
                  <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                  Mở đơn
                </Link>
              </div>

              <ul className="space-y-2">
                {don.suats.map((suat) => {
                  const khungGio = dsKhungGioSuat(suat, ngay);
                  const treGio = Number(suat.tre_gio) || 0;

                  return (
                    <li
                      key={khoaSuat(suat)}
                      className="rounded-lg bg-surface-container-low/60 p-2"
                    >
                      <p className="text-sm font-medium text-on-surface">
                        Suất {suat.don_vi} ·{' '}
                        {suat.phong_so || suat.phong_ma || 'Chưa gán phòng'}
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {khungGio.length
                          ? khungGio
                              .map(
                                (kg) =>
                                  `${kg.kg_ten} ${kg.gio}${kg.qua_dem ? ' (+1)' : ''}${
                                    kg.hom_qua ? ' · hôm qua' : ''
                                  }`
                              )
                              .join(' · ')
                          : 'Không có khung giờ'}
                      </p>
                      <p className="mt-0.5 text-xs text-on-surface-variant">
                        Nhận {gioHen(suat) || '—'}
                        {gioTraDuKien(suat) ? ` · dự kiến trả ${gioTraDuKien(suat)}` : ''}
                      </p>
                      {treGio > 0 && (
                        <p className="mt-1 text-xs font-semibold text-error">
                          Trễ trả phòng · {treGio} phút
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-on-surface-variant">
              Ghi chú chung (không bắt buộc)
            </span>
            <textarea
              rows={2}
              maxLength={GHI_CHU_TOI_DA}
              value={ghiChu}
              onChange={(event) => onChangeGhiChu?.(event.target.value)}
              placeholder="Ví dụ: khách trả sớm, phòng cần dọn gấp…"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <span className="mt-1 block text-right text-[11px] text-outline">
              {ghiChu.length}/{GHI_CHU_TOI_DA}
            </span>
          </label>
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-outline-variant/60 px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-outline-variant px-4 text-sm font-medium text-on-surface transition hover:bg-surface-container-low disabled:opacity-50"
          >
            Đóng
          </button>
          <button
            type="submit"
            disabled={submitting || tongSuat === 0}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary transition hover:bg-primary-container disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            {submitting ? 'Đang lưu…' : `Xác nhận trả phòng (${tongSuat})`}
          </button>
        </footer>
      </form>
    </CenterModal>
  );
};

export default HopThoaiTraPhong;
