import CatalogCrud from "../../components/common/Crud/CatalogCrud";
import { trangThaiDonService } from "../../services/san/trangThaiDonService";

const columns = [
  {
    key: "ttd_ma",
    label: "Mã",
    width: "w-28",
    render: (item) => (
      <span className="font-mono font-semibold text-primary">{item.ttd_ma}</span>
    ),
  },
  {
    key: "ttd_ten",
    label: "Tên trạng thái",
    render: (item) => (
      <span className="font-semibold text-on-surface">{item.ttd_ten}</span>
    ),
  },
  {
    key: "ttd_mota",
    label: "Mô tả",
    render: (item) =>
      item.ttd_mota || <span className="text-sm italic text-outline">Trống</span>,
  },
];

const fields = [
  {
    name: "ttd_ten",
    label: "Tên trạng thái",
    required: true,
    maxLength: 50,
    placeholder: "Ví dụ: Đã thanh toán",
  },
  {
    name: "ttd_mota",
    label: "Mô tả",
    type: "textarea",
    rows: 3,
    placeholder: "Mô tả ngắn (không bắt buộc)",
  },
];

const TrangThaiDonCRUD = () => (
  <CatalogCrud
    title="Quản lý Trạng thái đơn"
    subtitle="Danh mục trạng thái dùng cho hóa đơn khách sạn, nhà hàng và khu du lịch."
    entityLabel="trạng thái đơn"
    service={trangThaiDonService}
    columns={columns}
    fields={fields}
    keyField="ttd_ma"
    nameField="ttd_ten"
    emptyForm={{ ttd_ten: "", ttd_mota: "" }}
    emptyText="Chưa có trạng thái đơn nào."
    searchPlaceholder="Tìm theo mã hoặc tên trạng thái..."
  />
);

export default TrangThaiDonCRUD;
