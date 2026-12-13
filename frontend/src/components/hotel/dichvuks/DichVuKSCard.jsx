// src/components/hotel/dichvuks/DichVuKSCard.jsx
import ImageThumb from "../../common/ImageThumb";

/**
 * Thẻ một dịch vụ trong panel phải: ảnh chính (thiếu ảnh ⇒ chữ viết tắt của tên),
 * tên, ngành, khu. Bấm thẻ ⇒ mở drawer Sửa. Không gọi API (FE-AR-01..03).
 */
const DichVuKSCard = ({ item, onOpen, onEdit, onDelete }) => {
  return (
    <div
      onClick={() => onOpen(item)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(item);
        }
      }}
      role="button"
      tabIndex={0}
      className="group relative flex min-h-[168px] cursor-pointer flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-blue-500/50 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500/30"
    >
      <div className="min-w-0 space-y-2">
        <ImageThumb
          src={item.anh_chinh || item.dmdvks_icon}
          name={item.dvks_ten}
          alt={item.dvks_ten}
          className="h-24 w-full object-cover"
          imgClassName="bg-slate-100 object-cover"
          textClassName="text-xl"
        />
        <h4 className="line-clamp-2 text-base font-bold text-slate-800" title={item.dvks_ten}>
          {item.dvks_ten}
        </h4>
        <p className="line-clamp-1 text-xs text-slate-500">{item.ndv_ten || "Chưa chọn ngành"}</p>
        <p className="line-clamp-1 text-xs text-slate-500" title={item.khu_ten || ""}>
          {item.khu_ten || "Chưa có khu phục vụ"}
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <span className="flex items-center gap-1 text-xs font-semibold text-blue-600 group-hover:underline">
          Xem chi tiết
          <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
        </span>
      </div>

      <div className="absolute right-2 top-2 flex items-center gap-1 rounded-md border border-slate-100 bg-white/90 p-1 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus:opacity-100">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onEdit(item);
          }}
          className="rounded-md p-1.5 text-slate-500 transition hover:text-blue-600"
          title="Sửa dịch vụ"
        >
          <span className="material-symbols-outlined text-[16px]">edit</span>
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onDelete(item);
          }}
          className="rounded-md p-1.5 text-slate-500 transition hover:text-red-500"
          title="Xóa dịch vụ"
        >
          <span className="material-symbols-outlined text-[16px]">delete</span>
        </button>
      </div>
    </div>
  );
};

export default DichVuKSCard;
