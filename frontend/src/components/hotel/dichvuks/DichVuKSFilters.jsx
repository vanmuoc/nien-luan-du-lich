// src/components/hotel/dichvuks/DichVuKSFilters.jsx
const selectClass =
  "w-full min-h-11 px-3 py-2 bg-surface-container-lowest border " +
  "border-outline-variant rounded-lg text-body-md text-on-surface " +
  "focus:outline-none focus:ring-2 focus:ring-primary-container";

/** Lọc theo khu phục vụ; danh mục đã chọn ở cột trái nên không lặp lại (FE-RSP). */
const DichVuKSFilters = ({ khuList, khuMa, onChange }) => (
  <div className="space-y-1">
    <label htmlFor="filter-khu" className="text-label-sm text-outline">
      Lọc theo khu
    </label>
    <select
      id="filter-khu"
      className={selectClass}
      value={khuMa}
      onChange={(event) => onChange("khuMa", event.target.value)}
    >
      <option value="">Tất cả khu</option>
      {khuList.map((item) => (
        <option key={item.khu_ma} value={item.khu_ma}>
          {item.khu_ten}
        </option>
      ))}
    </select>
  </div>
);

export default DichVuKSFilters;
