// src/components/letan/HopThoaiCheckin.jsx
import { Link } from 'react-router-dom';
import CenterModal from '../common/CenterModal';
import FormKhach from './FormKhach';
import { formatNgay, formatTien } from '../../utils/donDatPhong';
import {
  GHI_CHU_TOI_DA,
  dsKhungGioSuat,
  khoaSuat,
  lyDoKhoaNhan,
  moTaCuaSoNhan,
  soKhachToiDaSuat,
} from '../../utils/leTan';

/**
 * Hộp thoại nhận phòng nhiều suất của một hay nhiều đơn (UC-KS-CHECKIN-01 §6.4).
 *
 * - Chỉ nhận props, không gọi API (FE-CP-01); trang truyền danh sách suất đang chọn,
 *   **danh sách khách lưu trú** từng suất và ghi chú chung.
 * - **Dịch vụ của đơn chỉ đọc**: đây là màn nhận phòng, không sửa đơn (`CI-12`).
 * - Mỗi đơn một khối; mỗi suất một danh sách biểu mẫu khách (1..`soKhachToiDaSuat`).
 *   Số khách của suất = **số biểu mẫu**, server tự đặt `cki_so_khach` (CI-21).
 * - Đủ **sức chứa phòng** thì nút **Thêm khách** tắt (`CI-26`); lỗi định dạng ô do
 *   trang truyền xuống `dsLoi` (`CI-27`).
 *
 * @param {{
 *   isOpen: boolean,
 *   onClose: () => void,
 *   nhom: Array<{hdks_ma: string, hdks_tenkhach: string, suats: object[]}>,
 *   chiTietDon: Record<string, {loading?: boolean, error?: string, dichVu?: object[]}>,
 *   dsKhach: Record<string, object[]>,
 *   dsLoi?: Record<string, Array<Record<string, string>|null>>,
 *   onThemKhach: (khoa: string) => void,
 *   onXoaKhach: (khoa: string, index: number) => void,
 *   onDoiKhach: (khoa: string, index: number, field: string, value: string) => void,
 *   ghiChu: string,
 *   onChangeGhiChu: (value: string) => void,
 *   submitting: boolean,
 *   error: string,
 *   onSubmit: () => void,
 * }} props
 */

