// src/components/khachhang/PhongLichGiaCongKhai.jsx
import { Fragment, useMemo } from "react";
import { formatVnd, fmtTimeShort } from "../hotel/phong/phongShared";
import {
  dm,
  homNay,
  phutTrongNgay,
  sapXepKhungGio,
  thuCuaNgay,
  tuanCuaNgay,
} from "./phongLichGia";
import { daHetPhong, conLaiCuaO, khoaO, chuanHoaSoLuongPhong, soLuongPhongToiDa } from "./datPhong";

/** Mặc định rỗng dùng chung — tránh tạo `Set` mới mỗi lần render. */
const EMPTY_SET = new Set();

/** Hai cột nhãn cố định: “Ngày” + “Thứ”. */
const SO_COT_NHAN = 2;

/**
 * Bảng lịch giá + chọn khung giờ (UC-KH-PHONG-01 §5).
 *
 * - Mỗi dòng là một ngày, mỗi cột là một khung giờ **đã có giá** của khách sạn — khung chưa
 *   từng được đặt giá (BE đã lọc, xem `getKhungGioCoGia`) không hiện thành cột.
 * - Bảng cuộn **trong khung riêng** (`max-h-[65dvh]`, `overflow-auto`): hàng tiêu đề (tên +
 *   giờ từng khung) **ghim ở đầu** khi cuộn dọc, cột “Ngày” ghim trái khi cuộn ngang.
 * - **Ngày và thứ là hai cột riêng** (`15/12` | `Thứ ba`) để khách đọc nhanh; hết tuần có
 *   **dòng phân cách** (`Tuần 14/12 – 20/12`) nên không phải đếm thứ mới biết sang tuần mới.
 * - Mỗi ô là **nút chọn bo tròn 4 góc**; khách chọn **nhiều ô, nhiều ngày**. Mọi ô **chưa
 *   chọn** dùng **cùng một nền** (bỏ sọc chẵn/lẻ và nền `primary/5` của dòng hôm nay) — chỉ
 *   ô **đã chọn** đổi màu. Ô đã qua / chưa có giá vẫn khoá (chữ mờ, icon khoá).
 * - Ô **đã bán hết** (`mucGia[].con_lai = 0`, BE tính `trần thực tế - đã bán`) hiện nhãn
 *   **"Hết"**, gạch giá và khoá — khách không chọn được ô đã hết (UC-KH-DATPHONG-03).
 * - Mọi ô có giá đều ghi **`còn N`** ngay dưới giá (chốt 17/12/2026) để khách biết trước
 *   còn bao nhiêu phòng; ô khách chọn nhiều hơn 1 phòng có nhãn **`×N`** ở góc ô.
 * - Giá vẫn hiện trong ô để khách thấy trước khi chọn.
 *
 * Component **không tự giữ lựa chọn**: cha (`KhoiDatPhong`) truyền `daChon` + `onDoiChon`
 * để dòng tạm tính cộng được cả tiền phòng và tiền dịch vụ (UC-KH-DATPHONG-01).
 */
