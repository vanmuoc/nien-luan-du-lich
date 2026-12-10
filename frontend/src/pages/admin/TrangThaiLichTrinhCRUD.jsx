import CatalogCrud from "../../components/common/Crud/CatalogCrud";
import { trangThaiLichTrinhService } from "../../services/san/trangThaiLichTrinhService";
import { assetUrl } from "../../config/assets";

const columns = [
  {
    key: "ttlt_ma",
    label: "Mã",
    width: "w-28",
    render: (item) => (
      <span className="font-mono font-semibold text-primary">{item.ttlt_ma}</span>
    ),
  },
  {
    key: "ttlt_icon",
    label: "Icon",
    width: "w-20",
    align: "center",
    render: (item) =>
      item.ttlt_icon ? (
        <img
          src={assetUrl(item.ttlt_icon)}
          alt={`Icon ${item.ttlt_ten}`}
          loading="lazy"
          className="mx-auto h-8 w-8 object-contain"
        />
      ) : (
        <span className="text-sm italic text-outline">Trống</span>
      ),
  },
  {
    key: "ttlt_ten",
    label: "Tên trạng thái",
    render: (item) => (
      <span className="font-semibold text-on-surface">{item.ttlt_ten}</span>
    ),
  },
  {
    key: "ttlt_mota",
    label: "Mô tả",
    render: (item) =>
      item.ttlt_mota || <span className="text-sm italic text-outline">Trống</span>,
  },
];

const fields = [
  {
    name: "ttlt_ten",
    label: "Tên trạng thái",
    required: true,
    maxLength: 50,
    placeholder: "Ví dụ: Đang di chuyển",
  },
  {
    name: "ttlt_mota",
    label: "Mô tả",
    type: "textarea",
    rows: 3,
    placeholder: "Mô tả ngắn (không bắt buộc)",
  },
];

const TrangThaiLichTrinhCRUD = () => (
  <CatalogCrud
    title="Quản lý Trạng thái lịch trình"
    subtitle="Danh mục trạng thái dùng trong chi tiết lịch trình tour."
    entityLabel="trạng thái lịch trình"
    service={trangThaiLichTrinhService}
    columns={columns}
    fields={fields}
    keyField="ttlt_ma"
    nameField="ttlt_ten"
    emptyForm={{ ttlt_ten: "", ttlt_mota: "" }}
    emptyText="Chưa có trạng thái lịch trình nào."
    searchPlaceholder="Tìm theo mã hoặc tên trạng thái..."
    imageField={{
      currentKey: "ttlt_icon",
      bodyKey: "ttlt_icon",
      label: "Icon trạng thái",
      hint: "JPG, PNG hoặc WEBP, tối đa 2MB.",
    }}
  />
);

export default TrangThaiLichTrinhCRUD;
