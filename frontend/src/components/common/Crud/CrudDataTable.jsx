const CrudDataTable = ({
  columns,
  data,
  loading,
  error = "",
  onRetry,
  emptyText = "Chưa có dữ liệu.",
  onEdit,
  onDelete,
  keyField = "id",
  nameField = "name", // Tên hiển thị khi xác nhận xoá (VD: 'th_ten')
  onRowClick,
  selectedRowId,
}) => {
  const hasData = data.length > 0;
  // Chỉ vẽ cột thao tác khi trang thực sự dùng onEdit/onDelete (tránh cột rỗng trùng header).
  const showActions = Boolean(onEdit || onDelete);
  const colSpan = columns.length + (showActions ? 1 : 0);

  return (
    <section className="relative bg-surface-container-lowest border border-outline-variant/60 rounded-xl shadow-sm overflow-hidden">
      {/* Lỗi tải dữ liệu: vẫn giữ dữ liệu cũ, cho phép thử lại (FE-PG-03) */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-error/30 bg-error-container px-4 py-2 text-body-sm font-body-sm text-on-error-container">
          <span>{error}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-11 rounded-lg border border-on-error-container/40 px-3 font-semibold sm:min-h-9"
            >
              Thử lại
            </button>
          )}
        </div>
      )}

      {/* Đổi trang: giữ dữ liệu cũ + overlay loading, không xoá trắng bảng (FE-PAG-09) */}
      {loading && hasData && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-surface-container-lowest/60">
          <span className="material-symbols-outlined animate-spin text-[28px] text-primary">
            progress_activity
          </span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-container-low/70 border-b border-outline-variant/60 h-10 text-label-sm font-label-sm text-outline">
              {columns.map((col, index) => (
                <th
                  key={col.key || index}
                  className={`px-4 py-2 font-semibold sm:px-6 ${
                    index === 0 ? "sticky left-0 z-10 bg-surface-container-low" : ""
                  } ${col.align === "center" ? "text-center" : col.align === "right" ? "text-right" : ""} ${col.width || ""}`}
                >
                  {col.label}
                </th>
              ))}
              {showActions && (
                <th className="px-4 py-2 font-semibold text-center w-36 sm:px-6">Thao tác</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/30 text-body-md font-body-md">
            {loading && !hasData ? (
              <tr>
                <td colSpan={colSpan} className="text-center py-8 text-outline">
                  Đang tải dữ liệu...
                </td>
              </tr>
            ) : !hasData ? (
              <tr>
                <td colSpan={colSpan} className="text-center py-8 text-outline">
                  {emptyText}
                </td>
              </tr>
            ) : (
              data.map((item) => {
                const isSelected = selectedRowId === item[keyField];

                return (
                  <tr
                    key={item[keyField]}
                    onClick={() => onRowClick && onRowClick(item)}
                    className={`transition-colors ${
                      onRowClick ? "cursor-pointer" : ""
                    } ${
                      isSelected
                        ? "bg-primary-container/10"
                        : "bg-surface-container-lowest hover:bg-surface-container-low/60"
                    }`}
                  >
                    {columns.map((col, index) => (
                      <td
                        key={col.key || index}
                        className={`px-4 py-4 sm:px-6 ${
                          index === 0 ? "sticky left-0 z-10 bg-inherit" : ""
                        } ${col.align === "center" ? "text-center" : col.align === "right" ? "text-right" : ""}`}
                      >
                        {col.render ? col.render(item) : item[col.key]}
                      </td>
                    ))}
                    {showActions && (
                      <td className="px-4 py-4 text-center sm:px-6">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={(event) => {
                              event.stopPropagation();
                              onEdit(item);
                            }}
                            className="flex h-11 w-11 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-primary sm:h-9 sm:w-9"
                            title="Chỉnh sửa"
                            aria-label="Chỉnh sửa"
                          >
                            <span className="material-symbols-outlined text-[18px]">edit</span>
                          </button>
                          <button
                            onClick={(event) => {
                              event.stopPropagation();
                              const displayName = item[nameField] || item[columns[0].key];
                              onDelete(item[keyField], displayName);
                            }}
                            className="flex h-11 w-11 items-center justify-center rounded-lg text-error transition-colors hover:bg-error-container/40 sm:h-9 sm:w-9"
                            title="Xóa"
                            aria-label="Xóa"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default CrudDataTable;
