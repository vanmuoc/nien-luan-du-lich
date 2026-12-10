const CrudDataTable = ({
  columns,
  data,
  loading,
  emptyText = "Chưa có dữ liệu.",
  onEdit,
  onDelete,
  keyField = "id",
  nameField = "name", // Thêm prop này để lấy tên khi xóa (VD: 'th_ten')
  onRowClick, // Hàm xử lý khi click vào dòng
  selectedRowId, // ID của dòng đang được chọn (để tô màu)
}) => {
  return (
    <section className="bg-surface-container-lowest border border-outline-variant/60 rounded-xl shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-container-low/70 border-b border-outline-variant/60 h-10 text-label-sm font-label-sm text-outline">
              {columns.map((col, index) => (
                <th
                  key={index}
                  className={`px-6 py-2 font-semibold ${col.align === "center" ? "text-center" : col.align === "right" ? "text-right" : ""} ${col.width || ""}`}
                >
                  {col.label}
                </th>
              ))}
              <th className="px-6 py-2 font-semibold text-center w-36">
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/30 text-body-md font-body-md">
            {loading ? (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  className="text-center py-8 text-outline"
                >
                  Đang tải dữ liệu...
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  className="text-center py-8 text-outline"
                >
                  {emptyText}
                </td>
              </tr>
            ) : (
              data.map((item) => {
                // Kiểm tra xem dòng hiện tại có đang được chọn không
                const isSelected = selectedRowId === item[keyField];

                return (
                  <tr
                    key={item[keyField]}
                    onClick={() => onRowClick && onRowClick(item)}
                    className={`transition-colors group ${
                      onRowClick ? "cursor-pointer" : "" // Đổi con trỏ chuột nếu có tính năng click
                    } ${
                      isSelected
                        ? "bg-primary-container/10" // Màu nền khi được chọn (VD: màu xanh nhạt)
                        : "hover:bg-surface-container-low/50"
                    }`}
                  >
                    {columns.map((col, index) => (
                      <td
                        key={index}
                        className={`px-6 py-4 ${col.align === "center" ? "text-center" : col.align === "right" ? "text-right" : ""}`}
                      >
                        {col.render ? col.render(item) : item[col.key]}
                      </td>
                    ))}
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation(); // Ngăn sự kiện click lan ra ngoài (không kích hoạt onRowClick)
                            onEdit(item);
                          }}
                          className="w-8 h-8 rounded-lg hover:bg-surface-container-low text-on-surface-variant hover:text-primary transition-colors flex items-center justify-center"
                          title="Chỉnh sửa"
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            edit
                          </span>
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation(); // Ngăn sự kiện click lan ra ngoài
                            // Ưu tiên lấy theo nameField, nếu không có thì lấy theo cột đầu tiên
                            const displayName =
                              item[nameField] || item[columns[0].key];
                            onDelete(item[keyField], displayName);
                          }}
                          className="w-8 h-8 rounded-lg hover:bg-error-container/40 text-error transition-colors flex items-center justify-center"
                          title="Xóa"
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            delete
                          </span>
                        </button>
                      </div>
                    </td>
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
