// src/components/khachhang/PhongCard.jsx
import { Link } from "react-router-dom";
import { assetUrl } from "../../config/assets";
import { formatVnd } from "../hotel/phong/phongShared";

/**
 * Thẻ một phòng trong danh sách công khai (UC-KH-PHONG-01).
 * Component chỉ nhận props, không gọi API (FE-CP-01).
 */
const PhongCard = ({ phong }) => {
  const anh = assetUrl(phong.anh_chinh);
  const diaDiem = [phong.xa_ten, phong.th_ten].filter(Boolean).join(", ");

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest shadow-sm transition hover:border-primary/40 hover:shadow-md">
      <Link
        to={`/phong/${encodeURIComponent(phong.phong_ma)}`}
        className="block overflow-hidden bg-surface-container-high"
        tabIndex={-1}
        aria-hidden="true"
      >
        {anh ? (
          <img
            src={anh}
            alt={phong.phong_ten}
            loading="lazy"
            className="aspect-[16/10] w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex aspect-[16/10] w-full items-center justify-center text-outline">
            <span className="material-symbols-outlined text-4xl">image</span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="text-[11px] font-medium uppercase tracking-wide text-primary">
          {phong.lp_ten || phong.dmp_ten || "Phòng"}
        </p>

        <h3 className="line-clamp-2 text-base font-semibold leading-snug text-on-surface">
          <Link to={`/phong/${encodeURIComponent(phong.phong_ma)}`} className="hover:text-primary">
            {phong.phong_ten}
          </Link>
        </h3>

        <p className="flex items-center gap-1 text-sm text-on-surface-variant">
          <span className="material-symbols-outlined text-[16px]">apartment</span>
          <span className="line-clamp-1">{phong.ks_ten}</span>
        </p>

        {diaDiem && (
          <p className="flex items-center gap-1 text-xs text-outline">
            <span className="material-symbols-outlined text-[16px]">location_on</span>
            <span className="line-clamp-1">{diaDiem}</span>
          </p>
        )}

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-on-surface-variant">
          {phong.phong_succhua ? (
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">group</span>
              {phong.phong_succhua} khách
            </span>
          ) : null}
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px]">schedule</span>
            {phong.so_khung_gio} khung giờ
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="min-w-0">
            <p className="text-[11px] text-outline">Giá từ</p>
            {phong.gia_tu ? (
              <p className="truncate text-lg font-bold text-primary">
                {formatVnd(phong.gia_tu)} đ
              </p>
            ) : (
              <p className="truncate text-sm font-medium text-outline">Chưa có giá</p>
            )}
          </div>

          <Link
            to={`/phong/${encodeURIComponent(phong.phong_ma)}`}
            className="shrink-0 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-on-primary transition hover:bg-primary-container"
          >
            Xem chi tiết
          </Link>
        </div>
      </div>
    </article>
  );
};

export default PhongCard;
