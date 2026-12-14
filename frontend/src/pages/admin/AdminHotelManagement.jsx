import { useState } from "react";
import { khachSanService } from "../../services/san/khachSanService";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import Pagination from "../../components/common/Pagination";
import AdminHotelDetailDrawer from "../../components/san/AdminHotelDetailDrawer";
import LocationHotelFilter from "../../components/san/LocationHotelFilter";
import { usePagedList } from "../../hooks/usePagedList";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";

const EMPTY_TOAST = { show: false, message: "", type: "success" };

const AdminHotelManagement = () => {
  const [search, setSearch] = useState("");
  const q = useDebouncedValue(search);
  const [filters, setFilters] = useState({ th_ma: "", xa_ma: "", ks_ma: "" });
  const list = usePagedList(khachSanService.getPage, {
    q,
    params: { th_ma: filters.th_ma, xa_ma: filters.xa_ma },
  });

  const [selectedKs, setSelectedKs] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [toast, setToast] = useState(EMPTY_TOAST);

  const showToast = (msg, type = "success") => {
    setToast({ show: true, message: msg, type });
    setTimeout(() => setToast(EMPTY_TOAST), 3000);
  };

  const handleSearch = (value) => {
    setSearch(value);
    if (list.page !== 1) list.setPage(1);
  };

  const handleFilterChange = (next) => {
    setFilters(next);
    if (list.page !== 1) list.setPage(1);
  };

  return (
    <div className="p-4 sm:p-6 mx-auto w-full max-w-content space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quản lý Khách sạn</h1>
          <p className="text-sm text-slate-500">
            Xem thông tin và danh sách phòng của tất cả khách sạn trên sàn
          </p>
        </div>
        <span className="text-body-sm text-on-surface-variant">
          Tổng: {list.total} khách sạn
        </span>
      </div>

      <div className="space-y-3">
        <input
          type="text"
          placeholder="Tìm mã, tên hoặc email khách sạn..."
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          className="w-full min-h-11 bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm shadow-sm focus:border-blue-500 outline-none"
        />
        <LocationHotelFilter
          value={filters}
          onChange={handleFilterChange}
          showHotel={false}
        />
      </div>

      {list.error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-error/30 bg-error-container px-4 py-2 text-body-sm text-on-error-container">
          <span>{list.error}</span>
          <button
            type="button"
            onClick={list.reload}
            className="min-h-11 rounded-lg border border-on-error-container/40 px-3 font-semibold sm:min-h-9"
          >
            Thử lại
          </button>
        </div>
      )}

      {list.loading && list.items.length === 0 ? (
        <div className="flex justify-center py-20">
          <span className="material-symbols-outlined animate-spin text-[32px] text-blue-500">
            progress_activity
          </span>
        </div>
      ) : list.items.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          Không có khách sạn nào phù hợp.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5 gap-5">
          {list.items.map((h) => (
            <div
              key={h.ks_ma}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start gap-2 mb-2">
                  <h3 className="font-bold text-lg text-slate-800 line-clamp-1">
                    {h.ks_ten}
                  </h3>
                  <span className="px-2 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-md shrink-0">
                    {h.ks_ma}
                  </span>
                </div>
                <div className="space-y-2 text-sm text-slate-600 mb-4">
                  <p className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-slate-400">
                      mail
                    </span>{" "}
                    {h.ks_email}
                  </p>
                  <p className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-slate-400">
                      call
                    </span>{" "}
                    {h.ks_sdt || "---"}
                  </p>
                  <p
                    className="flex items-center gap-2 line-clamp-1"
                    title={[h.dc_mota, h.xa_ten, h.th_ten].filter(Boolean).join(", ")}
                  >
                    <span className="material-symbols-outlined text-[16px] text-slate-400">
                      location_on
                    </span>
                    {[h.dc_mota, h.xa_ten, h.th_ten].filter(Boolean).join(", ") ||
                      "Chưa cập nhật địa chỉ"}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between mt-2 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-4 text-xs font-medium">
                  <span
                    className="flex items-center gap-1 text-amber-600"
                    title="Đánh giá do hệ thống tự tính, không chỉnh sửa được"
                  >
                    <span className="material-symbols-outlined text-[16px]">star</span>{" "}
                    {h.ks_danhgia || "0.0"}
                    <span
                      className="material-symbols-outlined text-[13px] text-slate-400"
                      aria-hidden="true"
                    >
                      lock
                    </span>
                  </span>
                  <span className="flex items-center gap-1 text-slate-600">
                    <span className="material-symbols-outlined text-[16px]">bed</span>{" "}
                    {h.ks_ts_phong || 0} phòng
                  </span>
                </div>
                <button
                  onClick={() => {
                    setSelectedKs(h);
                    setIsDetailOpen(true);
                  }}
                  className="min-h-11 sm:min-h-9 text-blue-600 font-semibold text-sm hover:underline flex items-center gap-1"
                >
                  Chi tiết{" "}
                  <span className="material-symbols-outlined text-[16px]">
                    arrow_forward
                  </span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        totalPages={list.totalPages}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />

      <AdminHotelDetailDrawer
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        hotel={selectedKs}
        onNotify={showToast}
      />

      <ToastNotification toast={toast} />
    </div>
  );
};

export default AdminHotelManagement;
