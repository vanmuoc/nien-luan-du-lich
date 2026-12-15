// src/components/khachhang/ChonDichVu.jsx
import { useState } from "react";
import { assetUrl } from "../../config/assets";
import { formatVnd } from "../hotel/phong/phongShared";
import { giaHopLe, moTaGioPhucVu, SO_LUONG_TOI_DA } from "./datPhong";
import ChiTietDichVuModal from "./ChiTietDichVuModal";

/**
 * Chọn dịch vụ của khu khi đặt phòng (UC-KH-DATPHONG-01).
 *
 * Component chỉ nhận props, không gọi API và không tự tính tổng (FE-CP-01);
 * trang (`ChiTietPhong`) giữ state số lượng, `KhoiDatPhong` cộng vào dòng tạm tính.
 *
 * - Dịch vụ **chưa có giá** (`gia = null`) ⇒ khoá checkbox, hiện “Chưa có giá”.
 * - Chọn xong hiện ô số lượng (− / số / +), mặc định **1**; giảm về 0 = bỏ chọn.
 * - **Bấm vào tên dịch vụ** ⇒ mở popup `ChiTietDichVuModal` xem toàn bộ thông tin
 *   (ảnh lớn, mô tả đầy đủ, giờ phục vụ, số lượt/ngày, khu, đơn giá). Popup chỉ là
 *   state hiển thị tại chỗ nên không ảnh hưởng lựa chọn; tên tách khỏi `<label>` để
 *   bấm tên **không** tick nhầm checkbox.
 * - Ảnh giữ đúng tỉ lệ gốc (`object-contain`), khung nhỏ cố định để lưới không nhảy.
 */
const ChonDichVu = ({ khu = null, dichVu = [], soLuongTheoMa = {}, onDoiSoLuong }) => {
  const [dangXem, setDangXem] = useState(null);

  const doi = (ma, soLuong) => {
    if (typeof onDoiSoLuong === "function") onDoiSoLuong(ma, soLuong);
  };

  const moPopup = (item) => setDangXem(item);
  const dongPopup = () => setDangXem(null);

  return (
    <section aria-labelledby="dich-vu-chon-heading" className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <h2
          id="dich-vu-chon-heading"
          className="text-lg font-semibold text-on-surface"
        >
          Dịch vụ chọn thêm
        </h2>
        {khu?.khu_ten && (
          <span className="text-xs text-on-surface-variant">{khu.khu_ten}</span>
        )}
      </div>
      <p className="text-xs text-on-surface-variant">
        Giá dịch vụ nhân theo số lượng bạn chọn; chưa gồm phụ thu và giảm giá. Bấm vào
        tên dịch vụ để xem đầy đủ thông tin.
      </p>

      {dichVu.length ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
          {dichVu.map((item) => {
            const gia = giaHopLe(item.gia);
            const soLuong = Math.min(
              Number(soLuongTheoMa?.[item.dvks_ma]) || 0,
              SO_LUONG_TOI_DA
            );
            const chon = soLuong > 0 && gia !== null;
            const anh = assetUrl(item.anh_chinh) || assetUrl(item.dmdvks_icon);
            const gioPhucVu = moTaGioPhucVu(item.gio_bat_dau, item.gio_ket_thuc);

            return (
              <li
                key={item.dvks_ma}
                className={`min-w-0 rounded-xl border p-3 transition ${
                  chon
                    ? "border-primary bg-primary/5 ring-1 ring-inset ring-primary"
                    : "border-outline-variant/60 bg-surface-container-lowest"
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Ô tick + ảnh: bấm để chọn/bỏ chọn (tên dịch vụ tách riêng bên dưới) */}
                  <label
                    className={`flex shrink-0 items-start gap-3 ${
                      gia === null ? "cursor-not-allowed" : "cursor-pointer"
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 shrink-0 rounded border-outline-variant text-primary focus:ring-2 focus:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
                      checked={chon}
                      disabled={gia === null}
                      onChange={(event) => doi(item.dvks_ma, event.target.checked ? 1 : 0)}
                      aria-label={
                        gia === null ? `${item.dvks_ten} chưa có giá` : `Chọn ${item.dvks_ten}`
                      }
                    />

                    {anh && (
                      <img
                        src={anh}
                        alt=""
                        loading="lazy"
                        className="h-16 w-24 rounded-lg border border-outline-variant/50 bg-surface-container-low object-contain"
                      />
                    )}
                  </label>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <button
                        type="button"
                        onClick={() => moPopup(item)}
                        title="Xem đầy đủ thông tin dịch vụ"
                        className="min-w-0 break-words text-left font-semibold text-on-surface underline decoration-outline-variant decoration-dotted underline-offset-4 transition hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {item.dvks_ten}
                      </button>
                      {item.dmdvks_ten && (
                        <span className="rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
                          {item.dmdvks_ten}
                        </span>
                      )}
                    </div>

                    {item.dvks_mota && (
                      <p className="mt-0.5 line-clamp-2 break-words text-xs text-on-surface-variant">
                        {item.dvks_mota}
                      </p>
                    )}

                    {(gioPhucVu || item.soluot_toi_da > 0) && (
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-outline">
                        {gioPhucVu && (
                          <span className="inline-flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px]">
                              schedule
                            </span>
                            {gioPhucVu}
                          </span>
                        )}
                        {item.soluot_toi_da > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px]">
                              groups
                            </span>
                            Tối đa {item.soluot_toi_da} lượt/ngày
                          </span>
                        )}
                      </p>
                    )}

                    <p
                      className={`mt-1 text-sm font-semibold ${
                        gia === null ? "text-outline" : "text-primary"
                      }`}
                    >
                      {gia === null ? "Chưa có giá" : `${formatVnd(gia)} đ`}
                    </p>
                  </div>
                </div>

                {chon && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/60 pt-2">
                    <span className="text-xs text-on-surface-variant">Số lượng</span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => doi(item.dvks_ma, soLuong - 1)}
                        aria-label={`Giảm số lượng ${item.dvks_ten}`}
                        title={soLuong === 1 ? "Bấm để bỏ chọn dịch vụ" : "Giảm số lượng"}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition hover:bg-surface-container-low focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <span className="material-symbols-outlined text-[18px]">remove</span>
                      </button>

                      <span
                        aria-live="polite"
                        className="min-w-[2.5rem] text-center text-sm font-semibold text-on-surface"
                      >
                        {soLuong}
                      </span>

                      <button
                        type="button"
                        onClick={() => doi(item.dvks_ma, soLuong + 1)}
                        disabled={soLuong >= SO_LUONG_TOI_DA}
                        aria-label={`Tăng số lượng ${item.dvks_ten}`}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition hover:bg-surface-container-low focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <span className="material-symbols-outlined text-[18px]">add</span>
                      </button>
                    </div>

                    <span className="text-sm font-semibold text-primary">
                      {formatVnd(soLuong * gia)} đ
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-3 py-4 text-sm text-on-surface-variant">
          Khu này chưa cập nhật dịch vụ.
        </p>
      )}

      <ChiTietDichVuModal
        dichVu={dangXem}
        khu={khu}
        soLuong={Math.min(Number(soLuongTheoMa?.[dangXem?.dvks_ma]) || 0, SO_LUONG_TOI_DA)}
        onDong={dongPopup}
        onDoiChon={doi}
      />
    </section>
  );
};

export default ChonDichVu;
