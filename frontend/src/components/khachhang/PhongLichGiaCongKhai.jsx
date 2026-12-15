// src/components/khachhang/PhongLichGiaCongKhai.jsx
import { useMemo, useState } from "react";
import { formatVnd, fmtTimeShort } from "../hotel/phong/phongShared";
import { phutTrongNgay, sapXepKhungGio } from "./phongLichGia";

const THU = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

const pad = (n) => String(n).padStart(2, "0");

/** `YYYY-MM-DD` → `DD/MM`. */
const dm = (ngay) => `${ngay.slice(8, 10)}/${ngay.slice(5, 7)}`;

/** Thứ theo lịch địa phương, không qua UTC (tránh lệch 1 ngày). */
const thuCua = (ngay) => {
  const [year, month, day] = ngay.split("-").map(Number);
  return THU[new Date(year, month - 1, day).getDay()];
};

const homNay = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/** Khoá một ô: ngày + khung giờ. */
const khoaO = (ngay, kgMa) => `${ngay}|${kgMa}`;

/**
 * Lịch giá + chọn khung giờ (chuẩn bị cho chức năng đặt phòng).
 *
 * - Mỗi dòng là một ngày, mỗi cột là một khung giờ của khách sạn (UC-KH-PHONG-01 §5).
 * - Ô là nút chọn: khách chọn **nhiều ô, nhiều ngày**; ô đã chọn đổi màu + hiện dấu ✓.
 * - Ô của ngày/giờ đã qua bị khoá (mờ, không bấm được); ô chưa có giá cũng khoá.
 * - Giá vẫn hiện trong ô để khách thấy trước khi chọn; dưới bảng có dòng “Tạm tính”.
 * - **Chưa gọi API đặt phòng**: đây mới là phần chọn, chưa trừ tồn/khoá giờ.
 */
