import CatalogCrud from "../../components/common/Crud/CatalogCrud";
import { nganHangService } from "../../services/san/nganHangService";
import { assetUrl } from "../../config/assets";

const columns = [
  {
    key: "nhg_ma",
    label: "Mã ngân hàng",
    width: "w-32",
    render: (item) => (
      <span className="font-mono font-semibold text-primary">{item.nhg_ma}</span>
    ),
  },
  {
    key: "nhg_logo",
    label: "Logo",
    width: "w-24",
    align: "center",
    render: (item) =>
      item.nhg_logo ? (
        <img
          src={assetUrl(item.nhg_logo)}
          alt={`Logo ${item.nhg_ten}`}
          loading="lazy"
          className="mx-auto h-10 w-10 rounded bg-white object-contain"
        />
      ) : (
        <span className="text-sm italic text-outline">Trống</span>
      ),
  },
  {
    key: "nhg_ten",
    label: "Tên ngân hàng",
    render: (item) => (
      <span className="font-semibold text-on-surface">{item.nhg_ten}</span>
    ),
  },
];

const fields = [
  {
    name: "nhg_ten",
    label: "Tên ngân hàng",
    required: true,
    maxLength: 50,
    placeholder: "Ví dụ: Vietcombank",
  },
];

const NganHangCRUD = () => (
  <CatalogCrud
    title="Quản lý Ngân hàng"
    subtitle="Danh sách ngân hàng hỗ trợ thanh toán trong hệ thống."
    entityLabel="ngân hàng"
    service={nganHangService}
    columns={columns}
    fields={fields}
    keyField="nhg_ma"
    nameField="nhg_ten"
    emptyForm={{ nhg_ten: "" }}
    emptyText="Chưa có ngân hàng nào."
    searchPlaceholder="Tìm theo mã hoặc tên ngân hàng..."
    imageField={{
      currentKey: "nhg_logo",
      bodyKey: "logo",
      label: "Logo ngân hàng",
      hint: "JPG, PNG hoặc WEBP, tối đa 2MB.",
    }}
  />
);

export default NganHangCRUD;
