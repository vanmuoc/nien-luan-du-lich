import CatalogCrud from "../../components/common/Crud/CatalogCrud";
import { loaiDichVuKSService } from "../../services/san/loaiDichVuKSService";

const columns = [
  {
    key: "ldvks_ma",
    label: "Mã",
    width: "w-32",
    render: (item) => (
      <span className="font-mono font-semibold text-primary">{item.ldvks_ma}</span>
    ),
  },
  {
    key: "ldvks_ten",
    label: "Tên loại dịch vụ",
    render: (item) => (
      <span className="font-semibold text-on-surface">{item.ldvks_ten}</span>
    ),
  },
  {
    key: "ldvks_mota",
    label: "Mô tả",
    render: (item) =>
      item.ldvks_mota || <span className="text-sm italic text-outline">Trống</span>,
  },
];

const fields = [
  {
    name: "ldvks_ten",
    label: "Tên loại dịch vụ",
    required: true,
    maxLength: 50,
    placeholder: "Ví dụ: Dịch vụ ăn uống",
  },
  {
    name: "ldvks_mota",
    label: "Mô tả",
    type: "textarea",
    rows: 3,
    placeholder: "Mô tả ngắn (không bắt buộc)",
  },
];

const LoaiDichVuKSCRUD = () => (
  <CatalogCrud
    title="Quản lý Loại dịch vụ khách sạn"
    subtitle="Danh mục nhóm dịch vụ khách sạn cung cấp cho khách."
    entityLabel="loại dịch vụ"
    service={loaiDichVuKSService}
    columns={columns}
    fields={fields}
    keyField="ldvks_ma"
    nameField="ldvks_ten"
    emptyForm={{ ldvks_ten: "", ldvks_mota: "" }}
    emptyText="Chưa có loại dịch vụ nào."
    searchPlaceholder="Tìm theo mã hoặc tên loại dịch vụ..."
  />
);

export default LoaiDichVuKSCRUD;
