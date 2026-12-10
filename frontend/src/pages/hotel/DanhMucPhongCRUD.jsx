// frontend/src/pages/hotel/DanhMucPhongCRUD.jsx
import CatalogCrud from "../../components/common/Crud/CatalogCrud";
import { danhMucPhongService } from "../../services/khachsan/danhMucPhongService";
import { assetUrl } from "../../config/assets";

const columns = [
  {
    key: "dmp_ma",
    label: "Mã",
    width: "w-32",
    render: (item) => (
      <span className="font-mono font-bold text-primary">{item.dmp_ma}</span>
    ),
  },
  {
    key: "dmp_icon",
    label: "Icon",
    align: "center",
    width: "w-20",
    render: (item) => (
      <div className="mx-auto flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border border-outline-variant/50 bg-surface-container-low">
        {item.dmp_icon ? (
          <img
            src={assetUrl(item.dmp_icon)}
            alt={item.dmp_ten}
            loading="lazy"
            width="40"
            height="40"
            className="h-full w-full object-contain p-1"
          />
        ) : (
          <span className="material-symbols-outlined text-[22px] text-outline">
            bed
          </span>
        )}
      </div>
    ),
  },
  {
    key: "dmp_ten",
    label: "Tên danh mục",
    render: (item) => (
      <span className="font-medium text-on-surface">{item.dmp_ten}</span>
    ),
  },
  {
    key: "dmp_danhgia",
    label: "Đánh giá",
    align: "center",
    width: "w-28",
    render: (item) =>
      item.dmp_danhgia != null ? (
        <span className="whitespace-nowrap font-semibold text-amber-500">
          ⭐ {item.dmp_danhgia}/5
        </span>
      ) : (
        <span className="text-xs italic text-outline">Chưa có</span>
      ),
  },
  {
    key: "dmp_mota",
    label: "Mô tả",
    render: (item) => (
      <span className="line-clamp-2 text-sm text-outline">
        {item.dmp_mota || "---"}
      </span>
    ),
  },
];

const fields = [
  {
    name: "dmp_ten",
    label: "Tên danh mục",
    required: true,
    maxLength: 50,
    placeholder: "VD: Phòng Standard, Phòng Deluxe, Suite...",
  },
  {
    name: "dmp_mota",
    label: "Mô tả",
    type: "textarea",
    rows: 4,
    placeholder: "Mô tả chi tiết về danh mục phòng...",
  },
];

const DanhMucPhongCRUD = () => (
  <CatalogCrud
    title="Quản lý Danh Mục Phòng"
    subtitle="Danh sách các danh mục phòng của khách sạn bạn. Đánh giá sao được tính tự động từ các phòng thực tế."
    entityLabel="danh mục phòng"
    service={danhMucPhongService}
    columns={columns}
    fields={fields}
    keyField="dmp_ma"
    nameField="dmp_ten"
    emptyForm={{ dmp_ten: "", dmp_mota: "" }}
    imageField={{
      currentKey: "dmp_icon",
      bodyKey: "iconFile",
      label: "Icon danh mục",
      hint: "PNG, JPG, SVG hoặc WEBP (tối đa 2MB)",
    }}
    addButtonText="Thêm danh mục"
    searchPlaceholder="Tìm theo mã hoặc tên danh mục phòng..."
    emptyText="Chưa có danh mục phòng nào. Nhấn 'Thêm danh mục' để bắt đầu."
  />
);

export default DanhMucPhongCRUD;
