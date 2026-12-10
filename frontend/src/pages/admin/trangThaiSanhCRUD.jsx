import CatalogCrud from "../../components/common/Crud/CatalogCrud";
import { trangThaiSanhService } from "../../services/san/trangThaiSanhService";

const columns = [
  {
    key: "tts_ma",
    label: "Mã",
    width: "w-28",
    render: (item) => (
      <span className="font-mono font-semibold text-primary">{item.tts_ma}</span>
    ),
  },
  {
    key: "tts_ten",
    label: "Tên trạng thái",
    render: (item) => (
      <span className="font-semibold text-on-surface">{item.tts_ten}</span>
    ),
  },
  {
    key: "tts_mota",
    label: "Mô tả",
    render: (item) =>
      item.tts_mota || <span className="text-sm italic text-outline">Trống</span>,
  },
];

const fields = [
  {
    name: "tts_ten",
    label: "Tên trạng thái",
    required: true,
    maxLength: 50,
    placeholder: "Ví dụ: Đang sử dụng",
  },
  {
    name: "tts_mota",
    label: "Mô tả",
    type: "textarea",
    rows: 3,
    placeholder: "Mô tả ngắn (không bắt buộc)",
  },
];

const TrangThaiSanhCRUD = () => (
  <CatalogCrud
    title="Quản lý Trạng thái sảnh"
    subtitle="Danh mục trạng thái dùng khi theo dõi sảnh tiệc."
    entityLabel="trạng thái sảnh"
    service={trangThaiSanhService}
    columns={columns}
    fields={fields}
    keyField="tts_ma"
    nameField="tts_ten"
    emptyForm={{ tts_ten: "", tts_mota: "" }}
    emptyText="Chưa có trạng thái sảnh nào."
    searchPlaceholder="Tìm theo mã hoặc tên trạng thái..."
  />
);

export default TrangThaiSanhCRUD;
