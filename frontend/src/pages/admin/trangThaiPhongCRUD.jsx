import CatalogCrud from "../../components/common/Crud/CatalogCrud";
import { trangThaiPhongService } from "../../services/san/trangThaiPhongService";

const columns = [
  {
    key: "ttp_ma",
    label: "Mã",
    width: "w-28",
    render: (item) => (
      <span className="font-mono font-semibold text-primary">{item.ttp_ma}</span>
    ),
  },
  {
    key: "ttp_ten",
    label: "Tên trạng thái",
    render: (item) => (
      <span className="font-semibold text-on-surface">{item.ttp_ten}</span>
    ),
  },
];

const fields = [
  {
    name: "ttp_ten",
    label: "Tên trạng thái",
    required: true,
    maxLength: 50,
    placeholder: "Ví dụ: Đang dọn dẹp",
  },
];

const TrangThaiPhongCRUD = () => (
  <CatalogCrud
    title="Quản lý Trạng thái phòng"
    subtitle="Danh mục trạng thái hiển thị trên sơ đồ phòng."
    entityLabel="trạng thái phòng"
    service={trangThaiPhongService}
    columns={columns}
    fields={fields}
    keyField="ttp_ma"
    nameField="ttp_ten"
    emptyForm={{ ttp_ten: "" }}
    emptyText="Chưa có trạng thái phòng nào."
    searchPlaceholder="Tìm theo mã hoặc tên trạng thái..."
  />
);

export default TrangThaiPhongCRUD;
