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
  wide = false,
  submitLabel,
}) => {
  return (
    // Khung cố định + overflow-hidden: panel trượt ra ngoài không tạo cuộn ngang (FE-RSP-02)
    <div
      className={`fixed inset-0 z-40 overflow-hidden ${isOpen ? "" : "pointer-events-none"}`}
      inert={!isOpen}
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-[#0F172A]/40 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />

      {/* Panel */}
      <aside
        className={`absolute top-0 right-0 flex h-dvh w-full max-w-[90vw] flex-col border-l border-outline-variant bg-surface-container-lowest shadow-2xl transition-transform duration-300 ${
          wide ? "sm:max-w-[720px]" : "sm:max-w-[500px]"
        } ${isOpen ? "translate-x-0" : "translate-x-full"}`}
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

        <form className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6" onSubmit={onSubmit}>
          {error && (
            <div className="rounded-lg bg-error-container p-3 text-on-error-container text-sm">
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
      </aside>
    </div>
  );
};

export default CrudDrawer;
