// src/components/hotel/dichvuks/DanhMucDichVuKSList.jsx
import ImageThumb from "../../common/ImageThumb";

/** Mã giả cho nhóm dịch vụ không còn danh mục (danh mục bị xóa ⇒ FK SET NULL). */
export const CHUA_PHAN_LOAI = "__chua_phan_loai__";

const itemIcon = (row) => (
  <ImageThumb
    src={row.dmdvks_icon}
    name={
      row.dmdvks_ma === CHUA_PHAN_LOAI ? "Chưa phân loại" : row.dmdvks_ten
    }
    className="h-full w-full"
    imgClassName="object-contain p-1"
    textClassName="text-sm"
  />
);

/**
 * Cột trái: danh sách danh mục dịch vụ (phân trang server) + nhóm "Chưa phân loại".
 * Chỉ nhận props — không gọi API (FE-AR-01..03).
 */
const DanhMucDichVuKSList = ({
  items,
  total,
  loading,
  error,
  selectedMa,
  chuaPhanLoaiCount = 0,
  onSelect,
  onAdd,
  onEdit,
  onDelete,
  onRetry,
  children,
}) => {
  const rows = [
    ...items,
    ...(chuaPhanLoaiCount > 0
      ? [
          {
            dmdvks_ma: CHUA_PHAN_LOAI,
            dmdvks_ten: "Chưa phân loại",
            so_dich_vu: chuaPhanLoaiCount,
          },
        ]
      : []),
  ];

  return (
    <section className="flex w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:w-[320px]">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 p-4 sm:p-5">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-slate-800">Danh mục dịch vụ</h2>
          <p className="mt-1 text-xs text-slate-500">{total} danh mục</p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-500 text-white shadow-sm transition hover:bg-blue-600"
          title="Thêm danh mục dịch vụ"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
        </button>
      </div>

      <div className="max-h-[42dvh] flex-1 space-y-1 overflow-y-auto p-3 md:max-h-none">
        {error && (
          <div className="px-2 py-3 text-sm text-red-600" role="alert">
            {error}
            {onRetry && (
              <button type="button" className="ml-2 underline" onClick={onRetry}>
                Thử lại
              </button>
            )}
          </div>
        )}

        {loading && items.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">Đang tải...</p>
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            Chưa có danh mục nào. Hãy tạo mới.
          </p>
        ) : (
          rows.map((row) => {
            const isPseudo = row.dmdvks_ma === CHUA_PHAN_LOAI;
            const isActive = selectedMa === row.dmdvks_ma;
            return (
              <div
                key={row.dmdvks_ma}
                onClick={() => onSelect(row)}
                className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-3 transition-all ${
                  isActive
                    ? "border-blue-500/30 bg-blue-50 shadow-sm"
                    : "border-transparent hover:bg-slate-50"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                      isActive
                        ? "bg-blue-500 text-white"
                        : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
                    }`}
                  >
                    {itemIcon(row)}
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`truncate font-semibold ${
                        isActive ? "text-blue-600" : "text-slate-700"
                      }`}
                    >
                      {row.dmdvks_ten}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {row.so_dich_vu || 0} dịch vụ
                    </p>
                  </div>
                </div>

                {!isPseudo && (
                  <div
                    className={`flex shrink-0 items-center gap-1 ${
                      isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onEdit(row);
                      }}
                      className="rounded-md p-1.5 text-slate-400 transition hover:bg-blue-500/10 hover:text-blue-600"
                      title="Sửa danh mục"
                    >
                      <span className="material-symbols-outlined text-[18px]">edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onDelete(row);
                      }}
                      className="rounded-md p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
                      title="Xóa danh mục"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {children && <div className="border-t border-slate-100 px-3 py-2">{children}</div>}
    </section>
  );
};

export default DanhMucDichVuKSList;
