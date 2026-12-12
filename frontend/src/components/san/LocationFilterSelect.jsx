// src/components/san/LocationFilterSelect.jsx
const selectClass =
  "min-h-11 w-full appearance-none rounded-lg border border-outline-variant " +
  "bg-surface-container-lowest px-3 py-2 pr-9 text-body-sm text-on-surface " +
  "focus:outline-none focus:ring-2 focus:ring-primary-container " +
  "disabled:cursor-not-allowed disabled:opacity-60";

/**
 * Một cấp của bộ lọc địa lý: nhãn + select + gợi ý / trạng thái tải.
 * Component thuần props, không gọi API (FE-AR-01..03).
 *
 * @param {object} props
 * @param {string} props.id
 * @param {string} props.label
 * @param {string} props.value
 * @param {(next: string) => void} props.onChange
 * @param {Array<{value: string, label: string}>} props.options
 * @param {string} props.placeholder
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.loading]
 * @param {string} [props.hint]
 * @param {string} [props.className]
 */
const LocationFilterSelect = ({
  id,
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  loading = false,
  hint = "",
  className = "",
}) => (
  <div className={`min-w-0 ${className}`}>
    <label
      htmlFor={id}
      className="mb-1 block text-label-sm font-semibold uppercase tracking-wide text-on-surface-variant"
    >
      {label}
    </label>

    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={selectClass}
      >
        <option value="">{placeholder}</option>
        {options.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
      <span
        aria-hidden="true"
        className={`material-symbols-outlined pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[18px] ${
          loading ? "animate-spin text-primary" : "text-on-surface-variant"
        }`}
      >
        {loading ? "progress_activity" : "expand_more"}
      </span>
    </div>

    {hint && <p className="mt-1 text-label-sm text-outline">{hint}</p>}
  </div>
);

export default LocationFilterSelect;
