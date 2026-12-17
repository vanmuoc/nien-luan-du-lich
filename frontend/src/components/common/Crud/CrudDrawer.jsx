// src/components/common/Crud/CrudDrawer.jsx
import { useEffect, useRef } from "react";
import CenterModal from "../CenterModal";

const CrudDrawer = ({
  isOpen,
  onClose,
  title,
  description,
  onSubmit,
  isEditing,
  children,
  error,
  submitting = false,
  submitLabel,
  /**
   * Bậc bề rộng tối đa của hộp thoại (FE-RSP-23): `sm` 416px, `md` 544px,
   * `lg` 704px, `xl` 896px — chỉ là trần, popup vẫn ôm nội dung theo chiều cao.
   * `wide` giữ tương thích với các nơi gọi cũ (tương đương `lg`).
   */
  size = "md",
  wide = false,
}) => {
  const formRef = useRef(null);

  /**
   * Lưu thất bại ⇒ cuộn form về đầu để thấy trọn cảnh báo.
   * Vì sao cần: form dài hơn 80dvh nên người dùng đã cuộn xuống, banner lỗi
   * nằm ở đầu vùng cuộn sẽ bị che (UC-KS-KHUNGGIO-01 §10).
   */
  useEffect(() => {
    if (!error || !formRef.current) return;
    formRef.current.scrollTo({ top: 0, behavior: "smooth" });
  }, [error]);

  return (
    // Popup giữa, cao theo nội dung với trần 80dvh — FE-RSP-12/23.
    // Giữ nguyên toàn bộ form, nút bấm và logic của nơi gọi.
    <CenterModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel={title || "Biểu mẫu"}
      size={wide ? "lg" : size}
    >
      <div className="flex items-center justify-between border-b border-outline-variant/60 bg-surface-container-lowest p-4 sm:p-6">
        <div className="min-w-0">
          <h2 className="text-headline-md font-headline-md font-bold text-on-surface">
            {title}
          </h2>
          <p className="mt-0.5 text-body-sm font-body-sm text-outline">
            {description}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-outline transition-colors hover:bg-surface-container-low hover:text-on-surface sm:h-8 sm:w-8"
          aria-label="Đóng"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      <form
        ref={formRef}
        className="min-h-0 flex-auto space-y-5 overflow-y-auto p-4 sm:p-6"
        onSubmit={onSubmit}
      >
        {error && (
          <div
            role="alert"
            className="rounded-lg bg-error-container p-3 text-on-error-container text-sm"
          >
            {error}
          </div>
        )}
        {/* Render các trường nhập liệu được truyền vào */}
        {children}
      </form>

      <div className="flex items-center justify-end gap-3 border-t border-outline-variant/60 bg-surface-container-lowest p-4 sm:px-6">
        <button
          onClick={onClose}
          className="min-h-11 rounded-lg border border-outline-variant px-4 py-2 text-label-md font-label-md text-on-surface transition-colors hover:bg-surface-container-low"
          type="button"
        >
          Hủy bỏ
        </button>
        <button
          onClick={onSubmit}
          disabled={submitting}
          className="min-h-11 rounded-lg bg-primary-container px-5 py-2 text-label-md font-label-md font-semibold text-on-primary shadow-sm transition-all hover:bg-primary disabled:cursor-not-allowed disabled:opacity-60"
          type="button"
        >
          {submitting ? "Đang lưu..." : submitLabel || (isEditing ? "Lưu thay đổi" : "Thêm mới")}
        </button>
      </div>
    </CenterModal>
  );
};

export default CrudDrawer;
