import { useState } from "react";
import { maGiamGiaSanService } from "../../services/san/maGiamGiaSanService";
import CrudDrawer from "../../components/common/Crud/CrudDrawer";
import CrudDataTable from "../../components/common/Crud/CrudDataTable";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import Pagination from "../../components/common/Pagination";
import VoucherCard from "../../components/common/Voucher/VoucherCard";
import VoucherDetailDrawer from "../../components/common/Voucher/VoucherDetailDrawer";
import VoucherToolbar from "../../components/common/Voucher/VoucherToolbar";
import VoucherForm from "../../components/common/Voucher/VoucherForm";
import { usePagedList } from "../../hooks/usePagedList";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useConfirm } from "../../contexts/ConfirmContext";
import { toApiError } from "../../config/http";

const EMPTY_TOAST = { show: false, message: "", type: "success" };

const initialFormState = {
  mgg_san_ma: "",
  mgg_san_ten: "",
  mgg_san_mota: "",
  mgg_san_hinhanh: "",
  mgg_san_trangthai: true,
  mgg_san_thoidiembatdau: "",
  mgg_san_thoidiemketthuc: "",
  mgg_san_giatridontoithieu: 0,
  mgg_san_soluongconlai: 100,
  mgg_san_phantramgiam: 10,
  mgg_san_soluongbandau: 100,
  mgg_san_sotiengiamtoidamoilan: 0,
};

/** `datetime-local` cần chuỗi `YYYY-MM-DDTHH:mm`, DB trả ISO. */
const formatDateForInput = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  const tzOffset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - tzOffset).toISOString().slice(0, 16);
};

const MaGiamGiaSanCRUD = () => {
  const confirm = useConfirm();
  const [search, setSearch] = useState("");
  const q = useDebouncedValue(search);
  const [filterStatus, setFilterStatus] = useState("all");
  const [viewMode, setViewMode] = useState("grid");

  const list = usePagedList(maGiamGiaSanService.getPage, {
    q,
    params: { status: filterStatus },
    removeItem: maGiamGiaSanService.remove,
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
      mgg_san_thoidiembatdau: formatDateForInput(voucher.mgg_san_thoidiembatdau),
      mgg_san_thoidiemketthuc: formatDateForInput(voucher.mgg_san_thoidiemketthuc),
      mgg_san_hinhanh: voucher.mgg_san_hinhanh || "",
    });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleDelete = async (code, name) => {
    if (!code) return;
    if (
      !(await confirm(
        `Bạn có chắc chắn muốn xóa mã giảm giá "${name}" (${code})?`,
        { title: "Xóa mã giảm giá", confirmText: "Xóa" }
      ))
    )
      return;
    try {
      await list.remove(code);
      showToast(`Đã xóa mã ${code} thành công!`);
    } catch (error) {
      showToast(toApiError(error).message, "error");
    }
  };

  const handleSave = async (e) => {
    e?.preventDefault?.();
    if (!formData.mgg_san_ten) {
      setFormError("Vui lòng nhập Tên chương trình.");
      return;
    }
    const phanTram = Number(formData.mgg_san_phantramgiam);
    if (phanTram < 0 || phanTram > 100) {
      setFormError("Phần trăm giảm phải từ 0 đến 100.");
      return;
    }
    if (Number(formData.mgg_san_soluongconlai) > Number(formData.mgg_san_soluongbandau)) {
      setFormError("Số lượng còn lại không được lớn hơn Tổng số lượng ban đầu.");
      return;
    }

    setSubmitting(true);
    setFormError("");
    try {
      // Không gửi mgg_san_ma: backend tự sinh mã cho bản ghi mới.
      const payload = { ...formData };
      delete payload.mgg_san_ma;
      delete payload.stmdtl_ma;

      let body = payload;
      if (imageFile) {
        body = new FormData();
        Object.entries(payload).forEach(([key, value]) => {
          if (value !== null && value !== undefined) body.append(key, value);
        });
        body.append("image", imageFile);
      }

      if (editingVoucher) {
        await maGiamGiaSanService.update(editingVoucher.mgg_san_ma, body);
        showToast(`Cập nhật mã ${editingVoucher.mgg_san_ma} thành công!`);
      } else {
        await maGiamGiaSanService.create(body);
        showToast("Tạo mới mã giảm giá thành công!");
      }
      setIsDrawerOpen(false);
      setImageFile(null);
      list.reload();
    } catch (error) {
      const apiError = toApiError(error);
      const details = (apiError.errors || []).map((item) => item.message).filter(Boolean).join("; ");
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
      key: "mgg_san_ma",
      label: "Mã",
      render: (item) => (
        <span className="font-mono font-bold text-primary">{item.mgg_san_ma}</span>
      ),
    },
    {
      key: "mgg_san_ten",
      label: "Tên chương trình",
      render: (item) => (
        <span className="font-medium text-on-surface">{item.mgg_san_ten}</span>
      ),
    },
    {
      key: "mgg_san_phantramgiam",
      label: "Giảm giá",
      render: (item) => (
        <span className="font-semibold text-primary">{item.mgg_san_phantramgiam}%</span>
      ),
    },
    {
      key: "mgg_san_soluongconlai",
      label: "SL Còn lại / Tổng",
      render: (item) => (
        <span>
          <strong className="text-primary">{item.mgg_san_soluongconlai}</strong> /{" "}
          {item.mgg_san_soluongbandau}
        </span>
      ),
    },
    {
      key: "mgg_san_trangthai",
      label: "Trạng thái",
      render: (item) => {
        const now = Date.now();
        const endDate = item.mgg_san_thoidiemketthuc
          ? new Date(item.mgg_san_thoidiemketthuc).getTime()
          : null;
        const isValid =
          !(endDate && now > endDate) &&
          Number(item.mgg_san_soluongconlai) > 0 &&
          item.mgg_san_trangthai;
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
                key={voucher.mgg_san_ma}
                voucher={voucher}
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
          keyField="mgg_san_ma"
          nameField="mgg_san_ten"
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
        description="Bảng dữ liệu: magiamgiasan"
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

export default MaGiamGiaSanCRUD;
