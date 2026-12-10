// frontend/src/pages/hotel/MaGiamGiaKhachSanCRUD.jsx
import { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../contexts/AuthContext";
import maGiamGiaKhachSanService from "../../services/khachsan/maGiamGiaKhachSanService";
import CrudDrawer from "../../components/common/Crud/CrudDrawer";
import CrudDataTable from "../../components/common/Crud/CrudDataTable";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import VoucherCard from "../../components/common/Voucher/VoucherCard";
import VoucherDetailDrawer from "../../components/common/Voucher/VoucherDetailDrawer";
import VoucherToolbar from "../../components/common/Voucher/VoucherToolbar";
import VoucherForm from "../../components/common/Voucher/VoucherForm";

const MaGiamGiaKhachSanCRUD = () => {
  const { user } = useContext(AuthContext);
  const ksMa = user?.KS_Ma || user?.ks_ma || "";

  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("grid");
  const [filterStatus, setFilterStatus] = useState("all");

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState(null);
  const [selectedVoucher, setSelectedVoucher] = useState(null);
  const [imageFile, setImageFile] = useState(null);

  const initialFormState = {
    MGG_KS_Ma: "",
    MGG_KS_Ten: "",
    MGG_KS_Mota: "",
    MGG_KS_HinhAnh: "",
    MGG_KS_TrangThai: true,
    MGG_KS_ThoiGianBatDau: "",
    MGG_KS_ThoiGianKetThuc: "",
    MGG_KS_GiaTriDonToiThieu: 0,
    MGG_KS_SoLuongConLai: 0,
    MGG_KS_PhanTramGiam: 0,
    MGG_KS_SoLuongBanDau: 100,
    MGG_KS_SoTienToiDaMoiLan: 0,
    KS_Ma: "",
  };

  const [formData, setFormData] = useState(initialFormState);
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

  const generateUniqueVoucherCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let newCode = "";
    let isUnique = false;
    while (!isUnique) {
      newCode = "VCHKS";
      for (let i = 0; i < 5; i++) {
        newCode += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      if (!vouchers.some((v) => v.MGG_KS_Ma === newCode)) isUnique = true;
    }
    return newCode;
  };

  const fetchData = async () => {
    if (!ksMa) return;
    try {
      setLoading(true);
      const res = await maGiamGiaKhachSanService.getAllByKs(ksMa);
      setVouchers(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      showToast("Không thể tải dữ liệu từ máy chủ", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [ksMa]);

  const handleOpenAdd = () => {
    setEditingVoucher(null);
    setImageFile(null);
    setFormData({
      ...initialFormState,
      MGG_KS_Ma: generateUniqueVoucherCode(),
      KS_Ma: ksMa,
    });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (voucher) => {
    setEditingVoucher(voucher);
    setImageFile(null);
    const formatDateForInput = (dateStr) => {
      if (!dateStr) return "";
      const date = new Date(dateStr);
      const tzOffset = date.getTimezoneOffset() * 60000;
      return new Date(date.getTime() - tzOffset).toISOString().slice(0, 16);
    };
    setFormData({
      ...voucher,
      MGG_KS_ThoiGianBatDau: formatDateForInput(voucher.MGG_KS_ThoiGianBatDau),
      MGG_KS_ThoiGianKetThuc: formatDateForInput(
        voucher.MGG_KS_ThoiGianKetThuc,
      ),
    });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleDelete = async (code, name) => {
    if (!code) return;
    if (window.confirm(`Bạn có chắc chắn muốn xóa mã "${name}" (${code})?`)) {
      try {
        await maGiamGiaKhachSanService.delete(code);
        showToast(`Đã xóa mã ${code} thành công!`);
        fetchData();
      } catch (error) {
        showToast(error.response?.data?.message || "Lỗi khi xóa", "error");
      }
    }
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    if (!formData.MGG_KS_Ten)
      return setFormError("Vui lòng nhập Tên chương trình.");
    const phanTram = Number(formData.MGG_KS_PhanTramGiam);
    if (phanTram < 0 || phanTram > 100)
      return setFormError("Phần trăm giảm phải từ 0 đến 100.");

    if (
      Number(formData.MGG_KS_SoLuongConLai) >
      Number(formData.MGG_KS_SoLuongBanDau)
    ) {
      return setFormError(
        "Số lượng còn lại không được lớn hơn Tổng số lượng ban đầu.",
      );
    }

    try {
      const dataToSend = new FormData();
      Object.keys(formData).forEach((key) => {
        if (formData[key] !== null && formData[key] !== undefined) {
          dataToSend.append(key, formData[key]);
        }
      });

      if (imageFile) {
        dataToSend.append("image", imageFile);
      } else if (
        editingVoucher &&
        formData.MGG_KS_HinhAnh &&
        !formData.MGG_KS_HinhAnh.startsWith("blob:")
      ) {
        dataToSend.append("MGG_KS_HinhAnh", formData.MGG_KS_HinhAnh);
      }

      if (editingVoucher) {
        await maGiamGiaKhachSanService.update(
          editingVoucher.MGG_KS_Ma,
          dataToSend,
        );
        showToast(`Cập nhật mã ${formData.MGG_KS_Ma} thành công!`);
      } else {
        await maGiamGiaKhachSanService.create(dataToSend);
        showToast(`Tạo mới mã ${formData.MGG_KS_Ma} thành công!`);
      }
      setIsDrawerOpen(false);
      setImageFile(null);
      fetchData();
    } catch (error) {
      setFormError(
        error.response?.data?.message || "Có lỗi xảy ra khi lưu dữ liệu.",
      );
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleViewDetail = (voucher) => {
    setSelectedVoucher(voucher);
    setIsDetailOpen(true);
  };

  const handleCopyCode = (code) => {
    if (!code) return;
    navigator.clipboard?.writeText(code);
    showToast(`Đã sao chép mã [${code}]`);
  };

  const filteredVouchers = vouchers.filter((v) => {
    const now = new Date().getTime();
    const endDate = v.MGG_KS_ThoiGianKetThuc
      ? new Date(v.MGG_KS_ThoiGianKetThuc).getTime()
      : null;
    const isTimeExpired = endDate ? now > endDate : false;
    const isOutOfStock = Number(v.MGG_KS_SoLuongConLai) <= 0;
    const isValid = !isTimeExpired && !isOutOfStock && v.MGG_KS_TrangThai;

    if (filterStatus === "valid") return isValid;
    if (filterStatus === "invalid") return !isValid;
    return true;
  });

  const tableColumns = [
    {
      key: "MGG_KS_Ma",
      label: "Mã",
      render: (item) => (
        <span className="font-mono font-bold text-primary">
          {item.MGG_KS_Ma}
        </span>
      ),
    },
    {
      key: "MGG_KS_Ten",
      label: "Tên chương trình",
      render: (item) => (
        <span className="font-medium text-on-surface">{item.MGG_KS_Ten}</span>
      ),
    },
    {
      key: "MGG_KS_PhanTramGiam",
      label: "Giảm giá",
      render: (item) => (
        <span className="font-semibold text-primary">
          {item.MGG_KS_PhanTramGiam}%
        </span>
      ),
    },
    {
      key: "MGG_KS_SoLuongConLai",
      label: "SL Còn lại / Tổng",
      render: (item) => (
        <span>
          <strong className="text-primary">{item.MGG_KS_SoLuongConLai}</strong>{" "}
          / {item.MGG_KS_SoLuongBanDau}
        </span>
      ),
    },
    {
      key: "MGG_KS_TrangThai",
      label: "Trạng thái",
      render: (item) => {
        const now = new Date().getTime();
        const endDate = item.MGG_KS_ThoiGianKetThuc
          ? new Date(item.MGG_KS_ThoiGianKetThuc).getTime()
          : null;
        const isValid =
          !(endDate && now > endDate) &&
          Number(item.MGG_KS_SoLuongConLai) > 0 &&
          item.MGG_KS_TrangThai;
        return (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${isValid ? "text-tertiary-container bg-tertiary-fixed/60" : "text-error bg-error-container/60"}`}
          >
            {isValid ? "Kích hoạt" : "Hết hiệu lực"}
          </span>
        );
      },
    },
  ];

  return (
    <div className="h-full flex flex-col p-6 space-y-6 overflow-y-auto bg-background">
      <VoucherToolbar
        filterStatus={filterStatus}
        setFilterStatus={setFilterStatus}
        viewMode={viewMode}
        setViewMode={setViewMode}
        onAdd={handleOpenAdd}
      />

      {viewMode === "grid" ? (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {loading ? (
            <div className="col-span-full text-center py-10 text-outline">
              Đang tải dữ liệu...
            </div>
          ) : filteredVouchers.length === 0 ? (
            <div className="col-span-full text-center py-10 text-outline">
              Không có mã giảm giá nào phù hợp với bộ lọc.
            </div>
          ) : (
            filteredVouchers.map((voucher, index) => (
              <VoucherCard
                key={voucher.MGG_KS_Ma || `voucher-${index}`}
                voucher={voucher}
                onEdit={handleOpenEdit}
                onDelete={handleDelete}
                onView={handleViewDetail}
                onCopy={handleCopyCode}
              />
            ))
          )}
        </section>
      ) : (
        <CrudDataTable
          columns={tableColumns}
          data={filteredVouchers}
          loading={loading}
          keyField="MGG_KS_Ma"
          nameField="MGG_KS_Ten"
          onEdit={handleOpenEdit}
          onDelete={handleDelete}
          onRowClick={handleViewDetail}
        />
      )}

      <CrudDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={
          editingVoucher ? "Chỉnh Sửa Mã Giảm Giá" : "Thêm Mã Giảm Giá Mới"
        }
        description="Mã giảm giá dành riêng cho khách sạn của bạn"
        isEditing={!!editingVoucher}
        onSubmit={handleSave}
        error={formError}
      >
        <VoucherForm
          formData={formData}
          handleInputChange={handleInputChange}
          imageFile={imageFile}
          setImageFile={setImageFile}
          setFormData={setFormData}
        />
      </CrudDrawer>

      <VoucherDetailDrawer
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        voucher={selectedVoucher}
      />

      <ToastNotification toast={toast} />
    </div>
  );
};

export default MaGiamGiaKhachSanCRUD;
