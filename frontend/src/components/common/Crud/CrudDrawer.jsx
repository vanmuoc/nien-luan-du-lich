const CrudDrawer = ({
  isOpen,
  onClose,
  title,
  description,
  onSubmit,
  isEditing,
  children,
  error,
}) => {
  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[2px] z-40 transition-opacity duration-300 ${
          isOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      ></div>

      {/* Panel */}
      <aside
        className={`fixed top-0 right-0 h-full w-full max-w-[500px] bg-surface-container-lowest border-l border-outline-variant shadow-2xl z-50 flex flex-col transition-transform duration-300 transform ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="p-6 border-b border-outline-variant/60 flex items-center justify-between bg-surface-container-lowest">
          <div>
            <h2 className="text-headline-md font-headline-md font-bold text-on-surface">
              {title}
            </h2>
            <p className="text-body-sm font-body-sm text-outline mt-0.5">
              {description}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-surface-container-low text-outline hover:text-on-surface flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form
          className="flex-1 overflow-y-auto p-6 space-y-5"
          onSubmit={onSubmit}
        >
          {error && (
            <div className="p-3 bg-error-container text-on-error-container text-sm rounded-lg">
              {error}
            </div>
          )}
          {/* Render các trường nhập liệu được truyền vào */}
          {children}
        </form>

        <div className="p-4 px-6 border-t border-outline-variant/60 bg-surface-container-lowest flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-outline-variant hover:bg-surface-container-low text-on-surface text-label-md font-label-md transition-colors"
            type="button"
          >
            Hủy bỏ
          </button>
          <button
            onClick={onSubmit}
            className="px-5 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-label-md font-label-md font-semibold transition-all shadow-sm"
            type="button"
          >
            {isEditing ? "Lưu thay đổi" : "Thêm mới"}
          </button>
        </div>
      </aside>
    </>
  );
};

export default CrudDrawer;
