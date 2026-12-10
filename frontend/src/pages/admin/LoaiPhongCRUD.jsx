// frontend/src/pages/admin/LoaiPhongCRUD.jsx
import { useState, useEffect } from "react";
import LoaiPhongService from "../../services/san/loaiPhongService";
import CrudToolbar from "../../components/common/Crud/CrudToolbar";
import CrudDataTable from "../../components/common/Crud/CrudDataTable";
import CrudDrawer from "../../components/common/Crud/CrudDrawer";
import ToastNotification from "../../components/common/Crud/ToastNotification";

const LoaiPhongCRUD = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // 1. Đồng bộ toàn bộ state về chữ thường (khớp với DB Postgres)
  const [formData, setFormData] = useState({
    lp_ten: "",
    lp_mota: "",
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
      const res = await LoaiPhongService.getAll();
      setData(res.data || []);
    } catch (error) {
      showToast("Lỗi tải dữ liệu Loại Phòng", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormData({ lp_ten: "", lp_mota: "" });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    // 2. Thêm || "" để chống lỗi khi Backend trả về null
    setFormData({
      lp_ten: item.lp_ten || "",
      lp_mota: item.lp_mota || "",
    });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Xóa loại phòng "${name}"?`)) {
      try {
        await LoaiPhongService.delete(id);
        showToast("Xóa thành công!");
        fetchData();
      } catch (error) {
        showToast("Lỗi khi xóa", "error");
      }
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    // 3. Kiểm tra đúng tên biến chữ thường
    if (!formData.lp_ten) return setFormError("Vui lòng nhập tên loại phòng.");

    try {
      if (editingItem) {
        await LoaiPhongService.update(editingItem.lp_ma, formData);
        showToast("Cập nhật thành công!");
      } else {
        await LoaiPhongService.create(formData);
        showToast("Thêm mới thành công!");
      }
      setIsDrawerOpen(false);
      fetchData();
    } catch (error) {
      setFormError(error.response?.data?.message || "Lỗi khi lưu");
    }
  };

  // Cột cho bảng Loại Phòng
  const tableColumns = [
    {
      key: "lp_ma",
      label: "Mã",
      render: (i) => (
        <span className="font-mono font-bold text-primary">{i.lp_ma}</span>
      ),
    },
    {
      key: "lp_ten",
      label: "Tên Loại Phòng",
      render: (i) => <span className="font-medium">{i.lp_ten}</span>,
    },
    {
      key: "lp_mota",
      label: "Mô tả",
      render: (i) => (
        <span className="text-sm text-outline">{i.lp_mota || "---"}</span>
      ),
    },
  ];

  return (
    <div className="p-6 h-full flex flex-col space-y-6">
      <CrudToolbar
        title="Quản lý Loại Phòng"
        subtitle="Danh sách các Loại Phòng có sẵn"
        totalItems={data.length}
        onAdd={handleOpenAdd}
        addButtonText="Thêm Loại Phòng"
        searchPlaceholder="Tìm kiếm Loại Phòng..."
      />

      <CrudDataTable
        columns={tableColumns}
        data={data}
        loading={loading}
        keyField="lp_ma"
        nameField="lp_ten"
        onEdit={handleOpenEdit}
        onDelete={handleDelete}
      />

      {/* DRAWER THÊM/SỬA */}
      <CrudDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={editingItem ? "Sửa Loại Phòng" : "Thêm Loại Phòng Mới"}
        description="Thông tin cơ bản về Loại Phòng"
        isEditing={!!editingItem}
        onSubmit={handleSave}
        error={formError}
      >
        <div className="space-y-4">
          <div>
            <label className="text-label-md block mb-1.5">
              Tên Loại Phòng <span className="text-error">*</span>
            </label>
            <input
              required
              value={formData.lp_ten || ""} // Thêm || "" để đảm bảo luôn là string
              onChange={(e) =>
                setFormData({ ...formData, lp_ten: e.target.value })
              }
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary"
              placeholder="VD: Phòng Deluxe Hướng Biển"
            />
          </div>
          <div>
            <label className="text-label-md block mb-1.5">Mô tả</label>
            <textarea
              value={formData.lp_mota || ""} // Thêm || "" để đảm bảo luôn là string
              onChange={(e) =>
                setFormData({ ...formData, lp_mota: e.target.value })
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

export default LoaiPhongCRUD;
