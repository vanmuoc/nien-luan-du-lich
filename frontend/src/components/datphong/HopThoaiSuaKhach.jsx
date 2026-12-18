// src/components/datphong/HopThoaiSuaKhach.jsx
import CenterModal from '../common/CenterModal';
import FormKhach from '../letan/FormKhach';
import { soKhachToiDaSuat } from '../../utils/leTan';

/**
 * Hộp thoại **sửa khách lưu trú** của một suất đang ở (UC-KS-CHECKIN-01 §6.6, `CI-24`).
 *
 * - Chỉ nhận props, không gọi API (FE-CP-01); dữ liệu + lệnh lưu do hook `useSuaKhach` giữ.
 * - Gửi **toàn bộ** danh sách một lần: thêm/xoá/sửa khách rồi bấm **Lưu khách**.
 * - Thêm khách dừng ở **sức chứa phòng** (`CI-26`); lỗi định dạng ô do hook truyền xuống
 *   `dsLoi` (`CI-27`).
 * - Hộp thoại nổi giữa vùng nội dung, cao theo nội dung, trần 80dvh (FE-RSP-23).
 *
 * @param {{
 *   isOpen: boolean,
 *   onClose: () => void,
 *   suat: {don_vi: number, phong_so?: string|null, phong_ma?: string|null, phong_succhua?: number|null} | null,
 *   khach: object[],
 *   dsLoi?: Array<Record<string, string>|null>,
 *   onThem: () => void,
 *   onXoa: (index: number) => void,
 *   onDoi: (index: number, field: string, value: string) => void,
 *   submitting: boolean,
 *   error: string,
 *   onSubmit: () => void,
 * }} props
 */

const HopThoaiSuaKhach = ({
  isOpen,
  onClose,
  suat = null,
  khach = [],
  dsLoi = [],
  onThem,
  onXoa,
  onDoi,
  submitting = false,
  error = '',
  onSubmit,
}) => {
  const dong = () => {
    if (submitting) return;
    onClose?.();
  };

  const toiDa = soKhachToiDaSuat(suat);

  return (
    <CenterModal isOpen={isOpen} onClose={dong} ariaLabel="Sửa khách lưu trú" size="lg">
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-outline-variant/60 bg-surface-container-low px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-on-surface sm:text-lg">
            Sửa khách lưu trú
          </h2>
          <p className="truncate text-xs text-on-surface-variant">
            {suat
              ? `Suất ${suat.don_vi} · ${suat.phong_so || suat.phong_ma || '—'} · ${khach.length} khách`
              : '—'}
          </p>
        </div>
        <button
          type="button"
          onClick={dong}
          disabled={submitting}
          aria-label="Đóng"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition hover:bg-surface-container-lowest disabled:opacity-50"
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
        <div className="min-h-0 flex-auto space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-error-container p-3 text-sm text-on-error-container"
            >
              {error}
            </p>
          )}

          <p className="rounded-lg bg-secondary-fixed/40 px-3 py-2 text-xs text-on-secondary-fixed-variant">
            Danh sách gửi lên thay thế toàn bộ khách của suất. Số khách của suất tính theo số
            biểu mẫu đã khai.
          </p>

          {khach.map((nguoi, index) => (
            <FormKhach
              key={`sua-khach-${index}`}
              khach={nguoi}
              index={index}
              idPrefix="sua-khach"
              disabled={submitting}
              loi={dsLoi[index] || undefined}
              onChange={(field, value) => onDoi?.(index, field, value)}
              coTheXoa={khach.length > 1}
              onXoa={() => onXoa?.(index)}
            />
          ))}

          <button
            type="button"
            onClick={onThem}
            disabled={submitting || khach.length >= toiDa}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-outline-variant px-3 text-xs font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-50 sm:min-h-9"
          >
            <span className="material-symbols-outlined text-[18px]">person_add</span>
            Thêm khách
            {khach.length >= toiDa ? ` (tối đa ${toiDa})` : ''}
          </button>
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-outline-variant/60 px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={dong}
            disabled={submitting}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-outline-variant px-4 text-sm font-medium text-on-surface transition hover:bg-surface-container-low disabled:opacity-50"
          >
            Huỷ
          </button>
          <button
            type="submit"
            disabled={submitting || khach.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary transition hover:bg-primary-container disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]">save</span>
            {submitting ? 'Đang lưu…' : 'Lưu khách'}
          </button>
        </footer>
      </form>
    </CenterModal>
  );
};

export default HopThoaiSuaKhach;
