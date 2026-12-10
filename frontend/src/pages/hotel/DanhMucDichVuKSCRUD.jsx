// frontend/src/pages/hotel/DanhMucDichVuKSCRUD.jsx
import { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../contexts/AuthContext";
import danhMucDichVuKSService from "../../services/khachsan/danhMucDichVuKSService";
import CrudToolbar from "../../components/common/Crud/CrudToolbar";
import CrudDataTable from "../../components/common/Crud/CrudDataTable";
import CrudDrawer from "../../components/common/Crud/CrudDrawer";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import ImageUpload from "../../components/common/ImageUpload";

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

const DanhMucDichVuKSCRUD = () => {
  const { user } = useContext(AuthContext);
  const ksMa = user?.KS_Ma || user?.ks_ma || null;

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const [formData, setFormData] = useState({
    dmdvks_ten: "",
    dmdvks_mota: "",
    dmdvks_icon: "",
  });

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

  const fetchData = async () => {
    if (!ksMa) {
      setLoading(false);
      showToast("Không tìm thấy mã khách sạn.", "error");
      return;
    }
    try {
      setLoading(true);
      const res = await danhMucDichVuKSService.getAllByKs(ksMa);
      setData(res.data || []);
    } catch (error) {
      showToast(
        error.response?.data?.message || "Lỗi tải dữ liệu danh mục dịch vụ",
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

  const cleanupBlob = () => {
    if (formData.dmdvks_icon?.startsWith("blob:")) {
      URL.revokeObjectURL(formData.dmdvks_icon);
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
    setFormData({ dmdvks_ten: "", dmdvks_mota: "", dmdvks_icon: "" });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (item) => {
    cleanupBlob();
    setEditingItem(item);
    setIconFile(null);
    setFormData({
      dmdvks_ten: item.dmdvks_ten || "",
      dmdvks_mota: item.dmdvks_mota || "",
      dmdvks_icon: item.dmdvks_icon || "",
    });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleSelectIcon = (file) => {
    if (!file) return;
    cleanupBlob();
    setIconFile(file);
    setFormData((prev) => ({
      ...prev,
      dmdvks_icon: URL.createObjectURL(file),
    }));
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Xóa danh mục dịch vụ "${name}"?`)) {
      try {
        await danhMucDichVuKSService.delete(id);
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

    if (!formData.dmdvks_ten || !formData.dmdvks_ten.trim()) {
      return setFormError("Vui lòng nhập tên danh mục dịch vụ.");
    }
    if (!ksMa) {
      return setFormError("Không tìm thấy mã khách sạn.");
    }

    try {
      const fd = new FormData();
      fd.append("dmdvks_ten", formData.dmdvks_ten.trim());
      fd.append("dmdvks_mota", formData.dmdvks_mota || "");

      if (iconFile) {
        fd.append("iconFile", iconFile);
      } else if (editingItem?.dmdvks_icon) {
        fd.append("dmdvks_icon", editingItem.dmdvks_icon);
      }

      if (editingItem) {
        await danhMucDichVuKSService.update(editingItem.dmdvks_ma, fd);
        showToast("Cập nhật thành công!");
      } else {
        fd.append("ks_ma", ksMa);
        await danhMucDichVuKSService.create(fd);
        showToast("Thêm mới thành công!");
      }

      cleanupBlob();
      setIconFile(null);
      setIsDrawerOpen(false);
      fetchData();
    } catch (error) {
      setFormError(error.response?.data?.message || "Lỗi khi lưu");
    }
  };

  const tableColumns = [
    {
      key: "dmdvks_ma",
      label: "Mã",
      render: (i) => (
        <span className="font-mono font-bold text-primary">{i.dmdvks_ma}</span>
      ),
    },
    {
      key: "dmdvks_icon",
      label: "Icon",
      align: "center",
      render: (i) => (
        <div className="w-10 h-10 mx-auto rounded-lg bg-surface-container-low border border-outline-variant/50 flex items-center justify-center overflow-hidden">
          {i.dmdvks_icon ? (
            <img
              src={getIconUrl(i.dmdvks_icon)}
              alt={i.dmdvks_ten}
              className="w-full h-full object-contain p-1"
            />
          ) : (
            <span className="material-symbols-outlined text-outline text-[22px]">
              room_service
            </span>
          )}
        </div>
      ),
    },
    {
      key: "dmdvks_ten",
      label: "Tên Danh Mục Dịch Vụ",
      render: (i) => <span className="font-medium">{i.dmdvks_ten}</span>,
    },
    {
      key: "dmdvks_danhgia",
      label: "Đánh giá",
      align: "center",
      render: (i) =>
        i.dmdvks_danhgia != null ? (
          <span className="font-semibold text-amber-500 whitespace-nowrap">
            ⭐ {i.dmdvks_danhgia}/5
          </span>
        ) : (
          <span className="text-outline italic text-xs">Chưa có</span>
        ),
    },
    {
      key: "dmdvks_mota",
      label: "Mô tả",
      render: (i) => (
        <span className="text-sm text-outline line-clamp-2">
          {i.dmdvks_mota || "---"}
        </span>
      ),
    },
  ];

  return (
    <div className="p-6 h-full flex flex-col space-y-6">
      <CrudToolbar
        title="Quản lý Danh Mục Dịch Vụ"
        subtitle="Danh sách các danh mục dịch vụ của khách sạn bạn"
        totalItems={data.length}
        onAdd={handleOpenAdd}
        addButtonText="Thêm Danh Mục"
        searchPlaceholder="Tìm kiếm danh mục dịch vụ..."
      />

      <CrudDataTable
        columns={tableColumns}
        data={data}
        loading={loading}
        keyField="dmdvks_ma"
        nameField="dmdvks_ten"
        onEdit={handleOpenEdit}
        onDelete={handleDelete}
        emptyText="Chưa có danh mục dịch vụ nào. Nhấn 'Thêm Danh Mục' để bắt đầu."
      />

      <CrudDrawer
        isOpen={isDrawerOpen}
        onClose={handleCloseDrawer}
        title={editingItem ? "Sửa Danh Mục Dịch Vụ" : "Thêm Danh Mục Dịch Vụ"}
        description="Thông tin cơ bản về danh mục dịch vụ"
        isEditing={!!editingItem}
        onSubmit={handleSave}
        error={formError}
      >
        <div className="space-y-4">
          <div>
            <label className="text-label-md block mb-1.5">
              Tên Danh Mục <span className="text-error">*</span>
            </label>
            <input
              required
              value={formData.dmdvks_ten || ""}
              onChange={(e) =>
                setFormData({ ...formData, dmdvks_ten: e.target.value })
              }
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary"
              placeholder="VD: Dịch vụ ăn uống, Giặt ủi, Spa..."
            />
          </div>

          <ImageUpload
            currentImage={formData.dmdvks_icon || null}
            onFileSelect={handleSelectIcon}
            label="Icon danh mục"
            hint="PNG, JPG, SVG hoặc WEBP (Tối đa 2MB)"
          />

          <div>
            <label className="text-label-md block mb-1.5">Mô tả</label>
            <textarea
              value={formData.dmdvks_mota || ""}
              onChange={(e) =>
                setFormData({ ...formData, dmdvks_mota: e.target.value })
              }
              rows="4"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-3 focus:ring-2 focus:ring-primary"
              placeholder="Mô tả chi tiết..."
            />
          </div>

          {editingItem && (
            <div className="p-3 bg-surface-container-low border border-outline-variant/50 rounded-lg">
              <p className="text-xs text-outline flex items-start gap-1.5">
                <span className="material-symbols-outlined text-[16px] mt-0.5">
                  info
                </span>
                Đánh giá sao của danh mục này được tính tự động từ hệ thống.
              </p>
            </div>
          )}
        </div>
      </CrudDrawer>

      <ToastNotification toast={toast} />
    </div>
  );
};

export default DanhMucDichVuKSCRUD;
