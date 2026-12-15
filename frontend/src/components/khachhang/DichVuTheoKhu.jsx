// src/components/khachhang/DichVuTheoKhu.jsx
import { assetUrl } from "../../config/assets";
import { fmtTimeShort, formatVnd } from "../hotel/phong/phongShared";

/**
 * Dịch vụ mà khu của phòng cung cấp — chỉ để xem (UC-KH-PHONG-02).
 * Component chỉ nhận props, không gọi API (FE-CP-01); cha truyền `khu` + `dichVu`.
 */
const DichVuTheoKhu = ({ khu = null, dichVu = [] }) => (
  <section aria-labelledby="dich-vu-heading" className="space-y-3">
    <div className="flex flex-wrap items-baseline justify-between gap-1">
      <h2 id="dich-vu-heading" className="text-lg font-semibold text-on-surface">
        Dịch vụ của khu
      </h2>
      {khu?.khu_ten && (
        <span className="text-sm text-on-surface-variant">{khu.khu_ten}</span>
      )}
    </div>

    {dichVu.length ? (
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
        {dichVu.map((item) => {
          const anh = assetUrl(item.anh_chinh) || assetUrl(item.dmdvks_icon);
          const gioPhucVu =
            item.gio_bat_dau && item.gio_ket_thuc
              ? `${fmtTimeShort(item.gio_bat_dau)} – ${fmtTimeShort(item.gio_ket_thuc)}`
              : "";

          return (
            <li
              key={item.dvks_ma}
              className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-outline-variant/60 bg-surface-container-lowest"
            >
              {anh && (
                <img
                  src={anh}
                  alt=""
                  loading="lazy"
                  className="aspect-video w-full bg-surface-container-low object-contain"
                />
              )}

              <div className="flex min-w-0 flex-1 flex-col gap-1 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="min-w-0 break-words font-semibold text-on-surface">
                    {item.dvks_ten}
                  </p>
                  {item.dmdvks_ten && (
                    <span className="rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
                      {item.dmdvks_ten}
                    </span>
                  )}
                </div>

                {item.dvks_mota && (
                  <p className="line-clamp-3 break-words text-sm text-on-surface-variant">
                    {item.dvks_mota}
                  </p>
                )}

                {(gioPhucVu || item.soluot_toi_da > 0) && (
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-outline">
                    {gioPhucVu && (
                      <span className="inline-flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">
                          schedule
                        </span>
                        {gioPhucVu}
                      </span>
                    )}
                    {item.soluot_toi_da > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">
                          groups
                        </span>
                        Tối đa {item.soluot_toi_da} lượt/ngày
                      </span>
                    )}
                  </p>
                )}

                <p className="mt-auto pt-1 text-sm font-semibold text-primary">
                  {item.gia === null || item.gia === undefined
                    ? "Chưa có giá"
                    : `${formatVnd(item.gia)} đ`}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    ) : (
      <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-3 py-4 text-sm text-on-surface-variant">
        Khu này chưa cập nhật dịch vụ.
      </p>
    )}
  </section>
);

export default DichVuTheoKhu;