const HopThoaiCheckin = ({
  isOpen,
  onClose,
  nhom = [],
  chiTietDon = {},
  dsKhach = {},
  dsLoi = {},
  onThemKhach,
  onXoaKhach,
  onDoiKhach,
  ghiChu = '',
  onChangeGhiChu,
  submitting = false,
  error = '',
  onSubmit,
}) => {
  const tongSuat = nhom.reduce((tong, don) => tong + don.suats.length, 0);
  const tongKhach = nhom.reduce(
    (tong, don) =>
      tong +
      don.suats.reduce(
        (dem, suat) => dem + (dsKhach[khoaSuat(suat)]?.length ?? 0),
        0
      ),
    0
  );
  // Suất ngoài **cửa sổ nhận phòng** (BE đã suy ra bằng giờ server — `CI-30`): chặn xác nhận
  // ngay trong hộp thoại, kèm lý do; server vẫn trả `409` nếu dữ liệu đã cũ.
  const suatBiKhoa = nhom.flatMap((don) =>
    don.suats.filter((suat) => suat.nhan_duoc === false)
  );
  const khoaNhan = suatBiKhoa.length > 0;

  return (
    <CenterModal isOpen={isOpen} onClose={onClose} ariaLabel="Nhận phòng" size="lg">
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-outline-variant/60 bg-surface-container-low px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-on-surface sm:text-lg">
            Nhận phòng
          </h2>
          <p className="truncate text-xs text-on-surface-variant">
            {tongSuat} suất · {tongKhach} khách · {nhom.length} đơn · giờ nhận là giờ máy chủ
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

          {khoaNhan && (
            <div
              role="alert"
              className="rounded-lg bg-error-container p-3 text-sm text-on-error-container"
            >
              <p className="font-semibold">Chưa nhận phòng được:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {suatBiKhoa.map((suat) => (
                  <li key={khoaSuat(suat)}>
                    Suất {suat.don_vi} · {suat.phong_so || suat.phong_ma || '—'}:{' '}
                    {lyDoKhoaNhan(suat) || 'ngoài cửa sổ nhận phòng'}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="rounded-lg bg-secondary-fixed/40 px-3 py-2 text-xs text-on-secondary-fixed-variant">
            Khai đủ từng khách lưu trú: mỗi khách một biểu mẫu. Số khách của suất tính theo
            số biểu mẫu đã khai, tối đa bằng sức chứa phòng.
          </p>

          {nhom.map((don) => {
            const chiTiet = chiTietDon[don.hdks_ma] || {};
            const dichVu = Array.isArray(chiTiet.dichVu) ? chiTiet.dichVu : [];

            return (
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

                <ul className="space-y-3">
                  {don.suats.map((suat) => {
                    const khoa = khoaSuat(suat);
                    const khungGio = dsKhungGioSuat(suat);
                    const khach = Array.isArray(dsKhach[khoa]) ? dsKhach[khoa] : [];
                    const toiDa = soKhachToiDaSuat(suat);
                    const conThem = khach.length < toiDa;

                    return (
                      <li
                        key={khoa}
                        className="space-y-2 rounded-lg bg-surface-container-low/60 p-2"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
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
                              {suat.phong_succhua ? ` · sức chứa ${suat.phong_succhua}` : ''}
                            </p>
                          </div>
                          <span className="whitespace-nowrap rounded-full bg-surface-container px-2 py-0.5 text-xs font-semibold text-on-surface-variant">
                            {khach.length} khách
                          </span>
                        </div>

                        {moTaCuaSoNhan(suat) && (
                          <p
                            className={`text-xs ${
                              suat.nhan_duoc === false
                                ? 'font-semibold text-error'
                                : 'text-on-surface-variant'
                            }`}
                          >
                            Cửa sổ nhận phòng: {moTaCuaSoNhan(suat)}
                          </p>
                        )}

                        <div className="space-y-2">
                          {khach.map((nguoi, index) => (
                            <FormKhach
                              key={`${khoa}-khach-${index}`}
                              khach={nguoi}
                              index={index}
                              idPrefix={khoa}
                              disabled={submitting}
                              loi={dsLoi[khoa]?.[index] || undefined}
                              onChange={(field, value) => onDoiKhach?.(khoa, index, field, value)}
                              coTheXoa={khach.length > 1}
                              onXoa={() => onXoaKhach?.(khoa, index)}
                            />
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => onThemKhach?.(khoa)}
                          disabled={!conThem || submitting}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-outline-variant px-3 text-xs font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-50 sm:min-h-9"
                        >
                          <span className="material-symbols-outlined text-[18px]">person_add</span>
                          Thêm khách
                          {!conThem ? ` (tối đa ${toiDa})` : ''}
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-outline">
                    Dịch vụ của đơn (chỉ đọc)
                  </p>
                  {chiTiet.loading ? (
                    <div className="mt-1 h-10 animate-pulse rounded-lg bg-surface-container" />
                  ) : chiTiet.error ? (
                    <p className="mt-1 text-xs text-error">{chiTiet.error}</p>
                  ) : dichVu.length ? (
                    <ul className="mt-1 space-y-0.5">
                      {dichVu.map((row, index) => (
                        <li
                          key={`${row.dvks_ma}-${row.ngay}-${index}`}
                          className="flex flex-wrap justify-between gap-x-2 text-xs text-on-surface-variant"
                        >
                          <span className="min-w-0">
                            {row.dvks_ten || row.dvks_ma} × {row.so_luong}
                            <span className="text-outline"> · {formatNgay(row.ngay)}</span>
                          </span>
                          <span className="tabular-nums text-on-surface">
                            {formatTien(row.thanh_tien)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-xs text-outline">Đơn không kèm dịch vụ nào.</p>
                  )}
                </div>
              </section>
            );
          })}

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-on-surface-variant">
              Ghi chú chung (không bắt buộc)
            </span>
            <textarea
              rows={2}
              maxLength={GHI_CHU_TOI_DA}
              value={ghiChu}
              onChange={(event) => onChangeGhiChu?.(event.target.value)}
              placeholder="Ví dụ: khách tới muộn, đã thu thêm phụ phí…"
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
            disabled={submitting || tongSuat === 0 || khoaNhan}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary transition hover:bg-primary-container disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]">login</span>
            {submitting
              ? 'Đang lưu…'
              : khoaNhan
                ? 'Chưa tới cửa sổ nhận phòng'
                : `Xác nhận nhận phòng (${tongSuat})`}
          </button>
        </footer>
      </form>
    </CenterModal>
  );
};

export default HopThoaiCheckin;
