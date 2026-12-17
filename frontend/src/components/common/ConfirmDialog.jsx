// src/components/common/ConfirmDialog.jsx
import { useEffect, useRef } from "react";

/**
 * Hộp thoại xác nhận dùng chung cho toàn ứng dụng (FE-NT-03).
 * Chỉ là presentation: nhận props, không gọi API (FE-AR-01).
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {string} props.title
 * @param {string} props.message
 * @param {string} [props.confirmText]
 * @param {string} [props.cancelText]
 * @param {boolean} [props.danger] hiện nút xác nhận màu cảnh báo (mặc định true)
 * @param {() => void} props.onConfirm
 * @param {() => void} props.onCancel
 */
const ConfirmDialog = ({
  open,
  title = "Xác nhận",
  message = "",
  confirmText = "Đồng ý",
  cancelText = "Hủy bỏ",
  danger = true,
  onConfirm,
  onCancel,
}) => {
  const confirmRef = useRef(null);

  // Esc = huỷ, Enter = xác nhận; chỉ gắn khi đang mở (FE-LZY-05)
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onCancel?.();
      if (event.key === "Enter") onConfirm?.();
    };
    document.addEventListener("keydown", onKeyDown);
    confirmRef.current?.focus();
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel, onConfirm]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-y-0 right-0 z-[70] flex items-center justify-center p-4"
      style={{ left: "var(--sidebar-offset, 0px)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div
        className="absolute inset-0 bg-[#0F172A]/50 backdrop-blur-[2px]"
        onClick={onCancel}
      />

      <div className="relative w-full max-w-[92vw] max-h-[80dvh] overflow-y-auto rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 shadow-2xl sm:max-w-md sm:p-6">
        <div className="flex items-start gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              danger
                ? "bg-error-container text-on-error-container"
                : "bg-primary-container text-on-primary"
            }`}
          >
            <span className="material-symbols-outlined text-[22px]">
              {danger ? "warning" : "help"}
            </span>
          </span>
          <div className="min-w-0">
            <h2
              id="confirm-dialog-title"
              className="text-lg font-bold text-on-surface"
            >
              {title}
            </h2>
            <p className="mt-1 break-words text-sm text-outline">
              {message}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 rounded-lg border border-outline-variant px-4 py-2 text-sm font-medium text-on-surface transition-colors hover:bg-surface-container-low"
          >
            {cancelText}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            className={`min-h-11 rounded-lg px-5 py-2 text-sm font-semibold shadow-sm transition-all ${
              danger
                ? "bg-error text-on-error hover:opacity-90"
                : "bg-primary-container text-on-primary hover:bg-primary"
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
