// src/components/khachhang/TienNghiPhongCongKhai.jsx
import { assetUrl } from "../../config/assets";
import { iconForTienNghi } from "../hotel/phong/phongShared";

/**
 * Khối **Tiện nghi** của trang chi tiết phòng công khai (UC-KH-PHONG-01).
 *
 * - Tiện nghi **có ảnh**: mỗi tiện nghi một thẻ, hiện tên + mô tả và **tất cả** ảnh trong
 *   `anh_list` (khung 16:10, `object-contain` giữ đúng tỉ lệ, không cắt mép).
 * - Tiện nghi **không có ảnh**: gom thành **chip** icon + tên xếp ngang (mô tả để trong
 *   `title` + `sr-only`) nên không còn mỗi mục chiếm một dòng như trước.
 * - Component chỉ nhận props, không gọi API (FE-AR-01..03).
 */

const chuanHoaAnh = (item) =>
  (Array.isArray(item.anh_list) ? item.anh_list : [])
    .map((anh, idx) => ({
      key: anh.pha_ma || `${item.tn_ma}-${idx}`,
      src: assetUrl(anh.link),
      mota: anh.mota || null,
      anhchinh: Boolean(anh.anhchinh),
    }))
    .filter((anh) => anh.src);

/** Thẻ tiện nghi có ảnh: tên + mô tả + lưới toàn bộ ảnh. */
const TheTienNghiCoAnh = ({ item, danhSachAnh }) => (
  <li className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-3 text-sm text-on-surface sm:p-4">
    <div className="flex items-start gap-2">
      <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
        {iconForTienNghi(item.tn_ten)}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="break-words text-base font-semibold">{item.tn_ten}</h3>
        {item.tn_mota && (
          <p className="break-words text-[13px] text-outline">{item.tn_mota}</p>
        )}
      </div>
      {danhSachAnh.length > 1 && (
        <span className="shrink-0 rounded-full bg-surface-container-low px-2 py-0.5 text-xs text-on-surface-variant">
          {danhSachAnh.length} ảnh
        </span>
      )}
    </div>

    <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 2xl:grid-cols-3">
      {danhSachAnh.map((anh, idx) => (
        <li key={anh.key} className="min-w-0">
          <a
            href={anh.src}
            target="_blank"
            rel="noopener noreferrer"
            title={`Xem ảnh lớn: ${item.tn_ten}`}
            className="block overflow-hidden rounded-xl border border-outline-variant/50"
          >
            <img
              src={anh.src}
              alt={`${item.tn_ten} - ảnh ${idx + 1}`}
              loading="lazy"
              className="aspect-[16/10] w-full bg-surface-container-low object-contain"
            />
          </a>
          {anh.mota && <p className="mt-1 break-words text-xs text-outline">{anh.mota}</p>}
        </li>
      ))}
    </ul>
  </li>
);

/** Chip tiện nghi không có ảnh: icon + tên, mô tả nằm trong `title` và phần `sr-only`. */
const ChipTienNghi = ({ item }) => (
  <li className="max-w-full">
    <span
      title={item.tn_mota ? `${item.tn_ten} — ${item.tn_mota}` : item.tn_ten}
      className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-outline-variant/60 bg-surface-container-low px-3.5 py-1.5 text-sm text-on-surface"
    >
      <span
        className="material-symbols-outlined shrink-0 text-[18px] text-primary"
        aria-hidden="true"
      >
        {iconForTienNghi(item.tn_ten)}
      </span>
      <span className="min-w-0 truncate font-medium">{item.tn_ten}</span>
      {item.tn_mota && <span className="sr-only">: {item.tn_mota}</span>}
    </span>
  </li>
);

const TienNghiPhongCongKhai = ({ tienNghi = [] }) => {
  const coAnh = [];
  const khongAnh = [];

  for (const item of tienNghi) {
    const danhSachAnh = chuanHoaAnh(item);
    if (danhSachAnh.length) coAnh.push({ item, danhSachAnh });
    else khongAnh.push(item);
  }

  return (
    <div className="space-y-3">
      {coAnh.length > 0 && (
        <ul className="space-y-3">
          {coAnh.map(({ item, danhSachAnh }) => (
            <TheTienNghiCoAnh key={item.tn_ma} item={item} danhSachAnh={danhSachAnh} />
          ))}
        </ul>
      )}

      {khongAnh.length > 0 && (
        <div className="space-y-2">
          {coAnh.length > 0 && (
            <h3 className="text-[13px] font-semibold uppercase tracking-wide text-on-surface-variant">
              Tiện nghi khác ({khongAnh.length})
            </h3>
          )}
          <ul className="flex flex-wrap gap-2">
            {khongAnh.map((item) => (
              <ChipTienNghi key={item.tn_ma} item={item} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default TienNghiPhongCongKhai;
