// src/components/khachhang/DichVuKhachSanCard.jsx
import { useMemo } from "react";
import { assetUrl } from "../../config/assets";
import { formatVnd } from "../hotel/phong/phongShared";
import { moTaGioPhucVu } from "./datPhong";
import { gomAnhDichVu } from "../../utils/anhDichVu";

/**
 * Thẻ một dịch vụ của khách sạn ở tab “Dịch vụ” (UC-KH-KHACHSAN-01 §5).
 *
 * Thẻ **chỉ hiển thị** — khách chưa đặt được dịch vụ ở màn này (đặt khi đặt phòng).
 * Component chỉ nhận props, không gọi API (FE-CP-01).
 *
 * @param {{dichVu:object, onXem?:(dichVu:object)=>void}} props
 */
const DichVuKhachSanCard = ({ dichVu, onXem }) => {
  const anhSach = useMemo(() => gomAnhDichVu(dichVu), [dichVu]);
  const anhChinh = anhSach[0]?.link ? assetUrl(anhSach[0].link) : "";
  const gio = moTaGioPhucVu(dichVu.gio_bat_dau, dichVu.gio_ket_thuc);
  const soLuot = Number(dichVu.soluot_toi_da) || 0;
  const gia = Number(dichVu.gia);

  const moChiTiet = () => onXem?.(dichVu);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest shadow-sm transition hover:border-primary/40 hover:shadow-md">
      <button
        type="button"
        onClick={moChiTiet}
        className="block text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        aria-label={`Xem chi tiết dịch vụ ${dichVu.dvks_ten || ""}`.trim()}
      >
        <div className="relative aspect-[16/10] w-full bg-surface-container-low">
          {anhChinh ? (
            <img
              src={anhChinh}
              alt={`Ảnh dịch vụ ${dichVu.dvks_ten || ""}`.trim()}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-outline">
              <span className="material-symbols-outlined text-4xl">room_service</span>
            </div>
          )}
          {anhSach.length > 1 ? (
            <span className="absolute right-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
              1 / {anhSach.length}
            </span>
          ) : null}
        </div>
      </button>

      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="text-[11px] font-medium uppercase tracking-wide text-primary">
          {dichVu.dmdvks_ten || "Dịch vụ"}
        </p>

        <h3 className="line-clamp-2 text-base font-semibold leading-snug text-on-surface">
          {dichVu.dvks_ten}
        </h3>

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-on-surface-variant">
          {gio ? (
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">schedule</span>
              {gio}
            </span>
          ) : null}
          {soLuot > 0 ? (
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">groups</span>
              {soLuot} lượt/ngày
            </span>
          ) : null}
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="min-w-0">
            <p className="text-[11px] text-outline">Giá</p>
            {Number.isFinite(gia) && gia > 0 ? (
              <p className="truncate text-lg font-bold text-primary">{formatVnd(gia)} đ</p>
            ) : (
              <p className="truncate text-sm font-medium text-outline">Chưa có giá</p>
            )}
          </div>

          <button
            type="button"
            onClick={moChiTiet}
            className="shrink-0 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-on-primary transition hover:bg-primary-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            Chi tiết
          </button>
        </div>
      </div>
    </article>
  );
};

export default DichVuKhachSanCard;
