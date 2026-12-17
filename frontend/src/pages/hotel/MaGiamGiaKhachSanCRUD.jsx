// frontend/src/pages/hotel/MaGiamGiaKhachSanCRUD.jsx
import { useState } from "react";
import { maGiamGiaKhachSanService } from "../../services/khachsan/maGiamGiaKhachSanService";
import CrudDrawer from "../../components/common/Crud/CrudDrawer";
import CrudDataTable from "../../components/common/Crud/CrudDataTable";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import Pagination from "../../components/common/Pagination";
import VoucherCard from "../../components/common/Voucher/VoucherCard";
import VoucherDetailDrawer from "../../components/common/Voucher/VoucherDetailDrawer";
import VoucherToolbar from "../../components/common/Voucher/VoucherToolbar";
import VoucherForm from "../../components/common/Voucher/VoucherForm";
import { KS_VOUCHER_FIELDS } from "../../components/common/Voucher/voucherFields";
import { usePagedList } from "../../hooks/usePagedList";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useConfirm } from "../../contexts/ConfirmContext";
import { toApiError } from "../../config/http";

const EMPTY_TOAST = { show: false, message: "", type: "success" };

const initialFormState = {
  mgg_ks_ma: "",
  mgg_ks_ten: "",
  mgg_ks_mota: "",
  mgg_ks_hinhanh: "",
  mgg_ks_trangthai: true,
  mgg_ks_thoigianbatdau: "",
  mgg_ks_thoigianketthuc: "",
  mgg_ks_giatritoithieu: 0,
  mgg_ks_soluongconlai: 100,
  mgg_ks_phantram: 10,
  mgg_ks_soluongbandau: 100,
  mgg_ks_tiengiamtoidamoilan: 0,
};

/** `datetime-local` cần chuỗi `YYYY-MM-DDTHH:mm`, DB trả ISO. */
const formatDateForInput = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  const tzOffset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - tzOffset).toISOString().slice(0, 16);
};

