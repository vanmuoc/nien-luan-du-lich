import { useState, useEffect } from "react";
import loaiDichVuKSService from "../../services/san/loaiDichVuKSService";
import CrudToolbar from "../../components/common/Crud/CrudToolbar";
import CrudDataTable from "../../components/common/Crud/CrudDataTable";
import CrudDrawer from "../../components/common/Crud/CrudDrawer";
import ToastNotification from "../../components/common/Crud/ToastNotification";

const LoaiDichVuKSCRUD = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // Đồng bộ chữ thường với Postgres
  const [formData, setFormData] = useState({
    ldvks_ma: "",
    ldvks_ten: "",
    ldvks_mota: "",
  });

  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };

  // ================= CRUD =================
  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await loaiDichVuKSService.getAll();
      setData(res.data || []);
    } catch (error) {
      showToast("Lỗi tải dữ liệu Loại Dịch Vụ", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormData({ ldvks_ma: "", ldvks_ten: "", ldvks_mota: "" });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormData({
      ldvks_ma: item.ldvks_ma || "",
      ldvks_ten: item.ldvks_ten || "",
      ldvks_mota: item.ldvks_mota || "",
    });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Xóa loại dịch vụ "${name}"?`)) {
      try {
        await loaiDichVuKSService.delete(id);
        showToast("Xóa thành công!");
        fetchData();
      } catch (error) {
        showToast("Lỗi khi xóa", "error");
      }
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.ldvks_ten)
      return setFormError("Vui lòng nhập tên loại dịch vụ.");

    try {
      if (editingItem) {
        await loaiDichVuKSService.update(editingItem.ldvks_ma, formData);
        showToast("Cập nhật thành công!");
      } else {
        await loaiDichVuKSService.create(formData);
        showToast("Thêm mới thành công!");
      }
      setIsDrawerOpen(false);
      fetchData();
    } catch (error) {
      setFormError(error.response?.data?.message || "Lỗi khi lưu");
    }
  };

  // Cột cho bảng
  const tableColumns = [
    {
      key: "ldvks_ma",
      label: "Mã (LDVKS_Ma)",
      render: (i) => (
        <span className="font-mono font-bold text-primary">{i.ldvks_ma}</span>
      ),
    },
    {
      key: "ldvks_ten",
      label: "Tên Loại Dịch Vụ",
      render: (i) => <span className="font-medium">{i.ldvks_ten}</span>,
    },
    {
      key: "ldvks_mota",
      label: "Mô tả",
      render: (i) => (
        <span className="text-sm text-outline">{i.ldvks_mota || "---"}</span>
      ),
    },
  ];

  return (
    <div className="p-6 h-full flex flex-col space-y-6">
      <CrudToolbar
        title="Quản lý Loại Dịch Vụ Khách Sạn"
        subtitle="Danh sách các loại dịch vụ có sẵn"
        totalItems={data.length}
        onAdd={handleOpenAdd}
        addButtonText="Thêm Loại Dịch Vụ"
        searchPlaceholder="Tìm kiếm loại dịch vụ..."
      />

      <CrudDataTable
        columns={tableColumns}
        data={data}
        loading={loading}
        keyField="ldvks_ma"
        nameField="ldvks_ten"
        onEdit={handleOpenEdit}
        onDelete={handleDelete}
      />

      {/* DRAWER THÊM/SỬA */}
      <CrudDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={editingItem ? "Sửa Loại Dịch Vụ" : "Thêm Loại Dịch Vụ Mới"}
        description="Thông tin cơ bản về loại dịch vụ"
        isEditing={!!editingItem}
        onSubmit={handleSave}
        error={formError}
      >
        <div className="space-y-4">
          {editingItem && (
            <div>
              <label className="text-label-md block mb-1.5 text-outline">
                Mã Loại Dịch Vụ
              </label>
              <input
                disabled
                value={formData.ldvks_ma || ""}
                className="w-full bg-surface-container-high border border-outline-variant rounded-lg px-3 py-2 text-outline cursor-not-allowed"
              />
            </div>
          )}
          <div>
            <label className="text-label-md block mb-1.5">
              Tên Loại Dịch Vụ <span className="text-error">*</span>
            </label>
            <input
              required
              value={formData.ldvks_ten || ""}
              onChange={(e) =>
                setFormData({ ...formData, ldvks_ten: e.target.value })
              }
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary"
              placeholder="VD: Dịch vụ Spa, Giặt ủi..."
            />
          </div>
          <div>
            <label className="text-label-md block mb-1.5">Mô tả</label>
            <textarea
              value={formData.ldvks_mota || ""}
              onChange={(e) =>
                setFormData({ ...formData, ldvks_mota: e.target.value })
              }
              rows="3"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-3 focus:ring-2 focus:ring-primary"
              placeholder="Mô tả chi tiết..."
            />
          </div>
        </div>
      </CrudDrawer>

      <ToastNotification toast={toast} />
    </div>
  );
};

export default LoaiDichVuKSCRUD;
