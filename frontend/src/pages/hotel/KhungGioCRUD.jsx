// frontend/src/pages/hotel/KhungGioCRUD.jsx
import CatalogCrud from "../../components/common/Crud/CatalogCrud";
import { khungGioService } from "../../services/san/khungGioService";

const formatTime = (value) => (value ? String(value).slice(0, 5) : "");

const columns = [
  {
    key: "kg_ma",
    label: "Mã",
    width: "w-32",
    render: (item) => (
      <span className="font-mono font-bold text-primary">{item.kg_ma}</span>
    ),
  },
  {
    key: "kg_ten",
    label: "Tên khung giờ",
    render: (item) => (
      <span className="font-semibold text-on-surface">{item.kg_ten}</span>
    ),
  },
  {
    key: "kg_checkin",
    label: "Giờ check-in",
    align: "center",
    width: "w-32",
    render: (item) => formatTime(item.kg_checkin),
  },
  {
    key: "kg_checkout",
    label: "Giờ check-out",
    align: "center",
    width: "w-32",
    render: (item) => formatTime(item.kg_checkout),
  },
];

const fields = [
  {
    name: "kg_ten",
    label: "Tên khung giờ",
    required: true,
    maxLength: 50,
    placeholder: "VD: Qua đêm, Theo ngày...",
  },
  {
    name: "kg_checkin",
    label: "Giờ check-in",
    type: "time",
    required: true,
    help: "Nhỏ hơn giờ trả phòng là khung qua đêm (VD 18:00 → 06:00).",
  },
  {
    name: "kg_checkout",
    label: "Giờ check-out",
    type: "time",
    required: true,
    help: "Không được chồng lên khung giờ đang có, kể cả phần qua đêm — hệ thống sẽ báo khung giờ bị đè.",
  },
];

const KhungGioCRUD = () => (
  <CatalogCrud
    title="Quản lý Khung Giờ Thuê"
    subtitle="Thiết lập các khung giờ cho thuê phòng của khách sạn."
    entityLabel="khung giờ"
    service={khungGioService}
    columns={columns}
    fields={fields}
    keyField="kg_ma"
    nameField="kg_ten"
    emptyForm={{ kg_ten: "", kg_checkin: "", kg_checkout: "" }}
    addButtonText="Thêm khung giờ"
    searchPlaceholder="Tìm theo mã hoặc tên khung giờ..."
    emptyText="Chưa có khung giờ nào. Nhấn 'Thêm khung giờ' để bắt đầu."
  />
);

export default KhungGioCRUD;
