import { useState } from "react";
import { duyetPhongService } from "../../services/san/duyetPhongService";
import CrudDataTable from "../../components/common/Crud/CrudDataTable";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import Pagination from "../../components/common/Pagination";
import DuyetPhongDetailDrawer from "../../components/san/DuyetPhongDetailDrawer";
import DuyetPhongStatusModal from "../../components/san/DuyetPhongStatusModal";
import LocationHotelFilter from "../../components/san/LocationHotelFilter";
import { usePagedList } from "../../hooks/usePagedList";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import useDuyetPhongDetail from "../../hooks/useDuyetPhongDetail";
import { toApiError } from "../../config/http";
import { soPhongRieng } from "../../utils/nhanPhong";

const EMPTY_TOAST = { show: false, message: "", type: "success" };

const STATUS_FILTERS = [
  { value: "", label: "Tất cả" },
  { value: "TTDP02", label: "Chờ duyệt" },
  { value: "TTDP03", label: "Đã duyệt" },
  { value: "TTDP04", label: "Đã đình chỉ" },
];

const DuyetPhongCRUD = () => {
  const [search, setSearch] = useState("");
  const q = useDebouncedValue(search);
  const [statusFilter, setStatusFilter] = useState("");
  const [filters, setFilters] = useState({ th_ma: "", xa_ma: "", ks_ma: "" });

  const list = usePagedList(duyetPhongService.getPage, {
    q,
    params: { status: statusFilter, ...filters },
  });

  const [toast, setToast] = useState(EMPTY_TOAST);
  const [selectedPhong, setSelectedPhong] = useState(null);
  const [actionType, setActionType] = useState("");
  const [phanHoi, setPhanHoi] = useState("");
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const chiTiet = useDuyetPhongDetail();

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(EMPTY_TOAST), 3000);
  };

  const handleSearch = (value) => {
    setSearch(value);
    if (list.page !== 1) list.setPage(1);
  };

  const handleStatusFilter = (value) => {
    setStatusFilter(value);
    if (list.page !== 1) list.setPage(1);
  };

  const handleFilterChange = (next) => {
    setFilters(next);
    if (list.page !== 1) list.setPage(1);
  };

  const handleAction = async () => {
    setSubmitting(true);
    try {
      await duyetPhongService.updateStatus(selectedPhong.phong_ma, {
        ttdp_ma: actionType,
        phan_hoi_san: phanHoi,
      });
      showToast("Cập nhật trạng thái thành công!");
      setSelectedPhong(null);
      setPhanHoi("");
      list.reload();
    } catch (error) {
      showToast(toApiError(error).message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const openActionModal = (phong, type) => {
    setSelectedPhong(phong);
    setActionType(type);
    setPhanHoi("");
    setIsDetailOpen(false);
  };

  const handleCloseDetail = () => {
    setIsDetailOpen(false);
    setSelectedPhong(null);
    setActionType("");
    setPhanHoi("");
  };

  const getStatusBadge = (ttdpMa, ttdpTen) => {
    let color = "bg-gray-100 text-gray-600";
    if (ttdpMa === "TTDP02") color = "bg-amber-100 text-amber-700";
    if (ttdpMa === "TTDP03") color = "bg-green-100 text-green-700";
    if (ttdpMa === "TTDP04") color = "bg-red-100 text-red-700";
    return (
      <span className={`px-2 py-1 rounded text-xs font-semibold ${color}`}>
        {ttdpTen}
      </span>
    );
  };

  const columns = [
    {
      key: "phong_ma",
      label: "Mã Phòng",
      render: (i) => <span className="font-mono font-bold">{i.phong_ma}</span>,
    },
    {
      key: "phong_ten",
      label: "Tên Phòng",
      render: (i) => (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{i.phong_ten}</span>
          {soPhongRieng(i) && (
            <span className="font-mono text-xs text-slate-500">
              Số phòng {soPhongRieng(i)}
            </span>
          )}
          <span
            title={
              i.nhom_phong_ma
                ? `Phòng đại diện của nhóm${i.so_phong_vat_ly > 0 ? ` · ${i.so_phong_vat_ly} phòng vật lý kế thừa` : ""}`
                : "Phòng độc lập, không có phòng vật lý kế thừa"
            }
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
              i.nhom_phong_ma
                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                : "border-teal-200 bg-teal-50 text-teal-700"
            }`}
          >
            {i.nhom_phong_ma ? "Đại diện" : "Độc lập"}
          </span>
        </div>
      ),
    },
    { key: "ten_khach_san", label: "Khách Sạn" },
    {
      key: "ttdp_ten",
      label: "Trạng Thái",
      render: (i) => getStatusBadge(i.ttdp_ma, i.ttdp_ten),
    },
    {
      key: "yeu_cau_ks",
      label: "Lời nhắn KS",
      render: (i) => (
        <span
          className="text-sm text-outline italic line-clamp-1 max-w-[200px]"
          title={i.yeu_cau_ks}
        >
          {i.yeu_cau_ks || "---"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Thao tác",
      align: "center",
      render: (item) => (
        <div className="flex gap-1.5 justify-center items-center">
          <button
            onClick={() => {
              setSelectedPhong(item);
              setIsDetailOpen(true);
              chiTiet.load(item.phong_ma);
            }}
            className="p-1.5 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded transition-colors"
            title="Xem chi tiết phòng"
          >
            <span className="material-symbols-outlined text-[18px]">
              visibility
            </span>
          </button>

          {item.ttdp_ma === "TTDP02" && (
            <>
              <button
                onClick={() => openActionModal(item, "TTDP03")}
                className="px-2 py-1 bg-green-500 text-white rounded text-xs hover:bg-green-600 transition-colors"
              >
                Duyệt
              </button>
              <button
                onClick={() => openActionModal(item, "TTDP04")}
                className="px-2 py-1 bg-red-500 text-white rounded text-xs hover:bg-red-600 transition-colors"
              >
                Đình chỉ
              </button>
            </>
          )}
          {item.ttdp_ma === "TTDP03" && (
            <button
              onClick={() => openActionModal(item, "TTDP04")}
              className="px-2 py-1 bg-red-500 text-white rounded text-xs hover:bg-red-600 transition-colors"
            >
              Đình chỉ
            </button>
          )}
          {item.ttdp_ma === "TTDP04" && (
            <button
              onClick={() => openActionModal(item, "TTDP03")}
              className="px-2 py-1 bg-green-500 text-white rounded text-xs hover:bg-green-600 transition-colors"
            >
              Bỏ đình chỉ
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6 h-full flex flex-col space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Quản lý Duyệt Phòng</h1>
        <p className="text-sm text-outline">
          Xem xét và phê duyệt các phòng do khách sạn gửi lên.
        </p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Tìm mã phòng, tên phòng hoặc khách sạn..."
          className="w-full md:flex-1 md:min-w-0 min-h-11 px-3.5 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-md focus:outline-none focus:ring-2 focus:ring-primary-container"
        />
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status.value || "all"}
              type="button"
              onClick={() => handleStatusFilter(status.value)}
              className={`min-h-11 sm:min-h-9 px-3 rounded-lg border text-label-sm font-semibold transition-colors ${
                statusFilter === status.value
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container-low"
              }`}
            >
              {status.label}
            </button>
          ))}
        </div>
        <span className="text-body-sm text-on-surface-variant md:ml-auto">
          Tổng: {list.total} phòng
        </span>
      </div>

      <LocationHotelFilter value={filters} onChange={handleFilterChange} />

      <CrudDataTable
        columns={columns}
        data={list.items}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        keyField="phong_ma"
        nameField="phong_ten"
      />

      <Pagination
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        totalPages={list.totalPages}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />

      <DuyetPhongDetailDrawer
        isOpen={isDetailOpen}
        onClose={handleCloseDetail}
        phong={selectedPhong}
        detail={chiTiet.data}
        loading={chiTiet.loading}
        error={chiTiet.error}
        onRetry={chiTiet.reload}
        onApprove={() => openActionModal(selectedPhong, "TTDP03")}
        onReject={() => openActionModal(selectedPhong, "TTDP04")}
      />

      <DuyetPhongStatusModal
        phong={isDetailOpen ? null : selectedPhong}
        actionType={actionType}
        phanHoi={phanHoi}
        submitting={submitting}
        onClose={() => setSelectedPhong(null)}
        onFeedbackChange={setPhanHoi}
        onSubmit={handleAction}
      />

      <ToastNotification toast={toast} />
    </div>
  );
};

export default DuyetPhongCRUD;
