// src/components/khachhang/ChonSoLuongPhong.jsx
import { useMemo } from "react";
import { fmtTimeShort, formatVnd } from "../hotel/phong/phongShared";
import { dm, sapXepKhungGio, thuCuaNgay } from "./phongLichGia";
import {
  chuanHoaSoLuongPhong,
  conLaiCuaO,
  giaHopLe,
  khoaO,
  soLuongPhongToiDa,
} from "./datPhong";

/** Mặc định rỗng dùng chung - tránh tạo `Set` mới mỗi lần render. */
const EMPTY_SET = new Set();

/**
 * Khối **"Khung giờ đã chọn"** dưới bảng giá (UC-KH-DATPHONG-01/03, chốt 17/12/2026).
 *
 * - Mỗi dòng = một ô (ngày × khung giờ) khách đã bấm, kèm **tồn của ô** và nút `− n +`
 *   để chọn **số phòng** đặt trong cùng khung giờ (mặc định 1 khi bấm ô).
 * - Trần của nút `+` = `soLuongPhongToiDa` = `con_lai` BE trả (đã kẹp theo số phòng vật lý)
 *   ⇒ khách không chọn vượt tồn.
 * - **Chỉ nhận props** (FE-CP-01): không gọi API, không tự tính tổng — trang giữ state,
 *   `KhoiDatPhong` cộng tiền.
 * - Dòng tự xuống hàng trên màn hẹp (`flex-wrap`), không cuộn ngang (FE-RSP-02..18).
 *
 * @param {{lichGia?: Array, khungGio?: Array, daChon?: Set<string>,
 *   soLuongTheoO?: Record<string, number>,
 *   onDoiSoLuong?: (khoa:string, soLuong:number)=>void,
 *   onBoO?: (khoa:string)=>void}} props
 */
const ChonSoLuongPhong = ({
  lichGia = [],
  khungGio = [],
  daChon = EMPTY_SET,
  soLuongTheoO = {},
  onDoiSoLuong,
  onBoO,
}) => {
  // Cùng thứ tự cột với bảng giá (giờ nhận phòng tăng dần) để khách dò không lệch.
  const cotKhungGio = useMemo(() => sapXepKhungGio(khungGio), [khungGio]);

  const dong = useMemo(() => {
    const ds = [];

    for (const ngay of lichGia) {
      for (const kg of cotKhungGio) {
        const khoa = khoaO(ngay.ngay, kg.kg_ma);
        if (!daChon?.has?.(khoa)) continue;

        const muc = (ngay.mucGia || []).find((item) => item.kg_ma === kg.kg_ma);
        const toiDa = soLuongPhongToiDa(muc);
        const soLuong =
          chuanHoaSoLuongPhong(soLuongTheoO?.[khoa] ?? 1, toiDa) || 1;

        ds.push({
          khoa,
          ngay: ngay.ngay,
          thu: thuCuaNgay(ngay.ngay),
          kg,
          muc,
          toiDa,
          soLuong,
          gia: giaHopLe(muc?.gia),
        });
      }
    }
    return ds;
  }, [lichGia, cotKhungGio, daChon, soLuongTheoO]);

  if (!dong.length) return null;

  const tongPhong = dong.reduce((tong, item) => tong + item.soLuong, 0);

  return (
    <section
      aria-labelledby="da-chon-heading"
      className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-3 sm:p-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <h3 id="da-chon-heading" className="text-sm font-semibold text-on-surface">
          Khung giờ đã chọn
        </h3>
        <p className="text-xs text-on-surface-variant" aria-live="polite">
          {dong.length} khung giờ · {tongPhong} phòng
        </p>
      </div>

      <ul className="mt-1 divide-y divide-outline-variant/50">
        {dong.map((item) => {
          const conLai = conLaiCuaO(item.muc);
          const nhanNgay = dm(item.ngay);

          return (
            <li
              key={item.khoa}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-medium text-on-surface">
                  <span className="whitespace-nowrap">{nhanNgay}</span>
                  <span className="text-on-surface-variant"> · {item.thu}</span>
                  <span className="text-on-surface-variant"> · {item.kg.kg_ten}</span>
                </p>
                <p className="text-xs text-on-surface-variant">
                  {fmtTimeShort(item.kg.kg_checkin)} – {fmtTimeShort(item.kg.kg_checkout)}
                  {conLai !== null ? ` · còn ${conLai}` : ""}
                  {item.gia !== null ? ` · ${formatVnd(item.gia)} đ/phòng` : ""}
                </p>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onDoiSoLuong?.(item.khoa, item.soLuong - 1)}
                  disabled={item.soLuong <= 1}
                  aria-label={`Giảm số phòng ${item.kg.kg_ten} ngày ${nhanNgay}`}
                  title={item.soLuong <= 1 ? "Dùng nút bỏ để xoá khung giờ này" : "Giảm 1 phòng"}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition hover:bg-surface-container-lowest focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span className="material-symbols-outlined text-[18px]">remove</span>
                </button>

                <span
                  aria-live="polite"
                  aria-label={`Số phòng ${item.kg.kg_ten} ngày ${nhanNgay}`}
                  className="min-w-[2rem] text-center text-sm font-semibold tabular-nums text-on-surface"
                >
                  {item.soLuong}
                </span>

                <button
                  type="button"
                  onClick={() => onDoiSoLuong?.(item.khoa, item.soLuong + 1)}
                  disabled={item.soLuong >= item.toiDa}
                  aria-label={`Tăng số phòng ${item.kg.kg_ten} ngày ${nhanNgay}`}
                  title={
                    item.soLuong >= item.toiDa
                      ? `Chỉ còn ${item.toiDa} phòng cho khung giờ này`
                      : "Thêm 1 phòng"
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition hover:bg-surface-container-lowest focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span className="material-symbols-outlined text-[18px]">add</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="min-w-[5.5rem] text-right text-sm font-semibold text-primary">
                  {item.gia === null ? "—" : `${formatVnd(item.gia * item.soLuong)} đ`}
                </span>
                <button
                  type="button"
                  onClick={() => onBoO?.(item.khoa)}
                  aria-label={`Bỏ khung giờ ${item.kg.kg_ten} ngày ${nhanNgay}`}
                  title="Bỏ khung giờ này"
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant transition hover:bg-surface-container-lowest hover:text-error focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-1 text-xs text-on-surface-variant">
        Số phòng tối đa của mỗi khung giờ là số phòng còn bán được của ô đó.
      </p>
    </section>
  );
};

export default ChonSoLuongPhong;
