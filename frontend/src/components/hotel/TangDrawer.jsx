import CrudDrawer from "../common/Crud/CrudDrawer";

const TangDrawer = ({
  isOpen,
  onClose,
  onSubmit,
  isEditing,
  formData,
  setFormData,
  formError,
}) => {
  return (
    <CrudDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? "Sửa Tầng" : "Thêm Tầng Mới"}
      description="Thông tin Tầng thuộc Khu đang chọn"
      isEditing={isEditing}
      onSubmit={onSubmit}
      error={formError}
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <label className="mb-1 block text-sm font-semibold text-slate-800">
            Số Tầng <span className="text-red-500">*</span>
          </label>
          <p className="mb-3 text-xs text-slate-500">
            Nhập số thứ tự của tầng trong khu (từ 0 trở lên).
          </p>
          <div className="relative">
            <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-slate-400">
              layers
            </span>
            <input
              required
              type="number"
              min="0"
              value={formData.tang_ten || ""}
              onChange={(e) =>
                setFormData({ ...formData, tang_ten: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm transition focus:border-primary focus:bg-white focus:outline-none focus:ring-4 focus:ring-primary/10"
              placeholder="VD: 1, 2, 3..."
            />
          </div>
        </div>
      </div>
    </CrudDrawer>
  );
};

export default TangDrawer;
