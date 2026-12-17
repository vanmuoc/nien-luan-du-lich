// src/components/hotel/phong/PhongCard.jsx
import { getStatusStyle } from "./phongShared";
import { floorLabel, formatDienTich } from "./phongText";
import { soPhongRieng } from "../../../utils/nhanPhong";

/**
 * Thẻ một phòng trong lưới "Quản lý tất cả phòng" (UC-KS-PHONG-02).
 * Chỉ hiển thị + phát callback; không gọi API, không đọc localStorage.
 */
const PhongCard = ({
  phong,
  isChild = false,
  groupLabel = null,
  isSelected = false,
  scopeKhuMa = "",
  scopeTangStt = "",
  onToggle,
  onOpen,
}) => {
  // Nhóm luôn được API trả trọn (`gomNhom`) nên chỉ còn trường hợp đại diện
  // thuộc khu/tầng khác phạm vi đang xem; cùng phạm vi thì không gắn nhãn
  // (UC-KS-PHONG-02 §3).
  const khacKhu = Boolean(scopeKhuMa && phong.khu_ma && phong.khu_ma !== scopeKhuMa);
  const khacTang = Boolean(
    scopeTangStt && phong.tang_stt && phong.tang_stt !== scopeTangStt,
  );
  const ngoaiPhamVi = Boolean(phong.is_dai_dien) && (khacKhu || khacTang);
  const nhanNgoaiPhamVi = [
    khacKhu ? phong.khu_ten : "",
    khacTang ? floorLabel(phong.tang_ten) : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className={`flex flex-col justify-between overflow-hidden rounded-2xl border p-5 shadow-sm transition-all group relative
        ${isSelected ? "border-blue-500 ring-2 ring-blue-500/20" : "border-slate-200 hover:shadow-md"}
        ${isChild ? "border-dashed border-slate-300 bg-slate-50/60" : "bg-white"}
      `}
    >
      {isSelected && (
        <div className="absolute left-0 top-0 h-1 w-full bg-blue-500" />
      )}

      <div className="pl-2">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {isChild ? (
              <div
                className="mt-1 h-5 w-5"
                title="Phòng vật lý thuộc phòng đại diện, không thể chọn"
              >
                <span className="material-symbols-outlined text-[20px] text-slate-300">
                  lock
                </span>
              </div>
            ) : (
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => onToggle(phong.phong_ma)}
                className="mt-1 h-5 w-5 cursor-pointer accent-blue-500"
                aria-label={`Chọn phòng ${phong.phong_ten}`}
              />
            )}

            <div className="min-w-0 flex-1">
              <h3
                className={`break-words text-lg font-bold leading-snug ${isChild ? "text-slate-600" : "text-slate-800"}`}
                title={phong.phong_ten}
              >
                {phong.phong_ten}
              </h3>
              <p className="mt-0.5 break-words font-mono text-xs text-slate-500">
                {phong.phong_ma}
                {soPhongRieng(phong) ? ` · Số phòng ${soPhongRieng(phong)}` : ""}
              </p>
            </div>
          </div>

          {phong.dmp_ten && (
            <div className="order-last basis-full">
              <span
                className="inline-block max-w-full whitespace-normal break-words rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase text-slate-600"
                title={phong.dmp_ten}
              >
                {phong.dmp_ten}
              </span>
            </div>
          )}
        </div>

        <div className="mb-3 flex flex-wrap gap-2">
          {phong.is_dai_dien && (
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-700">
              <span className="material-symbols-outlined text-[14px]">
                stars
              </span>
              Đại diện nhóm
            </span>
          )}
          {isChild && (
            <span className="inline-flex max-w-full items-start gap-1 rounded-full bg-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700">
              <span className="material-symbols-outlined shrink-0 text-[14px]">
                subdirectory_arrow_right
              </span>
              <span className="min-w-0 break-words">
                Thuộc: {groupLabel || "Nhóm"}
              </span>
            </span>
          )}
          {ngoaiPhamVi && (
            <span className="inline-flex max-w-full items-start gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
              <span className="material-symbols-outlined shrink-0 text-[14px]">
                push_pin
              </span>
              <span className="min-w-0 break-words">
                Đại diện ở {nhanNgoaiPhamVi}
              </span>
            </span>
          )}
          {!phong.dai_dien_ma && !phong.is_dai_dien && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
              <span className="material-symbols-outlined text-[14px]">
                meeting_room
              </span>
              Phòng độc lập
            </span>
          )}
        </div>

        <div className="mb-4 space-y-2 text-sm text-slate-600">
          <p className="flex items-start gap-2">
            <span className="material-symbols-outlined shrink-0 text-[16px] text-slate-400">
              domain
            </span>
            <span className="min-w-0 break-words">{phong.khu_ten}</span>
          </p>
          <p className="flex items-start gap-2">
            <span className="material-symbols-outlined shrink-0 text-[16px] text-slate-400">
              layers
            </span>
            <span className="min-w-0 break-words">
              {floorLabel(phong.tang_ten)}
            </span>
          </p>
          {formatDienTich(phong.phong_dientich) && (
            <p className="flex items-start gap-2">
              <span className="material-symbols-outlined shrink-0 text-[16px] text-slate-400">
                square_foot
              </span>
              <span className="min-w-0 break-words">
                {formatDienTich(phong.phong_dientich)}
              </span>
            </p>
          )}
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-100 pl-2 pt-4">
        <span
          className={`min-w-0 break-words rounded-full px-2.5 py-1 text-[11px] font-semibold ${getStatusStyle(phong.ttdp_ma).badge}`}
          title={phong.ttdp_ten || "Chưa duyệt"}
        >
          {phong.ttdp_ten || "Chưa duyệt"}
        </span>
        <button
          type="button"
          onClick={() => onOpen(phong)}
          className="flex shrink-0 items-center gap-1 text-sm font-semibold text-blue-600 opacity-80 hover:underline group-hover:opacity-100"
        >
          Chi tiết{" "}
          <span className="material-symbols-outlined text-[16px]">
            arrow_forward
          </span>
        </button>
      </div>
    </div>
  );
};

export default PhongCard;
