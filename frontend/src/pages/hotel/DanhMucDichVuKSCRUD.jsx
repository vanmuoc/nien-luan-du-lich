// frontend/src/pages/hotel/DanhMucDichVuKSCRUD.jsx
import CatalogCrud from "../../components/common/Crud/CatalogCrud";
import { danhMucDichVuKSService } from "../../services/khachsan/danhMucDichVuKSService";
import { assetUrl } from "../../config/assets";

const columns = [
  {
    key: "dmdvks_ma",
    label: "Mã",
    width: "w-36",
    render: (item) => (
      <span className="font-mono font-bold text-primary">{item.dmdvks_ma}</span>
    ),
  },
  {
    key: "dmdvks_icon",
    label: "Icon",
    align: "center",
    width: "w-20",
    render: (item) => (
      <div className="mx-auto flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border border-outline-variant/50 bg-surface-container-low">
        {item.dmdvks_icon ? (
          <img
            src={assetUrl(item.dmdvks_icon)}
            alt={item.dmdvks_ten}
            loading="lazy"
            width="40"
            height="40"
            className="h-full w-full object-contain p-1"
          />
        ) : (
          <span className="material-symbols-outlined text-[22px] text-outline">
            room_service
          </span>
        )}
      </div>
    ),
  },
  {
    key: "dmdvks_ten",
    label: "Tên danh mục",
    render: (item) => (
      <span className="font-medium text-on-surface">{item.dmdvks_ten}</span>
    ),
  },
  {
    key: "dmdvks_danhgia",
    label: "Đánh giá",
    align: "center",
    width: "w-28",
    render: (item) =>
      item.dmdvks_danhgia != null ? (
        <span className="whitespace-nowrap font-semibold text-amber-500">
          ⭐ {item.dmdvks_danhgia}/5
        </span>
      ) : (
        <span className="text-xs italic text-outline">Chưa có</span>
      ),
  },
  {
    key: "dmdvks_mota",
    label: "Mô tả",
    render: (item) => (
      <span className="line-clamp-2 text-sm text-outline">
        {item.dmdvks_mota || "---"}
      </span>
    ),
  },
];

const fields = [
  {
    name: "dmdvks_ten",
    label: "Tên danh mục",
    required: true,
    maxLength: 50,
    placeholder: "VD: Dịch vụ ăn uống, Spa, Giặt ủi...",
  },
  {
    name: "dmdvks_mota",
    label: "Mô tả",
    type: "textarea",
    rows: 4,
    placeholder: "Mô tả chi tiết về danh mục dịch vụ...",
  },
];

const DanhMucDichVuKSCRUD = () => (
  <CatalogCrud
    title="Quản lý Danh Mục Dịch Vụ"
    subtitle="Các nhóm dịch vụ khách sạn cung cấp. Đánh giá sao được tính tự động."
    entityLabel="danh mục dịch vụ"
    service={danhMucDichVuKSService}
    columns={columns}
    fields={fields}
    keyField="dmdvks_ma"
    nameField="dmdvks_ten"
    emptyForm={{ dmdvks_ten: "", dmdvks_mota: "" }}
    imageField={{
      currentKey: "dmdvks_icon",
      bodyKey: "iconFile",
      label: "Icon danh mục",
      hint: "PNG, JPG, SVG hoặc WEBP (tối đa 2MB)",
    }}
    addButtonText="Thêm danh mục"
    searchPlaceholder="Tìm theo mã hoặc tên danh mục dịch vụ..."
    emptyText="Chưa có danh mục dịch vụ nào. Nhấn 'Thêm danh mục' để bắt đầu."
  />
);

export default DanhMucDichVuKSCRUD;
