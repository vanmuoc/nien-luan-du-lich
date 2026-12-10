// frontend/src/pages/hotel/DanhMucPhongCRUD.jsx
import { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../contexts/AuthContext";
import danhMucPhongService from "../../services/khachsan/danhMucPhongService";
import CrudToolbar from "../../components/common/Crud/CrudToolbar";
import CrudDataTable from "../../components/common/Crud/CrudDataTable";
import CrudDrawer from "../../components/common/Crud/CrudDrawer";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import ImageUpload from "../../components/common/ImageUpload";

// Helper: ghép domain cho ảnh nội bộ (path /uploads/...) — dùng cho cột bảng
const getIconUrl = (path) => {
  if (!path) return null;
  if (
    path.startsWith("http") ||
    path.startsWith("blob:") ||
    path.startsWith("data:")
  ) {
    return path;
  }
  return `http://localhost:8080${path.startsWith("/") ? "" : "/"}${path}`;
};

const DanhMucPhongCRUD = () => {
  const { user } = useContext(AuthContext);
  const ksMa = user?.KS_Ma || user?.ks_ma || null;

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // State form — dmp_icon lưu URL cũ (string) HOẶC blob URL (preview tạm)
  const [formData, setFormData] = useState({
    dmp_ten: "",
    dmp_mota: "",
    dmp_icon: "",
  });

  // File ảnh người dùng chọn MỚI (nếu có) — gửi qua FormData
  const [iconFile, setIconFile] = useState(null);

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
    if (!ksMa) {
      setLoading(false);
      showToast(
        "Không tìm thấy mã khách sạn. Vui lòng đăng nhập lại!",
        "error",
      );
      return;
    }
    try {
      setLoading(true);
      const res = await danhMucPhongService.getAllByKs(ksMa);
      setData(res.data || []);
    } catch (error) {
      showToast(
        error.response?.data?.message || "Lỗi tải dữ liệu danh mục phòng",
        "error",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ksMa]);

  // Dọn blob URL cũ để tránh leak bộ nhớ
  const cleanupBlob = () => {
    if (formData.dmp_icon?.startsWith("blob:")) {
      URL.revokeObjectURL(formData.dmp_icon);
    }
  };

  const handleCloseDrawer = () => {
    cleanupBlob();
    setIsDrawerOpen(false);
    setIconFile(null);
  };

  const handleOpenAdd = () => {
    cleanupBlob();
    setEditingItem(null);
    setIconFile(null);
    setFormData({ dmp_ten: "", dmp_mota: "", dmp_icon: "" });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (item) => {
    cleanupBlob();
    setEditingItem(item);
    setIconFile(null);
    setFormData({
      dmp_ten: item.dmp_ten || "",
      dmp_mota: item.dmp_mota || "",
      dmp_icon: item.dmp_icon || "", // URL cũ (path nội bộ)
    });
    setFormError("");
    setIsDrawerOpen(true);
  };

  // Khi user chọn ảnh mới → lưu File, đồng thời set blob URL để preview
  const handleSelectIcon = (file) => {
    if (!file) return;
    cleanupBlob();
    setIconFile(file);
    setFormData((prev) => ({
      ...prev,
      dmp_icon: URL.createObjectURL(file),
    }));
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Xóa danh mục phòng "${name}"?`)) {
      try {
        await danhMucPhongService.delete(id);
        showToast("Xóa thành công!");
        fetchData();
      } catch (error) {
        showToast(error.response?.data?.message || "Lỗi khi xóa", "error");
      }
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!formData.dmp_ten || !formData.dmp_ten.trim()) {
      return setFormError("Vui lòng nhập tên danh mục phòng.");
    }
    if (!ksMa) {
      return setFormError(
        "Không tìm thấy mã khách sạn. Vui lòng đăng nhập lại.",
      );
    }

    try {
      const fd = new FormData();
      fd.append("dmp_ten", formData.dmp_ten.trim());
      fd.append("dmp_mota", formData.dmp_mota || "");

      // Ưu tiên: file mới > URL cũ (chỉ khi edit) > không gửi (tạo mới không icon)
      if (iconFile) {
        fd.append("iconFile", iconFile);
      } else if (editingItem?.dmp_icon) {
        fd.append("dmp_icon", editingItem.dmp_icon); // giữ URL cũ từ DB
      }

      if (editingItem) {
        await danhMucPhongService.update(editingItem.dmp_ma, fd);
        showToast("Cập nhật thành công!");
      } else {
        fd.append("ks_ma", ksMa);
        await danhMucPhongService.create(fd);
        showToast("Thêm mới thành công!");
      }

      cleanupBlob();
      setIconFile(null);
      setIsDrawerOpen(false);
      fetchData();
    } catch (error) {
      setFormError(
        error.response?.data?.message || "Lỗi khi lưu danh mục phòng",
      );
    }
  };

  // Cột cho bảng
  const tableColumns = [
    {
      key: "dmp_ma",
      label: "Mã",
      render: (i) => (
        <span className="font-mono font-bold text-primary">{i.dmp_ma}</span>
      ),
    },
    {
      key: "dmp_icon",
      label: "Icon",
      align: "center",
      render: (i) => (
        <div className="w-10 h-10 mx-auto rounded-lg bg-surface-container-low border border-outline-variant/50 flex items-center justify-center overflow-hidden">
          {i.dmp_icon ? (
            <img
              src={getIconUrl(i.dmp_icon)}
              alt={i.dmp_ten}
              className="w-full h-full object-contain p-1"
            />
          ) : (
            <span className="material-symbols-outlined text-outline text-[22px]">
              bed
            </span>
          )}
        </div>
      ),
    },
    {
      key: "dmp_ten",
      label: "Tên Danh Mục",
      render: (i) => <span className="font-medium">{i.dmp_ten}</span>,
    },
    {
      key: "dmp_danhgia",
      label: "Đánh giá",
      align: "center",
      render: (i) =>
        i.dmp_danhgia != null ? (
          <span className="font-semibold text-amber-500 whitespace-nowrap">
            ⭐ {i.dmp_danhgia}/5
          </span>
        ) : (
          <span className="text-outline italic text-xs">Chưa có</span>
        ),
    },
    {
      key: "dmp_mota",
      label: "Mô tả",
      render: (i) => (
        <span className="text-sm text-outline line-clamp-2">
          {i.dmp_mota || "---"}
        </span>
      ),
    },
  ];

  return (
    <div className="p-6 h-full flex flex-col space-y-6">
      <CrudToolbar
        title="Quản lý Danh Mục Phòng"
        subtitle="Danh sách các danh mục phòng của khách sạn bạn"
        totalItems={data.length}
        onAdd={handleOpenAdd}
        addButtonText="Thêm Danh Mục"
        searchPlaceholder="Tìm kiếm danh mục phòng..."
      />

      <CrudDataTable
        columns={tableColumns}
        data={data}
        loading={loading}
        keyField="dmp_ma"
        nameField="dmp_ten"
        onEdit={handleOpenEdit}
        onDelete={handleDelete}
        emptyText="Chưa có danh mục phòng nào. Nhấn 'Thêm Danh Mục' để bắt đầu."
      />

      {/* DRAWER THÊM/SỬA */}
      <CrudDrawer
        isOpen={isDrawerOpen}
        onClose={handleCloseDrawer}
        title={editingItem ? "Sửa Danh Mục Phòng" : "Thêm Danh Mục Phòng Mới"}
        description="Thông tin cơ bản về danh mục phòng"
        isEditing={!!editingItem}
        onSubmit={handleSave}
        error={formError}
      >
        <div className="space-y-4">
          {/* Tên danh mục */}
          <div>
            <label className="text-label-md block mb-1.5">
              Tên Danh Mục <span className="text-error">*</span>
            </label>
            <input
              required
              value={formData.dmp_ten || ""}
              onChange={(e) =>
                setFormData({ ...formData, dmp_ten: e.target.value })
              }
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary"
              placeholder="VD: Phòng Standard, Phòng Deluxe, Suite..."
            />
          </div>

          {/* Upload ảnh icon */}
          <ImageUpload
            currentImage={formData.dmp_icon || null}
            onFileSelect={handleSelectIcon}
            label="Icon danh mục"
            hint="PNG, JPG, SVG hoặc WEBP (Tối đa 2MB)"
          />

          {/* Mô tả */}
          <div>
            <label className="text-label-md block mb-1.5">Mô tả</label>
            <textarea
              value={formData.dmp_mota || ""}
              onChange={(e) =>
                setFormData({ ...formData, dmp_mota: e.target.value })
              }
              rows="4"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-3 focus:ring-2 focus:ring-primary"
              placeholder="Mô tả chi tiết về danh mục phòng..."
            />
          </div>

          {/* Ghi chú đánh giá (chỉ hiện khi edit) */}
          {editingItem && (
            <div className="p-3 bg-surface-container-low border border-outline-variant/50 rounded-lg">
              <p className="text-xs text-outline flex items-start gap-1.5">
                <span className="material-symbols-outlined text-[16px] mt-0.5">
                  info
                </span>
                Đánh giá sao của danh mục này được tính tự động từ các phòng
                thực tế, không thể chỉnh sửa thủ công.
              </p>
            </div>
          )}
        </div>
      </CrudDrawer>

      <ToastNotification toast={toast} />
    </div>
  );
};

export default DanhMucPhongCRUD;
