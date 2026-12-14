// src/components/hotel/phong/KhuTangSidebar.jsx
import { floorLabel } from "./phongText";
/**
 * Cây chọn Khu → Tầng cho trang "Quản lý tất cả phòng" (UC-KS-PHONG-02).
 * Nhận dữ liệu + số đếm qua props, chỉ phát callback chọn; không gọi API.
 */
const KhuTangSidebar = ({
  khuList = [],
  tangList = [],
  countByKhu = {},
  countByTang = {},
  totalRooms = 0,
  filterKhu = "",
  filterTang = "",
  loading = false,
  tangLoading = false,
  error = "",
  onSelectKhu,
  onSelectTang,
}) => {
  const itemClass = (active) =>
    `flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
      active
        ? "bg-blue-50 font-semibold text-blue-700"
        : "text-slate-700 hover:bg-slate-50"
    }`;

  return (
    <nav
      aria-label="Chọn khu và tầng"
      className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
    >
      <div className="flex items-center gap-2 px-2 pb-2 pt-1">
        <span className="material-symbols-outlined text-[20px] text-blue-600">
          account_tree
        </span>
        <h2 className="text-sm font-bold text-slate-800">Khu &amp; Tầng</h2>
      </div>

      <button
        type="button"
        onClick={() => onSelectKhu("")}
        aria-current={!filterKhu ? "true" : undefined}
        className={itemClass(!filterKhu)}
      >
        <span className="material-symbols-outlined text-[18px] text-slate-400">
          apartment
        </span>
        <span className="min-w-0 flex-1 truncate">Tất cả phòng</span>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600">
          {totalRooms}
        </span>
      </button>

      {loading && (
        <div className="mt-2 space-y-2 px-2 py-3">
          {[0, 1, 2].map((row) => (
            <div
              key={row}
              className="h-8 animate-pulse rounded-lg bg-slate-100"
            />
          ))}
        </div>
      )}

      {error && (
        <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-2 text-xs text-red-600">
          {error}
        </p>
      )}

      {!loading && !error && khuList.length === 0 && (
        <p className="px-2 py-3 text-xs text-slate-500">
          Khách sạn chưa có khu nào.
        </p>
      )}

      <div className="mt-2 space-y-1">
        {khuList.map((khu) => {
          const activeKhu = filterKhu === khu.khu_ma;
          return (
            <div key={khu.khu_ma}>
              <button
                type="button"
                onClick={() => onSelectKhu(khu.khu_ma)}
                aria-expanded={activeKhu}
                aria-current={activeKhu && !filterTang ? "true" : undefined}
                className={itemClass(activeKhu)}
              >
                <span className="material-symbols-outlined text-[18px] text-slate-400">
                  domain
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{khu.khu_ten}</span>
                  <span className="block text-[11px] font-normal text-slate-500">
                    {countByKhu[khu.khu_ma] ?? 0} phòng
                  </span>
                </span>
                <span
                  className={`material-symbols-outlined text-[18px] text-slate-400 transition-transform ${
                    activeKhu ? "rotate-180" : ""
                  }`}
                >
                  expand_more
                </span>
              </button>

              {activeKhu && (
                <div className="ml-4 mt-1 space-y-1 border-l border-slate-200 pl-2">
                  <button
                    type="button"
                    onClick={() => onSelectTang("")}
                    aria-current={!filterTang ? "true" : undefined}
                    className={itemClass(!filterTang)}
                  >
                    <span className="material-symbols-outlined text-[16px] text-slate-400">
                      select_all
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      Tất cả tầng
                    </span>
                  </button>

                  {tangLoading && (
                    <div className="space-y-1 py-1">
                      {[0, 1].map((row) => (
                        <div
                          key={row}
                          className="h-7 animate-pulse rounded-lg bg-slate-100"
                        />
                      ))}
                    </div>
                  )}

                  {!tangLoading && tangList.length === 0 && (
                    <p className="px-2 py-1.5 text-[11px] text-slate-500">
                      Khu chưa có tầng.
                    </p>
                  )}

                  {!tangLoading &&
                    tangList.map((tang) => {
                      const counts = countByTang[tang.tang_stt] || {
                        tong: 0,
                        choDuyet: 0,
                      };
                      const activeTang = filterTang === tang.tang_stt;
                      return (
                        <button
                          key={tang.tang_stt}
                          type="button"
                          onClick={() => onSelectTang(tang.tang_stt)}
                          aria-current={activeTang ? "true" : undefined}
                          className={itemClass(activeTang)}
                        >
                          <span className="material-symbols-outlined text-[16px] text-slate-400">
                            layers
                          </span>
                          <span className="min-w-0 flex-1 truncate">
                            {floorLabel(tang.tang_ten)}
                          </span>
                          {counts.choDuyet > 0 && (
                            <span
                              className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700"
                              title={`${counts.choDuyet} phòng chờ duyệt`}
                            >
                              {counts.choDuyet}
                            </span>
                          )}
                          <span className="text-[11px] tabular-nums text-slate-500">
                            {counts.tong}
                          </span>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
};

export default KhuTangSidebar;
