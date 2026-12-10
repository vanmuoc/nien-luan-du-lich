// frontend/src/pages/admin/TienNghiCRUD.jsx
import { useState, useEffect } from "react";
import tienNghiService from "../../services/san/tienNghiService";
import CrudToolbar from "../../components/common/Crud/CrudToolbar";
import CrudDataTable from "../../components/common/Crud/CrudDataTable";
import CrudDrawer from "../../components/common/Crud/CrudDrawer";
import ToastNotification from "../../components/common/Crud/ToastNotification";

const TienNghiCRUD = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    TN_Ten: "",
    TN_MoTa: "",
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
      const res = await tienNghiService.getAll();
      setData(res.data || []);
    } catch (error) {
      showToast("Lỗi tải dữ liệu Tiện nghi", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormData({ TN_Ten: "", TN_MoTa: "" });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormData({
      TN_Ten: item.tn_ten,
      TN_MoTa: item.tn_mota || "",
    });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Xóa tiện nghi "${name}"?`)) {
      try {
        await tienNghiService.delete(id);
        showToast("Xóa thành công!");
        fetchData();
      } catch (error) {
        showToast("Lỗi khi xóa", "error");
      }
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.TN_Ten) return setFormError("Vui lòng nhập tên tiện nghi.");
    try {
      if (editingItem) {
        await tienNghiService.update(editingItem.tn_ma, formData);
        showToast("Cập nhật thành công!");
      } else {
        await tienNghiService.create(formData);
        showToast("Thêm mới thành công!");
      }
      setIsDrawerOpen(false);
      fetchData();
    } catch (error) {
      setFormError(error.response?.data?.message || "Lỗi khi lưu");
    }
  };

  // Cột cho bảng Tiện Nghi
  const tableColumns = [
    {
      key: "tn_ma",
      label: "Mã",
      render: (i) => (
        <span className="font-mono font-bold text-primary">{i.tn_ma}</span>
      ),
    },
    {
      key: "tn_ten",
      label: "Tên Tiện Nghi",
      render: (i) => <span className="font-medium">{i.tn_ten}</span>,
    },
    {
      key: "tn_mota",
      label: "Mô tả",
      render: (i) => (
        <span className="text-sm text-outline">{i.tn_mota || "---"}</span>
      ),
    },
  ];

  return (
    <div className="p-6 h-full flex flex-col space-y-6">
      <CrudToolbar
        title="Quản lý Tiện Nghi"
        subtitle="Danh sách các tiện nghi có sẵn"
        totalItems={data.length}
        onAdd={handleOpenAdd}
        addButtonText="Thêm Tiện Nghi"
        searchPlaceholder="Tìm kiếm tiện nghi..."
      />

      <CrudDataTable
        columns={tableColumns}
        data={data}
        loading={loading}
        keyField="tn_ma"
        nameField="tn_ten"
        onEdit={handleOpenEdit}
        onDelete={handleDelete}
      />

      {/* DRAWER THÊM/SỬA */}
      <CrudDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={editingItem ? "Sửa Tiện Nghi" : "Thêm Tiện Nghi Mới"}
        description="Thông tin cơ bản về tiện nghi"
        isEditing={!!editingItem}
        onSubmit={handleSave}
        error={formError}
      >
        <div className="space-y-4">
          <div>
            <label className="text-label-md block mb-1.5">
              Tên Tiện Nghi <span className="text-error">*</span>
            </label>
            <input
              required
              value={formData.TN_Ten}
              onChange={(e) =>
                setFormData({ ...formData, TN_Ten: e.target.value })
              }
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary"
              placeholder="VD: Hồ bơi vô cực"
            />
          </div>
          <div>
            <label className="text-label-md block mb-1.5">Mô tả</label>
            <textarea
              value={formData.TN_MoTa}
              onChange={(e) =>
                setFormData({ ...formData, TN_MoTa: e.target.value })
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

export default TienNghiCRUD;
