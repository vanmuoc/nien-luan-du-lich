const CrudToolbar = ({
  title,
  subtitle,
  totalItems,
  onAdd,
  addButtonText = "Thêm mới",
  searchPlaceholder = "Tìm kiếm...",
  searchValue = "",
  onSearchChange,
}) => {
  return (
    <section className="bg-surface-container-lowest border border-outline-variant/60 rounded-xl p-4 shadow-sm mb-6 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-headline-lg font-headline-lg text-on-surface">
              {title}
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-label-sm font-label-sm font-semibold bg-surface-container-high text-primary">
              {totalItems} mục
            </span>
          </div>
          <p className="text-body-md font-body-md text-on-surface-variant">
            {subtitle}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={onAdd}
            className="inline-flex min-h-11 items-center gap-2 px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-label-md font-label-md font-semibold transition-all shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>{addButtonText}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3 border-t border-outline-variant/40">
        <div className="md:col-span-6 relative">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
            search
          </span>
          <input
            className="w-full min-h-11 pl-9 pr-4 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-sm font-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container transition-all"
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            type="search"
            value={searchValue}
            onChange={(event) => onSearchChange?.(event.target.value)}
          />
        </div>
      </div>
    </section>
  );
};

export default CrudToolbar;
