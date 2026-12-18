// src/components/letan/HopThoaiNhanDichVu.jsx
import { Link } from 'react-router-dom';
import CenterModal from '../common/CenterModal';
import { conLaiDv, khoaDongDv, moTaSoLuotDv } from '../../utils/dichVuLeTan';

/**
 * Hộp thoại nhận nhiều lượt dịch vụ của một hay nhiều đơn (UC-KS-CHECKINDV-01 §6.2).
 *
 * - Chỉ nhận props, không gọi API (FE-CP-01).
 * - Mỗi dòng một ô **Số lượt nhận**, mặc định 1, tối đa số lượt còn lại (`DVCI-08`).
 * - Mỗi **đơn** gửi một `POST` riêng (transaction theo đơn) — giống hộp thoại nhận phòng.
 *
 * @param {{
 *   isOpen: boolean,
 *   onClose: () => void,
 *   nhom: Array<{hdks_ma:string, hdks_tenkhach:string, hdks_sdt:string, dong:object[]}>,
 *   soLuong: Record<string, number|string>,
 *   onChangeSoLuong: (khoa: string, value: string) => void,
 *   ghiChu: string,
 *   onChangeGhiChu: (value: string) => void,
 *   submitting: boolean,
 *   error: string,
 *   onSubmit: () => void,
 * }} props
 */

const GHI_CHU_TOI_DA = 500;

const HopThoaiNhanDichVu = ({
  isOpen,
  onClose,
  nhom = [],
  soLuong = {},
  onChangeSoLuong,
  ghiChu = '',
  onChangeGhiChu,
  submitting = false,
  error = '',
  onSubmit,
}) => {
  const tongDong = nhom.reduce((tong, don) => tong + don.dong.length, 0);
  const tongLuot = nhom.reduce(
    (tong, don) =>
      tong +
      don.dong.reduce((sum, item) => {
        const value = Number(soLuong[khoaDongDv(item)]);
        return sum + (Number.isFinite(value) && value > 0 ? value : 0);
      }, 0),
    0
  );

  return (
    <CenterModal isOpen={isOpen} onClose={onClose} ariaLabel="Nhận dịch vụ" size="lg">
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-outline-variant/60 bg-surface-container-low px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-on-surface sm:text-lg">
            Nhận dịch vụ
          </h2>
          <p className="truncate text-xs text-on-surface-variant">
            {tongDong} dòng · {nhom.length} đơn · {tongLuot} lượt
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
            Chỉ nhận được dịch vụ <strong>đúng ngày</strong> và <strong>trong khung giờ phục vụ</strong>.
            Giờ ghi nhận là giờ máy chủ; huỷ lượt nhận nhầm được trong cùng ngày.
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
                    {don.hdks_tenkhach || '—'}
                    {don.hdks_sdt ? ` · ${don.hdks_sdt}` : ''}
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
                {don.dong.map((item) => {
                  const khoa = khoaDongDv(item);
                  const conLai = conLaiDv(item);
                  const value = soLuong[khoa] ?? 1;

                  return (
                    <li
                      key={khoa}
                      className="flex flex-wrap items-end justify-between gap-2 rounded-lg bg-surface-container-low/60 p-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-on-surface">
                          {item.dvks_ten || item.dvks_ma}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          {item.khung_gio || '—'} · đã dùng {moTaSoLuotDv(item)} · còn {conLai}
                        </p>
                      </div>

                      <label className="flex items-center gap-2">
                        <span className="text-xs text-on-surface-variant">Số lượt</span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={conLai}
                          step={1}
                          value={value}
                          onChange={(event) => onChangeSoLuong?.(khoa, event.target.value)}
                          aria-label={`Số lượt nhận ${item.dvks_ten}`}
                          className="h-11 w-20 rounded-lg border border-outline-variant bg-surface-container-lowest px-2 text-right text-sm tabular-nums text-on-surface focus:outline-none focus:ring-2 focus:ring-primary sm:h-9"
                        />
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          <label className="block space-y-1">
            <span className="text-sm font-semibold text-on-surface">Ghi chú (không bắt buộc)</span>
            <textarea
              value={ghiChu}
              onChange={(event) => onChangeGhiChu?.(event.target.value)}
              maxLength={GHI_CHU_TOI_DA}
              rows={2}
              placeholder="Ví dụ: khách đi 2 người, dùng chung một lượt…"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <span className="block text-right text-[11px] text-on-surface-variant">
              {ghiChu.length}/{GHI_CHU_TOI_DA}
            </span>
          </label>
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-outline-variant/60 bg-surface-container-low px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="min-h-11 rounded-lg border border-outline-variant px-4 text-sm font-semibold text-on-surface hover:bg-surface-container-lowest disabled:opacity-50 sm:min-h-9"
          >
            Đóng
          </button>
          <button
            type="submit"
            disabled={submitting || tongLuot <= 0}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9"
          >
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            {submitting ? 'Đang lưu…' : `Xác nhận ${tongLuot} lượt`}
          </button>
        </footer>
      </form>
    </CenterModal>
  );
};

export default HopThoaiNhanDichVu;
