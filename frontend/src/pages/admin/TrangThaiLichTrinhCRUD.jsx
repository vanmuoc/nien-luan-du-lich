import { useState, useEffect } from "react";
import { TrangThaiLichTrinhService } from "../../services/san/trangThaiLichTrinhService";

// Import các component dùng chung
import CrudToolbar from "../../components/common/Crud/CrudToolbar";
import CrudDataTable from "../../components/common/Crud/CrudDataTable";
import CrudDrawer from "../../components/common/Crud/CrudDrawer";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import ImageUpload from "../../components/common/ImageUpload"; // <-- Import Component mới

// Cấu hình URL Backend (Sửa lại cổng nếu backend của bạn chạy cổng khác)
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8080";

const TrangThaiLichTrinhCRUD = () => {
  // --- STATE QUẢN LÝ DỮ LIỆU ---
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // --- STATE QUẢN LÝ DRAWER & FORM ---
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    TTLT_Ma: "",
    TTLT_Ten: "",
    TTLT_MoTa: "",
  });

  // --- STATE QUẢN LÝ FILE ẢNH (ICON) ---
  const [selectedFile, setSelectedFile] = useState(null);
  const [currentIcon, setCurrentIcon] = useState("");

  // --- STATE QUẢN LÝ THÔNG BÁO ---
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  // --- CẤU HÌNH CỘT CHO BẢNG ---
  const columns = [
    {
      key: "ttlt_ma",
      label: "Mã Trạng Thái",
      width: "w-32",
      render: (item) => (
        <span className="font-mono font-semibold text-primary">
          {item.ttlt_ma}
        </span>
      ),
    },
    {
      key: "ttlt_icon",
      label: "Icon",
      width: "w-20",
      align: "center",
      render: (item) =>
        item.ttlt_icon ? (
          <img
            src={`${BACKEND_URL}${item.ttlt_icon}`}
            alt="icon"
            className="w-8 h-8 object-contain mx-auto"
            onError={(e) => (e.target.style.display = "none")}
          />
        ) : (
          <span className="text-outline italic text-xs">Trống</span>
        ),
    },
    {
      key: "ttlt_ten",
      label: "Tên Trạng Thái",
      render: (item) => (
        <span className="font-semibold text-on-surface">{item.ttlt_ten}</span>
      ),
    },
    {
      key: "ttlt_mota",
      label: "Mô tả",
      render: (item) =>
        item.ttlt_mota || (
          <span className="italic text-outline">Không có mô tả</span>
        ),
    },
  ];

  // --- GỌI API LẤY DỮ LIỆU ---
  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await TrangThaiLichTrinhService.getAll();
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Lỗi khi tải dữ liệu");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(
      () => setToast({ show: false, message: "", type: "success" }),
      3000,
    );
  };

  // --- XỬ LÝ ĐÓNG/MỞ DRAWER ---
  const openAddDrawer = () => {
    setFormData({ TTLT_Ma: "", TTLT_Ten: "", TTLT_MoTa: "" });
    setSelectedFile(null);
    setCurrentIcon("");
    setIsEditing(false);
    setIsDrawerOpen(true);
  };

  const openEditDrawer = (item) => {
    setFormData({
      TTLT_Ma: item.ttlt_ma,
      TTLT_Ten: item.ttlt_ten,
      TTLT_MoTa: item.ttlt_mota || "",
    });
    setCurrentIcon(item.ttlt_icon || "");
    setSelectedFile(null);
    setIsEditing(true);
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => setIsDrawerOpen(false);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setError("");

    try {
      // Sử dụng FormData để gửi được file
      const dataToSend = new FormData();
      dataToSend.append("TTLT_Ten", formData.TTLT_Ten);
      dataToSend.append("TTLT_MoTa", formData.TTLT_MoTa);

      // Nếu có chọn ảnh mới thì append vào (selectedFile được truyền từ ImageUpload)
      if (selectedFile) {
        dataToSend.append("icon", selectedFile);
      }

      if (isEditing) {
        await TrangThaiLichTrinhService.update(formData.TTLT_Ma, dataToSend);
        showToast("Đã cập nhật trạng thái thành công!");
      } else {
        await TrangThaiLichTrinhService.create(dataToSend);
        showToast("Đã thêm trạng thái mới thành công!");
      }
      closeDrawer();
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Lỗi khi lưu dữ liệu");
      showToast(err.response?.data?.message || "Có lỗi xảy ra", "error");
    }
  };

  const handleDelete = async (id, ten) => {
    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa "${ten}" không?`,
    );
    if (confirmed) {
      try {
        await TrangThaiLichTrinhService.delete(id);
        showToast(`Đã xóa thành công "${ten}"`);
        fetchData();
      } catch (err) {
        alert(
          err.response?.data?.message ||
            "Không thể xóa (có thể do ràng buộc khóa ngoại).",
        );
      }
    }
  };

  return (
    <div className="w-full">
      {/* 1. TOOLBAR */}
      <CrudToolbar
        title="Quản lý Trạng Lịch Trình"
        subtitle="Giám sát và quản lý các trạng thái lịch trình trong hệ thống."
        totalItems={data.length}
        onAdd={openAddDrawer}
        addButtonText="+ Tạo trạng thái mới"
        searchPlaceholder="Tìm kiếm theo mã hoặc tên trạng thái..."
      />

      {/* 2. KPI CARD */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-outline text-label-md font-label-md mb-2">
            <span>Tổng số Trạng thái</span>
          </div>
          <div className="text-data-metric font-data-metric text-on-surface">
            {data.length}
          </div>
        </div>
      </div>

      {/* 3. BẢNG DỮ LIỆU */}
      <CrudDataTable
        columns={columns}
        data={data}
        loading={loading}
        emptyText="Chưa có dữ liệu trạng thái nào."
        onEdit={openEditDrawer}
        onDelete={handleDelete}
        keyField="ttlt_ma"
        nameField="ttlt_ten"
      />

      {/* 4. DRAWER FORM */}
      <CrudDrawer
        isOpen={isDrawerOpen}
        onClose={closeDrawer}
        title={isEditing ? "Chỉnh sửa Trạng thái" : "Thêm Trạng thái Mới"}
        description={
          isEditing
            ? `Đang chỉnh sửa mã: ${formData.TTLT_Ma}`
            : "Điền thông tin để tạo mới"
        }
        onSubmit={handleSubmit}
        isEditing={isEditing}
        error={error}
      >
        {/* Các trường nhập liệu */}
        {isEditing && (
          <div className="space-y-1.5">
            <label className="block text-label-md font-label-md text-on-surface">
              Mã Trạng Thái (TTLT_Ma)
            </label>
            <input
              className="w-full px-3.5 py-2 border border-outline-variant rounded-lg text-body-md font-mono bg-surface-container-low text-outline cursor-not-allowed"
              type="text"
              value={formData.TTLT_Ma}
              disabled
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-label-md font-label-md text-on-surface">
            Tên Trạng Thái (TTLT_Ten) <span className="text-error">*</span>
          </label>
          <input
            className="w-full px-3.5 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-md font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container transition-all"
            name="TTLT_Ten"
            required
            type="text"
            value={formData.TTLT_Ten}
            onChange={handleInputChange}
            placeholder="VD: Đang xử lý, Đã hoàn thành..."
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-label-md font-label-md text-on-surface">
            Mô tả chi tiết (TTLT_MoTa)
          </label>
          <textarea
            className="w-full px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-md font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
            name="TTLT_MoTa"
            value={formData.TTLT_MoTa}
            onChange={handleInputChange}
            placeholder="Nhập mô tả cho trạng thái này..."
            rows="4"
          ></textarea>
        </div>

        {/* [SỬ DỤNG COMPONENT MỚI] Phần Upload Icon */}
        <ImageUpload
          label="Icon Trạng Thái (Ảnh)"
          hint="Hỗ trợ JPG, PNG, WEBP. Kích thước đề xuất: 128x128px."
          currentImage={currentIcon}
          onFileSelect={(file) => setSelectedFile(file)}
        />
      </CrudDrawer>

      {/* 5. TOAST THÔNG BÁO */}
      <ToastNotification toast={toast} />
    </div>
  );
};

export default TrangThaiLichTrinhCRUD;
