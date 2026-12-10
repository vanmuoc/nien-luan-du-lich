import CatalogCrud from "../../components/common/Crud/CatalogCrud";
import { tienNghiService } from "../../services/san/tienNghiService";

const columns = [
  {
    key: "tn_ma",
    label: "Mã",
    width: "w-28",
    render: (item) => (
      <span className="font-mono font-semibold text-primary">{item.tn_ma}</span>
    ),
  },
  {
    key: "tn_ten",
    label: "Tên tiện nghi",
    render: (item) => (
      <span className="font-semibold text-on-surface">{item.tn_ten}</span>
    ),
  },
  {
    key: "tn_mota",
    label: "Mô tả",
    render: (item) =>
      item.tn_mota || <span className="text-sm italic text-outline">Trống</span>,
  },
];

const fields = [
  {
    name: "tn_ten",
    label: "Tên tiện nghi",
    required: true,
    maxLength: 50,
    placeholder: "Ví dụ: Điều hòa nhiệt độ",
  },
  {
    name: "tn_mota",
    label: "Mô tả",
    type: "textarea",
    rows: 3,
    placeholder: "Mô tả ngắn (không bắt buộc)",
  },
];

const TienNghiCRUD = () => (
  <CatalogCrud
    title="Quản lý Tiện nghi"
    subtitle="Danh mục tiện nghi dùng chung cho phòng và sảnh khách sạn."
    entityLabel="tiện nghi"
    service={tienNghiService}
    columns={columns}
    fields={fields}
    keyField="tn_ma"
    nameField="tn_ten"
    emptyForm={{ tn_ten: "", tn_mota: "" }}
    emptyText="Chưa có tiện nghi nào."
    searchPlaceholder="Tìm theo mã hoặc tên tiện nghi..."
  />
);

export default TienNghiCRUD;
