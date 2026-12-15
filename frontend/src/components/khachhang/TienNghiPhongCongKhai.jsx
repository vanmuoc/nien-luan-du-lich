// src/components/khachhang/TienNghiPhongCongKhai.jsx
import { iconForTienNghi } from "../hotel/phong/phongShared";

/**
 * Khối **Tiện nghi** của trang chi tiết phòng công khai (UC-KH-PHONG-01).
 *
 * Chốt 15/12/2026: khối này **chỉ hiện tên** tiện nghi (icon + tên), **không** hiện ảnh.
 * Ảnh của mọi tiện nghi đã được gom vào thư viện ảnh của phòng (`PhongGallery`); tiện nghi
 * **có ảnh** là một **nút** để thư viện ảnh đổi sang đúng bộ ảnh của tiện nghi đó (`onChon`),
 * bấm lại chip đang chọn thì bỏ lọc. Tiện nghi không có ảnh là chip tĩnh, không bấm được.
 *
 * Component chỉ nhận props, không gọi API (FE-AR-01..03).
 */

/** Số ảnh thật của một tiện nghi (bỏ phần tử rỗng do dòng `pha_link` trống). */
const demAnh = (item) =>
  (Array.isArray(item.anh_list) ? item.anh_list : []).filter((anh) => anh?.link).length;

const LOP_CHIP =
  "inline-flex max-w-full items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm";

const TienNghiPhongCongKhai = ({ tienNghi = [], dangChon = null, onChon }) => (
  <ul className="flex flex-wrap gap-2">
    {tienNghi.map((item) => {
      const soAnh = demAnh(item);
      const dangMo = dangChon === item.tn_ma;
      const nhan = item.tn_mota ? `${item.tn_ten} — ${item.tn_mota}` : item.tn_ten;

      const noiDung = (
        <>
          <span
            className="material-symbols-outlined shrink-0 text-[18px] text-primary"
            aria-hidden="true"
          >
            {iconForTienNghi(item.tn_ten)}
          </span>
          <span className="min-w-0 truncate font-medium">{item.tn_ten}</span>
        </>
      );

      // Có ảnh + có hàm xử lý ⇒ chip là nút để đổi bộ ảnh của thư viện phòng.
      if (soAnh > 0 && typeof onChon === "function") {
        return (
          <li key={item.tn_ma} className="max-w-full">
            <button
              type="button"
              onClick={() => onChon(item.tn_ma)}
              aria-pressed={dangMo}
              title={`${nhan} · ${soAnh} ảnh — bấm để xem ảnh`}
              className={`${LOP_CHIP} transition ${
                dangMo
                  ? "border-primary bg-primary/10 font-semibold text-primary"
                  : "border-outline-variant/60 bg-surface-container-low text-on-surface hover:border-primary/60 hover:bg-primary/5"
              }`}
            >
              {noiDung}
              <span
                className="material-symbols-outlined shrink-0 text-[16px] text-primary/70"
                aria-hidden="true"
              >
                photo_library
              </span>
              <span className="sr-only">: {soAnh} ảnh, bấm để xem ảnh tiện nghi này</span>
              {item.tn_mota && <span className="sr-only"> — {item.tn_mota}</span>}
            </button>
          </li>
        );
      }

      return (
        <li key={item.tn_ma} className="max-w-full">
          <span
            title={nhan}
            className={`${LOP_CHIP} border-outline-variant/60 bg-surface-container-low text-on-surface`}
          >
            {noiDung}
            {item.tn_mota && <span className="sr-only">: {item.tn_mota}</span>}
          </span>
        </li>
      );
    })}
  </ul>
);

export default TienNghiPhongCongKhai;