const PhongLichGiaCongKhai = ({ lichGia = [], khungGio = [] }) => {
  const [daChon, setDaChon] = useState(() => new Set());

  const ngayHomNay = homNay();
  const phutBayGio = useMemo(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }, []);

  /**
   * Cột khung giờ **luôn xếp từ nhỏ tới lớn** theo giờ nhận phòng — sắp lại ngay ở
   * giao diện để không phụ thuộc thứ tự API trả về (API cũng đã `ORDER BY kg_checkin`).
   * Quy tắc nằm trong `sapXepKhungGio` (component thuần, kiểm được bằng `node`).
   */
  const cotKhungGio = useMemo(() => sapXepKhungGio(khungGio), [khungGio]);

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

  const giaCua = (ngay, kgMa) => {
    const muc = (ngay.mucGia || []).find((item) => item.kg_ma === kgMa);
    return muc && muc.gia !== null && muc.gia !== undefined ? muc.gia : null;
  };

  const doiChon = (khoa) => {
    setDaChon((truoc) => {
      const sau = new Set(truoc);
      if (sau.has(khoa)) sau.delete(khoa);
      else sau.add(khoa);
      return sau;
    });
  };

  const tongTien = useMemo(() => {
    let tong = 0;
    for (const ngay of lichGia) {
      for (const kg of cotKhungGio) {
        if (!daChon.has(khoaO(ngay.ngay, kg.kg_ma))) continue;
        const gia = giaCua(ngay, kg.kg_ma);
        if (gia !== null) tong += Number(gia) || 0;
      }
    }
    return tong;
  }, [daChon, lichGia, cotKhungGio]);

  if (!khungGio.length) {
    return (
      <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-6 text-center text-sm text-on-surface-variant">
        Khách sạn chưa thiết lập khung giờ cho phòng này.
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

  const soDaChon = daChon.size;

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-2xl border border-outline-variant/70">
        <table className="w-full min-w-[640px] border-collapse text-center text-sm">
          <caption className="sr-only">
            Bảng giá theo khung giờ — bấm vào ô để chọn khung giờ muốn đặt
          </caption>
          <thead>
            <tr className="bg-surface-container-low text-on-surface">
              <th
                scope="col"
                className="sticky left-0 z-10 w-[1%] whitespace-nowrap border-b border-outline-variant/70 bg-surface-container-low px-2 py-2 text-left font-semibold"
              >
                Ngày
              </th>
              {cotKhungGio.map((kg) => (
                <th
                  key={kg.kg_ma}
                  scope="col"
                  className="border-b border-l border-outline-variant/50 px-2 py-2 font-semibold"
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
            {lichGia.map((ngay) => {
              const laHomNay = ngay.ngay === ngayHomNay;
              return (
                <tr
                  key={ngay.ngay}
                  className={laHomNay ? "bg-primary/5" : "odd:bg-surface-container-lowest"}
                >
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 w-[1%] whitespace-nowrap border-b border-outline-variant/40 px-2 py-2 text-left font-medium ${
                      laHomNay ? "bg-primary/5 text-primary" : "bg-surface-container-lowest"
                    }`}
                  >
                    <span className="block">{dm(ngay.ngay)}</span>
                    <span className="block text-xs font-normal text-on-surface-variant">
                      {laHomNay ? "Hôm nay" : thuCua(ngay.ngay)}
                    </span>
                  </th>

                  {cotKhungGio.map((kg) => {
                    const gia = giaCua(ngay, kg.kg_ma);
                    const khoa = khoaO(ngay.ngay, kg.kg_ma);
                    const chon = daChon.has(khoa);
                    const quaKhu = laOQuaKhu(ngay.ngay, kg);
                    const biKhoa = quaKhu || gia === null;
                    const nhan = `${dm(ngay.ngay)} · ${kg.kg_ten} (${fmtTimeShort(
                      kg.kg_checkin
                    )}–${fmtTimeShort(kg.kg_checkout)}) · ${
                      gia === null ? "chưa có giá" : `${formatVnd(gia)} đ`
                    }`;

                    return (
                      <td
                        key={kg.kg_ma}
                        className="border-b border-l border-outline-variant/40 p-0 align-middle"
                      >
                        <button
                          type="button"
                          onClick={() => doiChon(khoa)}
                          disabled={biKhoa}
                          aria-pressed={chon}
                          aria-label={`${nhan}${quaKhu ? " · đã qua" : ""}`}
                          title={
                            quaKhu
                              ? "Khung giờ đã qua"
                              : gia === null
                                ? "Khách sạn chưa đặt giá cho khung giờ này"
                                : nhan
                          }
                          className={`flex min-h-[3.5rem] w-full flex-col items-center justify-center gap-1 px-2 py-2 text-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
                            chon
                              ? "bg-primary/10 text-primary ring-2 ring-inset ring-primary"
                              : biKhoa
                                ? "cursor-not-allowed text-outline"
                                : "text-on-surface hover:bg-primary/5"
                          }`}
                        >
                          {gia === null ? (
                            <span className="text-xs text-outline">Chưa có giá</span>
                          ) : (
                            <span className="text-sm font-semibold text-primary">
                              {formatVnd(gia)} đ
                            </span>
                          )}
                          <span
                            className={`material-symbols-outlined text-[18px] ${
                              chon ? "text-primary" : "text-outline-variant"
                            }`}
                          >
                            {chon ? "check_circle" : quaKhu ? "block" : "add_circle"}
                          </span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Tổng hợp lựa chọn — chỗ sẽ nối API đặt phòng sau này */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-outline-variant/70 bg-surface-container-low px-3 py-2 sm:px-4">
        {soDaChon ? (
          <>
            <p className="text-sm text-on-surface">
              Đã chọn <span className="font-semibold text-primary">{soDaChon}</span> khung giờ
            </p>
            <div className="flex items-center gap-3">
              <p className="text-sm text-on-surface-variant">
                Tạm tính{" "}
                <span className="text-base font-bold text-primary">{formatVnd(tongTien)} đ</span>
              </p>
              <button
                type="button"
                onClick={() => setDaChon(new Set())}
                className="rounded-lg px-2 py-1 text-xs font-medium text-on-surface-variant underline decoration-dotted hover:text-primary"
              >
                Bỏ chọn
              </button>
            </div>
          </>
        ) : (
          <p className="text-sm text-on-surface-variant">
            Bấm vào ô giá để chọn khung giờ — chọn được nhiều ngày, nhiều khung giờ.
          </p>
        )}
      </div>
    </div>
  );
};

export default PhongLichGiaCongKhai;