const PhongLichGiaCongKhai = ({
  lichGia = [],
  khungGio = [],
  daChon = EMPTY_SET,
  soLuongTheoO = {},
  onDoiChon,
}) => {
  const ngayHomNay = homNay();
  const phutBayGio = useMemo(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }, []);

  /**
   * Cột khung giờ **luôn xếp từ nhỏ tới lớn** theo giờ nhận phòng — sắp lại ngay ở
   * giao diện để không phụ thuộc thứ tự API trả về (API cũng đã `ORDER BY kg_checkin`).
   * Quy tắc nằm trong `sapXepKhungGio` (hàm thuần, kiểm được bằng `node`).
   */
  const cotKhungGio = useMemo(() => sapXepKhungGio(khungGio), [khungGio]);

  /** Mỗi ngày kèm thứ + tuần để vẽ dòng phân cách khi hết tuần. */
  const hangNgay = useMemo(
    () =>
      lichGia.map((ngay) => ({
        ...ngay,
        thu: thuCuaNgay(ngay.ngay),
        tuan: tuanCuaNgay(ngay.ngay),
        laHomNay: ngay.ngay === ngayHomNay,
      })),
    [lichGia, ngayHomNay]
  );

  /** Ô đã qua: ngày trước hôm nay, hoặc hôm nay mà giờ trả phòng đã qua. */
  const laOQuaKhu = (ngay, kg) => {
    if (ngay < ngayHomNay) return true;
    if (ngay > ngayHomNay) return false;
    const checkin = phutTrongNgay(kg.kg_checkin);
    const checkout = phutTrongNgay(kg.kg_checkout);
    // Khung giờ qua đêm (checkout <= checkin) thì hôm nay vẫn còn chọn được.
    if (checkout === null || checkin === null || checkout <= checkin) return false;
    return checkout <= phutBayGio;
  };

  /** Ô giá của (ngày, khung giờ) — trả **cả dòng** để đọc `gia` và `con_lai`. */
  const mucCua = (ngay, kgMa) => (ngay.mucGia || []).find((item) => item.kg_ma === kgMa) || null;

  const giaCua = (ngay, kgMa) => {
    const muc = mucCua(ngay, kgMa);
    return muc && muc.gia !== null && muc.gia !== undefined ? muc.gia : null;
  };

  if (!khungGio.length) {
    return (
      <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-6 text-center text-sm text-on-surface-variant">
        Khách sạn chưa đặt giá cho khung giờ nào của phòng này.
      </div>
    );
  }

  if (!lichGia.length) {
    return (
      <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-6 text-center text-sm text-on-surface-variant">
        Chưa có lịch giá cho khoảng ngày này.
      </div>
    );
  }

  return (
    // Khung cuộn riêng của bảng: ghim hàng khung giờ khi cuộn dọc, ghim cột “Ngày” khi cuộn ngang.
    <div
      className="max-h-[65dvh] overflow-auto rounded-2xl border border-outline-variant/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
      tabIndex={0}
      role="region"
      aria-label="Bảng giá theo khung giờ — cuộn để xem thêm ngày, khung giờ luôn ở đầu bảng"
    >
      <table className="w-full min-w-full border-collapse bg-surface-container-lowest text-center text-sm">
        <caption className="sr-only">
          Bảng giá theo khung giờ — mỗi dòng một ngày, bấm vào ô để chọn khung giờ muốn đặt
        </caption>
        <thead>
          <tr className="bg-surface-container-low text-on-surface">
            <th
              scope="col"
              className="sticky left-0 top-0 z-30 w-[1%] whitespace-nowrap border-b border-outline-variant/70 bg-surface-container-low px-3 py-2 text-left font-semibold"
            >
              Ngày
            </th>
            <th
              scope="col"
              className="sticky top-0 z-20 w-[1%] whitespace-nowrap border-b border-l border-outline-variant/50 bg-surface-container-low px-3 py-2 text-left font-semibold"
            >
              Thứ
            </th>
            {cotKhungGio.map((kg) => (
              <th
                key={kg.kg_ma}
                scope="col"
                className="sticky top-0 z-20 border-b border-l border-outline-variant/50 bg-surface-container-low px-2 py-2 font-semibold"
              >
                <span className="block">{kg.kg_ten}</span>
                <span className="block whitespace-nowrap text-xs font-normal text-on-surface-variant">
                  {fmtTimeShort(kg.kg_checkin)} – {fmtTimeShort(kg.kg_checkout)}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {hangNgay.map((ngay, chiSo) => {
            const moTuan =
              chiSo === 0 || ngay.tuan.batDau !== hangNgay[chiSo - 1].tuan.batDau;

            return (
              <Fragment key={ngay.ngay}>
                {moTuan && (
                  <tr>
                    <th
                      scope="colgroup"
                      colSpan={SO_COT_NHAN + cotKhungGio.length}
                      className="border-y border-outline-variant/60 bg-surface-container-low px-3 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant"
                    >
                      Tuần {dm(ngay.tuan.batDau)} – {dm(ngay.tuan.ketThuc)}
                    </th>
                  </tr>
                )}

                <tr>
                  <th
                    scope="row"
                    aria-current={ngay.laHomNay ? "date" : undefined}
                    className={`sticky left-0 z-10 w-[1%] whitespace-nowrap border-b border-outline-variant/40 bg-surface-container-lowest px-3 py-2 text-left font-medium ${
                      ngay.laHomNay ? "text-primary" : "text-on-surface"
                    }`}
                  >
                    {dm(ngay.ngay)}
                  </th>
                  <td
                    className={`w-[1%] whitespace-nowrap border-b border-l border-outline-variant/40 bg-surface-container-lowest px-3 py-2 text-left text-xs ${
                      ngay.laHomNay ? "text-primary" : "text-on-surface-variant"
                    }`}
                  >
                    <span className="block">{ngay.thu}</span>
                    {ngay.laHomNay && (
                      <span className="block font-semibold text-primary">hôm nay</span>
                    )}
                  </td>

                  {cotKhungGio.map((kg) => {
                    const muc = mucCua(ngay, kg.kg_ma);
                    const gia = giaCua(ngay, kg.kg_ma);
                    const conLai = conLaiCuaO(muc);
                    const hetCho = gia !== null && daHetPhong(muc);
                    const khoa = khoaO(ngay.ngay, kg.kg_ma);
                    const chon = daChon.has(khoa);
                    const soLuong = chon
                      ? chuanHoaSoLuongPhong(
                          soLuongTheoO?.[khoa] ?? 1,
                          soLuongPhongToiDa(muc)
                        ) || 1
                      : 1;
                    const quaKhu = laOQuaKhu(ngay.ngay, kg);
                    const biKhoa = quaKhu || gia === null || hetCho;
                    const nhan = `${dm(ngay.ngay)} · ${ngay.thu} · ${kg.kg_ten} (${fmtTimeShort(
                      kg.kg_checkin
                    )}–${fmtTimeShort(kg.kg_checkout)}) · ${
                      gia === null ? "chưa có giá" : `${formatVnd(gia)} đ`
                    }${conLai !== null ? ` · còn ${conLai} phòng` : ""}${
                      chon && soLuong > 1 ? ` · đã chọn ${soLuong} phòng` : ""
                    }${quaKhu ? " · đã qua" : ""}${hetCho ? " · đã hết phòng" : ""}`;

                    return (
                      <td
                        key={kg.kg_ma}
                        className="border-b border-l border-outline-variant/40 p-1 align-middle"
                      >
                        <button
                          type="button"
                          onClick={() => onDoiChon?.(khoa)}
                          disabled={biKhoa}
                          aria-pressed={chon}
                          aria-label={nhan}
                          title={
                            quaKhu
                              ? "Khung giờ đã qua"
                              : gia === null
                                ? "Khách sạn chưa đặt giá cho khung giờ này"
                                : hetCho
                                  ? "Đã hết phòng cho khung giờ này"
                                  : nhan
                          }
                          className={`relative flex min-h-[3.5rem] w-full flex-col items-center justify-center gap-0.5 rounded-xl border px-1.5 py-1.5 text-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
                            chon
                              ? "border-primary bg-primary/10 ring-2 ring-inset ring-primary"
                              : `bg-surface-container-lowest border-outline-variant/50 ${
                                  biKhoa
                                    ? "cursor-not-allowed text-outline"
                                    : "text-on-surface hover:border-primary/50 hover:bg-primary/5"
                                }`
                          }`}
                        >
                          {chon && soLuong > 1 && (
                            <span className="absolute right-1 top-1 rounded bg-primary px-1 text-[10px] font-bold leading-4 text-on-primary">
                              ×{soLuong}
                            </span>
                          )}

                          {gia === null ? (
                            <span className="text-xs text-outline">Chưa có giá</span>
                          ) : (
                            <span
                              className={`text-sm font-semibold ${
                                biKhoa ? "text-outline" : "text-primary"
                              } ${hetCho ? "line-through decoration-outline/70" : ""}`}
                            >
                              {formatVnd(gia)} đ
                            </span>
                          )}

                          {hetCho ? (
                            <span className="text-[11px] font-semibold uppercase text-outline">
                              Hết
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-0.5 text-[11px] leading-4 ${
                                chon
                                  ? "font-semibold text-primary"
                                  : biKhoa
                                    ? "text-outline"
                                    : "text-on-surface-variant"
                              }`}
                            >
                              {chon && (
                                <span className="material-symbols-outlined text-[13px]">
                                  check_circle
                                </span>
                              )}
                              {conLai === null ? "còn trống" : `còn ${conLai}`}
                            </span>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default PhongLichGiaCongKhai;
