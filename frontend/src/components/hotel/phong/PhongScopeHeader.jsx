// src/components/hotel/phong/PhongScopeHeader.jsx
/** Chip đếm phòng theo trạng thái hiệu lực. */
const StatChip = ({ icon, label, value, tone }) => {
  const tones = {
    slate: "bg-slate-50 text-slate-700 border-slate-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${tones[tone] || tones.slate}`}
      title={label}
    >
      <span className="material-symbols-outlined text-[15px]">{icon}</span>
      <span className="tabular-nums">{value}</span>
      <span className="font-normal text-slate-500">{label}</span>
    </span>
  );
};

/**
 * Tiêu đề phạm vi Khu/Tầng + 3 chip đếm + bộ lọc hạng phòng/tìm kiếm
 * (UC-KS-PHONG-02). Chỉ nhận props, không gọi API.
 */
const PhongScopeHeader = ({
  scopeTitle,
  scopeSubtitle,
  stats,
  statsError = "",
  dmpList = [],
  filterDmp = "",
  search = "",
  hasFilter = false,
  onDmpChange,
  onSearchChange,
  onClearFilters,
}) => {
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold text-slate-900">
            {scopeTitle}
          </h2>
          <p className="text-xs text-slate-500">
            {scopeSubtitle} · {stats.tong} phòng (gồm phòng vật lý)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatChip icon="bed" label="tổng" value={stats.tong} tone="slate" />
          <StatChip
            icon="hourglass_top"
            label="chờ duyệt"
            value={stats.choDuyet}
            tone="amber"
          />
          <StatChip
            icon="verified"
            label="đã duyệt"
            value={stats.daDuyet}
            tone="emerald"
          />
        </div>
      </div>

      {statsError && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
          {statsError}
        </p>
      )}

      <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
        <select
          value={filterDmp}
          onChange={onDmpChange}
          className="w-full shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 xl:w-56"
          aria-label="Lọc theo hạng phòng"
        >
          <option value="">Tất cả Hạng phòng</option>
          {dmpList.map((dmp) => (
            <option key={dmp.dmp_ma} value={dmp.dmp_ma}>
              {dmp.dmp_ten}
            </option>
          ))}
        </select>

        <div className="min-w-0 flex-1">
          <input
            type="text"
            placeholder="Tìm mã hoặc tên phòng..."
            value={search}
            onChange={onSearchChange}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
            aria-label="Tìm phòng"
          />
        </div>

        {hasFilter && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex w-full shrink-0 items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 xl:w-auto"
          >
            <span className="material-symbols-outlined text-[18px]">
              filter_alt_off
            </span>
            Bỏ lọc
          </button>
        )}
      </div>
    </div>
  );
};

export default PhongScopeHeader;
