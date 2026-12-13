// src/components/hotel/dichvuks/dichVuKSFormShared.jsx
// Chuỗi lớp dùng chung cho form/panel dịch vụ; mỗi dòng ≤ 100 ký tự (§9.1).

/** Ô nhập chuẩn: luôn chiếm trọn cột, cao tối thiểu 44px (FE-RSP-05). */
export const inputClass =
  "w-full min-h-11 px-3.5 py-2 bg-surface-container-lowest border " +
  "border-outline-variant rounded-lg text-body-md text-on-surface " +
  "placeholder:text-outline focus:outline-none focus:ring-2 " +
  "focus:ring-primary-container transition-all";

export const labelClass = "block text-label-md font-label-md text-on-surface";

/** Nút phụ trong panel ảnh/giá. */
export const subButtonClass =
  "inline-flex min-h-9 items-center justify-center gap-1 rounded-lg border " +
  "border-outline-variant px-3 text-label-sm font-label-sm text-on-surface " +
  "transition-colors hover:bg-surface-container-low " +
  "disabled:cursor-not-allowed disabled:opacity-50";

/** Khung báo lỗi trong panel và dưới bộ lọc. */
export const errorBoxClass =
  "rounded-lg bg-error-container px-3 py-2 text-label-sm text-on-error-container";

/** Thẻ chọn một khu phục vụ (checkbox). */
export const cardOptionClass =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border " +
  "border-outline-variant px-3 py-2 hover:bg-surface-container-low";

export const mainBadgeClass =
  "absolute left-1 top-1 rounded bg-amber-400 px-1.5 py-0.5 " +
  "text-[10px] font-bold text-slate-900";

export const textActionClass =
  "min-h-8 shrink-0 rounded px-2 text-label-sm text-primary " +
  "hover:bg-surface-container-low disabled:opacity-50";

export const dangerActionClass =
  "min-h-8 shrink-0 rounded px-2 text-label-sm text-error " +
  "hover:bg-error-container/40 disabled:opacity-50";

export const fileInputClass =
  "block w-full text-body-sm text-on-surface file:mr-2 file:rounded-lg " +
  "file:border-0 file:bg-surface-container-high file:px-3 file:py-2 " +
  "file:text-label-sm";

/** Một ô nhập có nhãn + gợi ý (FE-FM-02). */
export const Field = ({ id, label, required, help, children, full = false }) => (
  <div className={`space-y-1.5 ${full ? "md:col-span-2" : ""}`}>
    <label htmlFor={id} className={labelClass}>
      {label}
      {required && <span className="ml-1 text-error">*</span>}
    </label>
    {children}
    {help && <p className="text-label-sm text-outline">{help}</p>}
  </div>
);
