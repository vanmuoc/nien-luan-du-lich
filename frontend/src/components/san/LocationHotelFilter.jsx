// src/components/san/LocationHotelFilter.jsx
import { useId } from "react";
import LocationFilterSelect from "./LocationFilterSelect";
import LocationFilterFeedback from "./LocationFilterFeedback";
import LocationFilterHeader from "./LocationFilterHeader";
import { useTinhOptions } from "../../hooks/useTinhOptions";
import { useXaOptions } from "../../hooks/useXaOptions";
import { useKhachSanOptions } from "../../hooks/useKhachSanOptions";

const EMPTY_FILTER = { th_ma: "", xa_ma: "", ks_ma: "" };

const findLabel = (items, code, codeKey, nameKey) =>
  items.find((item) => item[codeKey] === code)?.[nameKey] || code;

const toOptions = (items, codeKey, nameKey) =>
  items.map((item) => ({ value: item[codeKey], label: item[nameKey] }));

/**
 * Bộ lọc địa lý dùng chung: Tỉnh → Xã → Khách sạn.
 * Component chỉ nhận props + dùng hook danh mục, không tự gọi axios.
 *
 * @param {object} props
 * @param {{th_ma:string, xa_ma:string, ks_ma:string}} props.value
 * @param {(next:{th_ma:string, xa_ma:string, ks_ma:string}) => void} props.onChange
 * @param {boolean} [props.showHotel] hiện cấp Khách sạn (mặc định true)
 * @param {string} [props.className]
 */
const LocationHotelFilter = ({ value, onChange, showHotel = true, className = "" }) => {
  const id = useId();
  const tinh = useTinhOptions();
  const xa = useXaOptions(value.th_ma);
  const khachSan = useKhachSanOptions(showHotel ? value.xa_ma : "");

  const errors = [
    tinh.error && { key: "tinh", message: tinh.error, reload: tinh.reload },
    xa.error && { key: "xa", message: xa.error, reload: xa.reload },
    khachSan.error && { key: "ks", message: khachSan.error, reload: khachSan.reload },
  ].filter(Boolean);

  const chips = [
    value.th_ma && {
      key: "tinh",
      label: "tỉnh / thành phố",
      text: findLabel(tinh.items, value.th_ma, "th_ma", "th_ten"),
    },
    value.xa_ma && {
      key: "xa",
      label: "xã / phường",
      text: findLabel(xa.items, value.xa_ma, "xa_ma", "xa_ten"),
    },
    showHotel && value.ks_ma && {
      key: "ks",
      label: "khách sạn",
      text: findLabel(khachSan.items, value.ks_ma, "ks_ma", "ks_ten"),
    },
  ].filter(Boolean);

  const hasFilter = chips.length > 0;

  const resetFrom = (level) => {
    if (level === "tinh") return onChange(EMPTY_FILTER);
    if (level === "xa") return onChange({ ...value, xa_ma: "", ks_ma: "" });
    return onChange({ ...value, ks_ma: "" });
  };

  const xaHint =
    value.th_ma && !xa.loading && xa.items.length === 0
      ? "Tỉnh này chưa có xã / phường"
      : "";

  const khachSanHint =
    value.xa_ma && !khachSan.loading && khachSan.items.length === 0
      ? "Xã này chưa có khách sạn"
      : "";

  return (
    <section
      aria-labelledby={`${id}-title`}
      className={`rounded-xl border border-outline-variant bg-surface-container-low/60 p-3 sm:p-4 ${className}`}
    >
      <LocationFilterHeader
        titleId={`${id}-title`}
        showHotel={showHotel}
        hasFilter={hasFilter}
        onClear={() => resetFrom("tinh")}
      />

      <div
        className={`mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 ${
          showHotel ? "lg:grid-cols-3" : "lg:grid-cols-2"
        }`}
      >
        <LocationFilterSelect
          id={`${id}-tinh`}
          label="Tỉnh / Thành phố"
          value={value.th_ma}
          onChange={(thMa) => onChange({ th_ma: thMa, xa_ma: "", ks_ma: "" })}
          options={toOptions(tinh.items, "th_ma", "th_ten")}
          placeholder={tinh.loading ? "Đang tải..." : "Tất cả tỉnh / thành"}
          loading={tinh.loading}
        />

        <LocationFilterSelect
          id={`${id}-xa`}
          label="Xã / Phường"
          value={value.xa_ma}
          onChange={(xaMa) => onChange({ ...value, xa_ma: xaMa, ks_ma: "" })}
          options={toOptions(xa.items, "xa_ma", "xa_ten")}
          placeholder={
            !value.th_ma ? "Chọn tỉnh trước" : xa.loading ? "Đang tải..." : "Tất cả xã / phường"
          }
          disabled={!value.th_ma}
          loading={xa.loading}
          hint={xaHint}
        />

        {showHotel && (
          <LocationFilterSelect
            id={`${id}-ks`}
            label="Khách sạn"
            value={value.ks_ma}
            onChange={(ksMa) => onChange({ ...value, ks_ma: ksMa })}
            options={toOptions(khachSan.items, "ks_ma", "ks_ten")}
            placeholder={
              !value.xa_ma
                ? "Chọn xã trước"
                : khachSan.loading
                  ? "Đang tải..."
                  : "Tất cả khách sạn"
            }
            disabled={!value.xa_ma}
            loading={khachSan.loading}
            hint={khachSanHint}
          />
        )}
      </div>

      <LocationFilterFeedback chips={chips} errors={errors} onRemove={resetFrom} />
    </section>
  );
};

export default LocationHotelFilter;
