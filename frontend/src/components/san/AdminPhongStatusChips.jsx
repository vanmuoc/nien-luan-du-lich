// src/components/san/AdminPhongStatusChips.jsx
/**
 * Một hàng chip lọc trạng thái cho tab "Danh sách Phòng" của hồ sơ khách sạn.
 * Phần tử đầu của `items` luôn là "Tất cả"; số đếm do nơi gọi truyền vào.
 * Component thuần props, không gọi API (FE-AR-01..03).
 */
const AdminPhongStatusChips = ({
  id,
  label,
  value,
  onChange,
  items,
  disabled = false,
}) => (
  <div className="min-w-0">
    <p
      id={id}
      className="mb-1 text-label-sm font-semibold uppercase tracking-wide text-on-surface-variant"
    >
      {label}
    </p>
    <div role="group" aria-labelledby={id} className="flex flex-wrap gap-2">
      {items.map((item) => {
        const active = (item.value || "") === (value || "");
        return (
          <button
            key={item.value || "all"}
            type="button"
            onClick={() => onChange(item.value || "")}
            disabled={disabled}
            aria-pressed={active}
            className={`min-h-11 rounded-full border px-3 py-1.5 text-label-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-9 ${
              active
                ? "border-primary bg-primary text-on-primary"
                : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low"
            }`}
          >
            {item.label}
            <span className="ml-1 font-normal">({item.count})</span>
          </button>
        );
      })}
    </div>
  </div>
);

export default AdminPhongStatusChips;
