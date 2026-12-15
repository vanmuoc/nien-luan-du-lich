// src/components/hotel/phong/PhongChonDanhSach.jsx
import Pagination from "../../common/Pagination";
import { getStatusStyle } from "./phongShared";
import { soPhongRieng } from "../../../utils/nhanPhong";

/** Một dòng phòng trong cột chọn — chỉ hiển thị, mọi thao tác đi qua props. */
const PhongDong = ({ phong, active, onSelect, ghimNhan = "", ghimGhiChu = "" }) => {
  const status = getStatusStyle(phong.ttdp_ma);
  const soCon = Number(phong.so_phong_con) || 0;

  return (
    <button
      type="button"
      onClick={() => onSelect(phong.phong_ma)}
      aria-current={active ? "true" : undefined}
      className={`group relative w-full rounded-lg border px-2.5 py-2 text-left transition-colors ${
        active
          ? "border-blue-500/40 bg-blue-50"
          : "border-transparent hover:bg-slate-50"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-1.5 left-0 w-[3px] rounded-full ${
          active ? "bg-blue-500" : "bg-transparent"
        }`}
      />
      <span className="flex items-start gap-2 pl-1.5">
        <span
          aria-hidden="true"
          className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${status.dot}`}
        />
        <span className="min-w-0 flex-1">
          {ghimNhan && (
            <span className="mb-1 inline-flex items-center gap-0.5 rounded-full bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              <span className="material-symbols-outlined text-[12px]">push_pin</span>
              {ghimNhan}
            </span>
          )}
          <span className="flex items-start gap-1">
            <span
              className={`line-clamp-2 break-words text-sm font-semibold ${
                active ? "text-blue-700" : "text-slate-800"
              }`}
              title={phong.phong_ten}
            >
              {phong.phong_ten}
            </span>
            {phong.is_dai_dien && (
              <span
                className="material-symbols-outlined shrink-0 text-[15px] text-blue-500"
                title="Phòng đại diện"
              >
                stars
              </span>
            )}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] leading-tight">
            <span className="font-mono text-slate-500">{phong.phong_ma}</span>
            {soPhongRieng(phong) && (
              <span className="font-mono text-slate-500">Số {soPhongRieng(phong)}</span>
            )}
            <span
              className={`rounded-full px-1.5 py-0.5 font-semibold ${status.badge}`}
            >
              {phong.ttdp_ten || "Chưa duyệt"}
            </span>
            {phong.is_dai_dien && soCon > 0 && (
              <span className="text-slate-500">{soCon} phòng vật lý</span>
            )}
            {ghimGhiChu && <span className="text-slate-500">{ghimGhiChu}</span>}
          </span>
        </span>
      </span>
    </button>
  );
};

/**
 * Nội dung cột chọn phòng, dùng chung cho cột trái desktop và drawer mobile.
 * Dữ liệu + phân trang do `usePagedList` ở page truyền xuống (FE-AR-01).
 */
const PhongChonDanhSach = ({
  list,
  selectedMa,
  isCreating = false,
  search = "",
  onSearchChange,
  onSelect,
  onCreate,
  pinned = null,
  pinnedNote = "",
  onRetry,
}) => {
  const { items, loading, error } = list;
  const dangTaiLanDau = loading && items.length === 0;

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="border-b border-slate-100 px-3 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-800">Phòng trong tầng</h2>
            <p className="text-[11px] text-slate-500">
              {list.total} phòng đại diện &amp; độc lập
            </p>
          </div>
          <button
            type="button"
            onClick={onCreate}
            title="Thêm phòng"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-500 text-white shadow-sm transition hover:bg-blue-600"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
          </button>
        </div>

        <div className="relative mt-3">
          <span className="material-symbols-outlined pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[18px] text-slate-400">
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Tìm tên phòng..."
            aria-label="Tìm phòng trong tầng"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 [&::-webkit-search-cancel-button]:hidden"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Xoá từ khoá"
              className="absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
        </div>
      </div>

      <div
        className={`min-h-0 flex-1 overflow-y-auto p-2.5 ${
          loading && items.length > 0 ? "opacity-60" : ""
        }`}
      >
        {error ? (
          <div className="px-1 py-6 text-center">
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 rounded-full border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Thử lại
            </button>
          </div>
        ) : dangTaiLanDau ? (
          <div className="space-y-2" aria-label="Đang tải danh sách phòng">
            {[0, 1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-14 animate-pulse rounded-lg bg-slate-100"
              />
            ))}
          </div>
        ) : items.length === 0 && !pinned ? (
          <div className="px-2 py-8 text-center">
            <span className="material-symbols-outlined text-[36px] text-slate-300">
              bed
            </span>
            <p className="mt-1 text-sm font-semibold text-slate-600">
              {search ? "Không tìm thấy phòng phù hợp." : "Tầng chưa có phòng nào."}
            </p>
            {search ? (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="mt-2 text-xs font-semibold text-blue-600 hover:underline"
              >
                Xoá từ khoá
              </button>
            ) : (
              <button
                type="button"
                onClick={onCreate}
                className="mt-2 text-xs font-semibold text-blue-600 hover:underline"
              >
                Thêm phòng đầu tiên
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-1">
            {pinned && (
              <div className="mb-1 rounded-lg bg-slate-50 p-1 ring-1 ring-slate-200">
                <PhongDong
                  phong={pinned}
                  active
                  onSelect={onSelect}
                  ghimNhan="Đang mở"
                  ghimGhiChu={pinnedNote}
                />
              </div>
            )}
            {items.map((phong) => (
              <PhongDong
                key={phong.phong_ma}
                phong={phong}
                active={!isCreating && phong.phong_ma === selectedMa}
                onSelect={onSelect}
              />
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onCreate}
          className={`mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed px-2.5 py-2 text-sm font-semibold transition ${
            isCreating
              ? "border-blue-500 bg-blue-500 text-white"
              : "border-blue-500/60 text-blue-600 hover:bg-blue-50"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Thêm phòng
        </button>
      </div>

      <div className="border-t border-slate-100 px-2 py-2">
        <Pagination
          compact
          stacked
          className="!mt-0"
          page={list.page}
          pageSize={list.pageSize}
          total={list.total}
          totalPages={list.totalPages}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
          disabled={list.loading}
        />
      </div>
    </div>
  );
};

export default PhongChonDanhSach;
