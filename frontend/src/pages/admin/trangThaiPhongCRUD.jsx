import { useState, useEffect } from "react";
import { trangThaiPhongService } from "../../services/san/trangThaiPhongService";

// Import các component dùng chung
import CrudToolbar from "../../components/common/Crud/CrudToolbar";
import CrudDataTable from "../../components/common/Crud/CrudDataTable";
import CrudDrawer from "../../components/common/Crud/CrudDrawer";
import ToastNotification from "../../components/common/Crud/ToastNotification";

const TrangThaiDonCRUD = () => {
  // --- STATE QUẢN LÝ DỮ LIỆU ---
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // --- STATE QUẢN LÝ DRAWER & FORM ---
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    ttp_ma: "",
    ttp_ten: "",
    ttp_mota: "",
  });

  // --- STATE QUẢN LÝ THÔNG BÁO ---
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  // --- CẤU HÌNH CỘT CHO BẢNG (Rất dễ để tái sử dụng cho bảng khác) ---
  const columns = [
    {
      key: "ttp_ma",
      label: "Mã (ttp_ma)",
      width: "w-32",
      render: (item) => (
        <span className="font-mono font-semibold text-primary">
          {item.ttp_ma}
        </span>
      ),
    },
    {
      key: "ttp_ten",
      label: "Tên Trạng Thái (ttp_ten)",
      render: (item) => (
        <span className="font-semibold text-on-surface">{item.ttp_ten}</span>
      ),
    },
    {
      key: "ttp_mota",
      label: "Mô tả (ttp_mota)",
      render: (item) =>
        item.ttp_mota || (
          <span className="italic text-outline">Không có mô tả</span>
        ),
    },
  ];

  // --- GỌI API LẤY DỮ LIỆU ---
  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await trangThaiPhongService.getAll();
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
    setFormData({ ttp_ma: "", ttp_ten: "", ttp_mota: "" });
    setIsEditing(false);
    setIsDrawerOpen(true);
  };

  const openEditDrawer = (item) => {
    setFormData({
      ttp_ma: item.ttp_ma,
      ttp_ten: item.ttp_ten,
      ttp_mota: item.ttp_mota || "",
    });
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
      if (isEditing) {
        await trangThaiPhongService.update(formData.ttp_ma, formData);
        showToast("Đã cập nhật trạng thái phòng thành công!");
      } else {
        await trangThaiPhongService.create(formData);
        showToast("Đã thêm trạng thái phòng mới thành công!");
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
        await trangThaiPhongService.delete(id);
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
      {/* 1. TOOLBAR (Dùng chung) */}
      <CrudToolbar
        title="Quản lý Trạng phòng"
        subtitle="Giám sát và quản lý các trạng thái đơn dịch vụ trong hệ thống."
        totalItems={data.length}
        onAdd={openAddDrawer}
        addButtonText="+ Tạo trạng thái phòng mới"
        searchPlaceholder="Tìm kiếm theo mã hoặc tên trạng thái..."
      />

      {/* 2. KPI CARD (Có thể tách riêng nếu muốn) */}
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

      {/* 3. BẢNG DỮ LIỆU (Dùng chung) */}
      <CrudDataTable
        columns={columns}
        data={data}
        loading={loading}
        emptyText="Chưa có dữ liệu trạng thái nào."
        onEdit={openEditDrawer}
        onDelete={handleDelete}
        keyField="ttp_ma"
      />

      {/* 4. DRAWER (Dùng chung) */}
      <CrudDrawer
        isOpen={isDrawerOpen}
        onClose={closeDrawer}
        title={
          isEditing ? "Chỉnh sửa Trạng thái phòng" : "Thêm Trạng thái phòng Mới"
        }
        description={
          isEditing
            ? `Đang chỉnh sửa mã: ${formData.ttp_ma}`
            : "Điền thông tin để tạo mới"
        }
        onSubmit={handleSubmit}
        isEditing={isEditing}
        error={error}
      >
        {/* FORM FIELDS (Dùng riêng cho bảng này - truyền qua children) */}
        {isEditing && (
          <div className="space-y-1.5">
            <label className="block text-label-md font-label-md text-on-surface">
              Mã Trạng Thái Phòng(ttp_ma)
            </label>
            <input
              className="w-full px-3.5 py-2 border border-outline-variant rounded-lg text-body-md font-mono bg-surface-container-low text-outline cursor-not-allowed"
              type="text"
              value={formData.ttp_ma}
              disabled
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-label-md font-label-md text-on-surface">
            Tên Trạng Thái <span className="text-error">*</span>
          </label>
          <input
            className="w-full px-3.5 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-md font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container transition-all"
            name="ttp_ten"
            required
            type="text"
            value={formData.ttp_ten}
            onChange={handleInputChange}
            placeholder="VD: Đang xử lý, Đã hoàn thành..."
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-label-md font-label-md text-on-surface">
            Mô tả chi tiết
          </label>
          <textarea
            className="w-full px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-md font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
            name="ttp_mota"
            value={formData.ttp_mota}
            onChange={handleInputChange}
            placeholder="Nhập mô tả cho trạng thái này..."
            rows="4"
          ></textarea>
        </div>
      </CrudDrawer>

      {/* 5. TOAST (Dùng chung) */}
      <ToastNotification toast={toast} />
    </div>
  );
};

export default TrangThaiDonCRUD;
