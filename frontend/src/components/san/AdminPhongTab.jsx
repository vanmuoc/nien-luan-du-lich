// src/components/san/AdminPhongTab.jsx
import { useCallback, useEffect, useRef, useState } from "react";
import { phongService } from "../../services/khachsan/phongService";
import { usePagedList } from "../../hooks/usePagedList";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import Pagination from "../common/Pagination";
import AdminPhongFilters from "./AdminPhongFilters";
import AdminPhongCard from "./AdminPhongCard";

const EMPTY_FILTERS = {
  q: "",
  ttdpMa: "",
  ttpMa: "",
  dmpMa: "",
  lpMa: "",
  daiDien: "",
};

/**
 * Tab "Danh sách Phòng" trong hồ sơ khách sạn của admin (UC-ADM-KHACHSAN-02):
 * lọc theo trạng thái duyệt, trạng thái hoạt động, danh mục phòng, loại phòng
 * sàn và mức phòng đại diện; phân trang phía server (FE-PAG-01).
 */
const AdminPhongTab = ({
  hotel,
  enabled,
  boLoc,
  boLocLoading,
  boLocError,
  onRetryBoLoc,
  onViewRoom,
}) => {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const q = useDebouncedValue(filters.q);

  const fetchRooms = useCallback(
    (query) => phongService.getByKhachSan(hotel?.ks_ma, query),
    [hotel?.ks_ma]
  );

  const list = usePagedList(fetchRooms, {
    q,
    paramKey: "roomPage",
    pageSizeKey: "roomPageSize",
    enabled: enabled && Boolean(hotel?.ks_ma),
    params: {
      ttdpMa: filters.ttdpMa,
      ttpMa: filters.ttpMa,
      dmpMa: filters.dmpMa,
      lpMa: filters.lpMa,
      daiDien: filters.daiDien,
    },
  });

  // Đổi khách sạn ⇒ xoá bộ lọc và về trang 1 (UC-ADM-KHACHSAN-02 §7).
  const prevKsMa = useRef(hotel?.ks_ma ?? null);
  const { setPage } = list;
  useEffect(() => {
    const current = hotel?.ks_ma ?? null;
    if (prevKsMa.current === current) return;
    prevKsMa.current = current;
    setFilters(EMPTY_FILTERS);
    setPage(1);
  }, [hotel?.ks_ma, setPage]);

  const handleFilterChange = (next) => {
    setFilters(next);
    if (list.page !== 1) setPage(1);
  };

  const hasFilter = Boolean(
    filters.q ||
      filters.ttdpMa ||
      filters.ttpMa ||
      filters.dmpMa ||
      filters.lpMa ||
      filters.daiDien
  );

  return (
    <div className="space-y-4">
      <AdminPhongFilters
        value={filters}
        onChange={handleFilterChange}
        onClear={() => handleFilterChange(EMPTY_FILTERS)}
        boLoc={boLoc}
        boLocLoading={boLocLoading}
        boLocError={boLocError}
        onRetryBoLoc={onRetryBoLoc}
      />

      {list.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
        >
          <span>{list.error}</span>
          <button
            type="button"
            onClick={list.reload}
            className="min-h-11 rounded-lg border border-red-200 px-3 font-semibold sm:min-h-9"
          >
            Thử lại
          </button>
        </div>
      )}

      {list.loading && list.items.length === 0 ? (
        <div className="py-10 text-center text-slate-500">
          Đang tải danh sách phòng...
        </div>
      ) : list.items.length === 0 ? (
        <div className="py-10 text-center italic text-slate-500">
          {hasFilter
            ? "Không có phòng nào khớp bộ lọc."
            : "Khách sạn này chưa có phòng nào."}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 4xl:grid-cols-5">
          {list.items.map((room) => (
            <AdminPhongCard key={room.phong_ma} room={room} onView={onViewRoom} />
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
        disabled={list.loading}
      />
    </div>
  );
};

export default AdminPhongTab;
