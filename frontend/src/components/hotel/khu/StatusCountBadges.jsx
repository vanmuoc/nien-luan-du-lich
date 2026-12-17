// src/components/hotel/khu/StatusCountBadges.jsx
import { getStatusStyle } from "../phong/phongShared";

/**
 * Số phòng theo 4 trạng thái duyệt cho card tầng và sidebar khu
 * (`UC-KS-KHUTANG-01`). Chỉ nhận props, không gọi API.
 *
 * `counts` lấy từ `GET /phong/thong-ke-khu` (đếm **phòng vật lý**, trạng thái
 * hiệu lực: phòng con kế thừa đại diện). Không có `counts` ⇒ coi như 0.
 */
const STATUS_ITEMS = [
  { key: "chuaGui", ma: "TTDP01", label: "Chưa gửi" },
  { key: "choDuyet", ma: "TTDP02", label: "Chờ duyệt" },
  { key: "daDuyet", ma: "TTDP03", label: "Đã duyệt" },
  { key: "dinhChi", ma: "TTDP04", label: "Đình chỉ" },
];

const EMPTY_COUNTS = {
  tong: 0,
  chuaGui: 0,
  choDuyet: 0,
  daDuyet: 0,
  dinhChi: 0,
};

const CountsUnavailable = ({ error, className = "" }) => (
  <span
    className={`inline-block text-[11px] text-slate-400 ${className}`}
    title={error || "Không tải được số phòng"}
    aria-label="Không tải được số phòng"
  >
    —
  </span>
);

const StatusCountBadges = ({
  counts,
  loading = false,
  error = "",
  variant = "card",
  className = "",
}) => {
  const data = counts || EMPTY_COUNTS;

  if (loading) {
    return variant === "inline" ? (
      <span
        aria-hidden="true"
        className={`mt-1 block h-3 w-24 animate-pulse rounded bg-slate-100 ${className}`}
      />
    ) : (
      <div className={`grid grid-cols-2 gap-1.5 ${className}`} aria-hidden="true">
        {STATUS_ITEMS.map((item) => (
          <span key={item.key} className="h-9 animate-pulse rounded-lg bg-slate-100" />
        ))}
      </div>
    );
  }

  if (error) {
    return <CountsUnavailable error={error} className={className} />;
  }

  if (variant === "inline") {
    if (data.tong === 0) {
      return (
        <span className={`mt-1 block text-[11px] text-slate-400 ${className}`}>
          Chưa có phòng
        </span>
      );
    }
    return (
      <span className={`mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 ${className}`}>
        {STATUS_ITEMS.map((item) => (
          <span
            key={item.key}
            className="inline-flex items-center gap-1 text-[11px] text-slate-600"
            title={`${item.label}: ${data[item.key] || 0} phòng`}
            aria-label={`${item.label}: ${data[item.key] || 0} phòng`}
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${getStatusStyle(item.ma).dot}`}
            />
            <span className="tabular-nums font-semibold">{data[item.key] || 0}</span>
          </span>
        ))}
      </span>
    );
  }

  if (data.tong === 0) {
    return (
      <p className={`text-xs text-slate-400 ${className}`}>Chưa có phòng</p>
    );
  }

  return (
    <div className={`grid grid-cols-2 gap-1.5 ${className}`}>
      {STATUS_ITEMS.map((item) => {
        const style = getStatusStyle(item.ma);
        return (
          <div
            key={item.key}
            className={`min-w-0 rounded-lg px-2 py-1 ${style.badge}`}
            title={`${item.label}: ${data[item.key] || 0} phòng`}
            aria-label={`${item.label}: ${data[item.key] || 0} phòng`}
          >
            <p className="flex items-center gap-1 text-[10px] font-medium">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
              <span className="truncate">{item.label}</span>
            </p>
            <p className="mt-0.5 text-sm font-bold tabular-nums">
              {data[item.key] || 0}
            </p>
          </div>
        );
      })}
    </div>
  );
};

export default StatusCountBadges;