const MaGiamGiaKhachSanCRUD = () => {
  const confirm = useConfirm();
  const [search, setSearch] = useState("");
  const q = useDebouncedValue(search);
  const [filterStatus, setFilterStatus] = useState("all");
  const [viewMode, setViewMode] = useState("grid");

  const list = usePagedList(maGiamGiaKhachSanService.getPage, {
    q,
    params: { status: filterStatus },
    removeItem: maGiamGiaKhachSanService.delete,
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState(null);
  const [selectedVoucher, setSelectedVoucher] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [formData, setFormData] = useState(initialFormState);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(EMPTY_TOAST);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(EMPTY_TOAST), 3000);
  };

  const handleStatusFilter = (value) => {
    setFilterStatus(value);
    if (list.page !== 1) list.setPage(1);
  };

  const handleSearch = (value) => {
    setSearch(value);
    if (list.page !== 1) list.setPage(1);
  };

  const handleOpenAdd = () => {
    setEditingVoucher(null);
    setImageFile(null);
    setFormData({ ...initialFormState });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (voucher) => {
    setEditingVoucher(voucher);
    setImageFile(null);
    setFormData({
      ...initialFormState,
      ...voucher,
      mgg_ks_thoigianbatdau: formatDateForInput(voucher.mgg_ks_thoigianbatdau),
      mgg_ks_thoigianketthuc: formatDateForInput(voucher.mgg_ks_thoigianketthuc),
      mgg_ks_hinhanh: voucher.mgg_ks_hinhanh || "",
    });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleDelete = async (code, name) => {
    if (!code) return;
    if (!(await confirm(`Bạn có chắc chắn muốn xóa mã "${name}" (${code})?`, { title: "Xác nhận xoá", confirmText: "Xoá", danger: true }))) return;
    try {
      await list.remove(code);
      showToast(`Đã xóa mã ${code} thành công!`);
    } catch (error) {
      showToast(toApiError(error).message, "error");
    }
  };

  const handleSave = async (e) => {
    e?.preventDefault?.();
    if (!formData.mgg_ks_ten) {
      setFormError("Vui lòng nhập Tên chương trình.");
      return;
    }
    const phanTram = Number(formData.mgg_ks_phantram);
    if (phanTram < 0 || phanTram > 100) {
      setFormError("Phần trăm giảm phải từ 0 đến 100.");
      return;
    }
    if (Number(formData.mgg_ks_soluongconlai) > Number(formData.mgg_ks_soluongbandau)) {
      setFormError("Số lượng còn lại không được lớn hơn Tổng số lượng ban đầu.");
      return;
    }

    setSubmitting(true);
    setFormError("");
    try {
      // Không gửi mgg_ks_ma: backend tự sinh mã cho bản ghi mới.
      const payload = { ...formData };
      delete payload.mgg_ks_ma;
      // Không gửi URL blob (ảnh chưa upload) — backend giữ ảnh cũ.
      if (payload.mgg_ks_hinhanh?.startsWith("blob:")) delete payload.mgg_ks_hinhanh;

      let body = payload;
      if (imageFile) {
        body = new FormData();
        Object.entries(payload).forEach(([key, value]) => {
          if (value !== null && value !== undefined) body.append(key, value);
        });
        body.append("image", imageFile);
      }

      if (editingVoucher) {
        await maGiamGiaKhachSanService.update(editingVoucher.mgg_ks_ma, body);
        showToast(`Cập nhật mã ${editingVoucher.mgg_ks_ma} thành công!`);
      } else {
        await maGiamGiaKhachSanService.create(body);
        showToast("Tạo mới mã giảm giá thành công!");
      }
      setIsDrawerOpen(false);
      setImageFile(null);
      list.reload();
    } catch (error) {
      const apiError = toApiError(error);
      const details = (apiError.errors || [])
        .map((item) => item.message)
        .filter(Boolean)
        .join("; ");
      setFormError(details ? `${apiError.message}: ${details}` : apiError.message);
    } finally {
      setSubmitting(false);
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

  const tableColumns = [
    {
      key: "mgg_ks_ma",
      label: "Mã",
      render: (item) => (
        <span className="font-mono font-bold text-primary">{item.mgg_ks_ma}</span>
      ),
    },
    {
      key: "mgg_ks_ten",
      label: "Tên chương trình",
      render: (item) => (
        <span className="font-medium text-on-surface">{item.mgg_ks_ten}</span>
      ),
    },
    {
      key: "mgg_ks_phantram",
      label: "Giảm giá",
      render: (item) => (
        <span className="font-semibold text-primary">{item.mgg_ks_phantram}%</span>
      ),
    },
    {
      key: "mgg_ks_soluongconlai",
      label: "SL Còn lại / Tổng",
      render: (item) => (
        <span>
          <strong className="text-primary">{item.mgg_ks_soluongconlai}</strong> /{" "}
          {item.mgg_ks_soluongbandau}
        </span>
      ),
    },
    {
      key: "mgg_ks_trangthai",
      label: "Trạng thái",
      render: (item) => {
        const now = Date.now();
        const endDate = item.mgg_ks_thoigianketthuc
          ? new Date(item.mgg_ks_thoigianketthuc).getTime()
          : null;
        const isValid =
          !(endDate && now > endDate) &&
          Number(item.mgg_ks_soluongconlai) > 0 &&
          item.mgg_ks_trangthai;
        return (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
              isValid
                ? "text-tertiary-container bg-tertiary-fixed/60"
                : "text-error bg-error-container/60"
            }`}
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
        title="Mã Giảm Giá Của Khách Sạn"
        subtitle="Tạo và quản lý voucher riêng cho khách sạn của bạn."
        filterStatus={filterStatus}
        setFilterStatus={handleStatusFilter}
        viewMode={viewMode}
        setViewMode={setViewMode}
        onAdd={handleOpenAdd}
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Tìm theo mã hoặc tên chương trình..."
          className="w-full sm:flex-1 sm:min-w-0 min-h-11 px-3.5 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container"
        />
        <span className="text-body-sm text-on-surface-variant">
          Tổng: {list.total} mã
        </span>
      </div>

      {viewMode === "grid" ? (
        list.loading ? (
          <div className="text-center py-10 text-outline">Đang tải dữ liệu...</div>
        ) : list.error ? (
          <div className="text-center py-10 text-error">{list.error}</div>
        ) : list.items.length === 0 ? (
          <div className="text-center py-10 text-outline">
            Không có mã giảm giá nào phù hợp với bộ lọc.
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 gap-5">
            {list.items.map((voucher) => (
              <VoucherCard
                key={voucher.mgg_ks_ma}
                voucher={voucher}
                fields={KS_VOUCHER_FIELDS}
                onEdit={handleOpenEdit}
                onDelete={handleDelete}
                onView={handleViewDetail}
                onCopy={handleCopyCode}
              />
            ))}
          </section>
        )
      ) : (
        <CrudDataTable
          columns={tableColumns}
          data={list.items}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          keyField="mgg_ks_ma"
          nameField="mgg_ks_ten"
          onEdit={handleOpenEdit}
          onDelete={handleDelete}
          onRowClick={handleViewDetail}
        />
      )}

      <Pagination
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        totalPages={list.totalPages}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />

      <CrudDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={editingVoucher ? "Chỉnh Sửa Mã Giảm Giá" : "Thêm Mã Giảm Giá Mới"}
        description="Mã giảm giá dành riêng cho khách sạn của bạn"
        isEditing={!!editingVoucher}
        onSubmit={handleSave}
        error={formError}
        submitting={submitting}
        size="xl"
      >
        <VoucherForm
          formData={formData}
          handleInputChange={handleInputChange}
          imageFile={imageFile}
          setImageFile={setImageFile}
          setFormData={setFormData}
          fields={KS_VOUCHER_FIELDS}
        />
      </CrudDrawer>

      <VoucherDetailDrawer
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        voucher={selectedVoucher}
        fields={KS_VOUCHER_FIELDS}
      />

      <ToastNotification toast={toast} />
    </div>
  );
};

export default MaGiamGiaKhachSanCRUD;
