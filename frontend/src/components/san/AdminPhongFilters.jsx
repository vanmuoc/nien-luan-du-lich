// src/components/san/AdminPhongFilters.jsx
import { useId } from "react";
import AdminPhongStatusChips from "./AdminPhongStatusChips";

const DAI_DIEN_OPTIONS = [
  { value: "true", label: "Chỉ phòng đại diện" },
  { value: "false", label: "Chỉ phòng vật lý" },
];

const selectCls =
  "min-h-11 w-full appearance-none rounded-lg border border-outline-variant " +
  "bg-surface-container-lowest px-3 py-2 text-body-sm text-on-surface " +
  "focus:outline-none focus:ring-2 focus:ring-primary-container";

const findLabel = (items, code) => items.find((item) => item.value === code)?.label || code;

const formatNgay = (ngay) => {
  if (!ngay) return "";
  const [year, month, day] = ngay.split("-");
  return `${day}/${month}/${year}`;
};

const FilterSelect = ({ id, label, value, onChange, options, placeholder }) => (
  <div className="min-w-0">
    <label
      htmlFor={id}
      className="mb-1 block text-label-sm font-semibold uppercase tracking-wide text-on-surface-variant"
    >
      {label}
    </label>
    <select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={selectCls}
    >
      <option value="">{placeholder}</option>
      {options.map((item) => (
        <option key={item.value} value={item.value}>
          {item.label}
        </option>
      ))}
    </select>
  </div>
);

/**
 * Thanh lọc của tab "Danh sách Phòng" (UC-ADM-KHACHSAN-02):
 * trạng thái duyệt, trạng thái hoạt động (theo ngày), danh mục phòng của
 * khách sạn, loại phòng sàn và mức phòng đại diện. Component thuần props.
 */
const AdminPhongFilters = ({
  value,
  onChange,
  onClear,
  boLoc,
  boLocLoading,
  boLocError,
  onRetryBoLoc,
}) => {
  const id = useId();
  const tong = boLoc?.tong ?? 0;

  const duyetItems = [
    { value: "", label: "Tất cả", count: tong },
    ...(boLoc?.trang_thai_duyet ?? []).map((item) => ({
      value: item.ttdp_ma,
      label: item.ttdp_ten,
      count: item.so_phong,
    })),
  ];

  const hoatDongItems = [
    { value: "", label: "Tất cả", count: tong },
    ...(boLoc?.trang_thai_hoat_dong ?? []).map((item) => ({
      value: item.ttp_ma,
      label: item.ttp_ten,
      count: item.so_phong,
    })),
  ];

  const danhMucOptions = (boLoc?.danh_muc ?? []).map((item) => ({
    value: item.dmp_ma,
    label: `${item.dmp_ten} (${item.so_phong})`,
  }));
  const loaiPhongOptions = (boLoc?.loai_phong ?? []).map((item) => ({
    value: item.lp_ma,
    label: `${item.lp_ten} (${item.so_phong})`,
  }));

  const activeLabels = [
    value.q && `từ khoá “${value.q}”`,
    value.ttdpMa && `duyệt: ${findLabel(duyetItems, value.ttdpMa)}`,
    value.ttpMa && `hoạt động: ${findLabel(hoatDongItems, value.ttpMa)}`,
    value.dmpMa && `danh mục: ${findLabel(danhMucOptions, value.dmpMa)}`,
    value.lpMa && `loại sàn: ${findLabel(loaiPhongOptions, value.lpMa)}`,
    value.daiDien && findLabel(DAI_DIEN_OPTIONS, value.daiDien),
  ].filter(Boolean);

  const hasFilter = activeLabels.length > 0;
  const hoatDongTrong =
    Boolean(boLoc) &&
    boLoc.trang_thai_hoat_dong.length > 0 &&
    boLoc.trang_thai_hoat_dong.every((item) => item.so_phong === 0);

  return (
    <section
      aria-label="Bộ lọc phòng"
      className="rounded-xl border border-outline-variant bg-surface-container-low/60 p-3 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-label-sm font-semibold uppercase tracking-wide text-on-surface-variant">
          Bộ lọc phòng · {tong} phòng
        </h3>
        {hasFilter && (
          <button
            type="button"
            onClick={onClear}
            className="min-h-11 rounded-lg border border-outline-variant px-3 text-label-sm font-semibold text-on-surface hover:bg-surface-container-low sm:min-h-9"
          >
            Xoá bộ lọc
          </button>
        )}
      </div>

      {boLocError && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-error/30 bg-error-container px-3 py-2 text-body-sm text-on-error-container"
        >
          <span>{boLocError}</span>
          <button
            type="button"
            onClick={onRetryBoLoc}
            className="min-h-11 rounded-lg border border-on-error-container/40 px-3 font-semibold sm:min-h-9"
          >
            Thử lại
          </button>
        </div>
      )}

      <input
        type="text"
        value={value.q}
        onChange={(event) => onChange({ ...value, q: event.target.value })}
        placeholder="Tìm tên hoặc số phòng..."
        aria-label="Tìm phòng"
        className="mt-3 min-h-11 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
      />

      <div className="mt-3 space-y-3">
        <AdminPhongStatusChips
          id={`${id}-duyet`}
          label="Trạng thái duyệt"
          value={value.ttdpMa}
          onChange={(ttdpMa) => onChange({ ...value, ttdpMa })}
          items={duyetItems}
          disabled={boLocLoading && !boLoc}
        />
        <AdminPhongStatusChips
          id={`${id}-hoat-dong`}
          label={`Trạng thái hoạt động ${
            boLoc?.ngay ? `(${formatNgay(boLoc.ngay)})` : "(hôm nay)"
          }`}
          value={value.ttpMa}
          onChange={(ttpMa) => onChange({ ...value, ttpMa })}
          items={hoatDongItems}
          disabled={boLocLoading && !boLoc}
        />
        {hoatDongTrong && (
          <p className="text-label-sm italic text-outline">
            Bảng trạng thái hoạt động chưa có dữ liệu; chọn trạng thái sẽ ra danh sách rỗng.
          </p>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <FilterSelect
          id={`${id}-danh-muc`}
          label="Danh mục phòng"
          value={value.dmpMa}
          onChange={(dmpMa) => onChange({ ...value, dmpMa })}
          options={danhMucOptions}
          placeholder="Tất cả danh mục"
        />
        <FilterSelect
          id={`${id}-loai-phong`}
          label="Loại phòng sàn"
          value={value.lpMa}
          onChange={(lpMa) => onChange({ ...value, lpMa })}
          options={loaiPhongOptions}
          placeholder="Tất cả loại phòng"
        />
        <FilterSelect
          id={`${id}-dai-dien`}
          label="Phòng đại diện"
          value={value.daiDien}
          onChange={(daiDien) => onChange({ ...value, daiDien })}
          options={DAI_DIEN_OPTIONS}
          placeholder="Tất cả phòng"
        />
      </div>

      {hasFilter && (
        <p className="mt-3 text-label-sm text-on-surface-variant">
          Đang lọc: {activeLabels.join(" · ")}
        </p>
      )}
    </section>
  );
};

export default AdminPhongFilters;
