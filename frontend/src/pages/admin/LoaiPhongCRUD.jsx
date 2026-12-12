import { useState } from "react";
import CatalogCrud from "../../components/common/Crud/CatalogCrud";
import LocationHotelFilter from "../../components/san/LocationHotelFilter";
import { loaiPhongService } from "../../services/san/loaiPhongService";

const columns = [
  {
    key: "lp_ma",
    label: "Mã",
    width: "w-28",
    render: (item) => (
      <span className="font-mono font-semibold text-primary">{item.lp_ma}</span>
    ),
  },
  {
    key: "lp_ten",
    label: "Tên loại phòng",
    render: (item) => (
      <span className="font-semibold text-on-surface">{item.lp_ten}</span>
    ),
  },
  {
    key: "lp_mota",
    label: "Mô tả",
    render: (item) =>
      item.lp_mota || <span className="text-sm italic text-outline">Trống</span>,
  },
];

const fields = [
  {
    name: "lp_ten",
    label: "Tên loại phòng",
    required: true,
    maxLength: 50,
    placeholder: "Ví dụ: Deluxe Room",
  },
  {
    name: "lp_mota",
    label: "Mô tả",
    type: "textarea",
    rows: 3,
    placeholder: "Mô tả ngắn (không bắt buộc)",
  },
];

const EMPTY_FILTER = { th_ma: "", xa_ma: "", ks_ma: "" };

const LoaiPhongCRUD = () => {
  const [filters, setFilters] = useState(EMPTY_FILTER);

  return (
    <CatalogCrud
      title="Quản lý Loại phòng"
      subtitle="Danh mục loại phòng dùng khi tạo phòng cho khách sạn."
      entityLabel="loại phòng"
      service={loaiPhongService}
      columns={columns}
      fields={fields}
      keyField="lp_ma"
      nameField="lp_ten"
      emptyForm={{ lp_ten: "", lp_mota: "" }}
      emptyText={
        filters.th_ma || filters.xa_ma || filters.ks_ma
          ? "Không có loại phòng nào đang được dùng trong khu vực đã chọn."
          : "Chưa có loại phòng nào."
      }
      searchPlaceholder="Tìm theo mã hoặc tên loại phòng..."
      filters={filters}
      filterPanel={<LocationHotelFilter value={filters} onChange={setFilters} />}
    />
  );
};

export default LoaiPhongCRUD;
