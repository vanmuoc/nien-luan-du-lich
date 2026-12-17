// src/components/khachhang/DichVuKhachSanChiTiet.jsx
import { useMemo, useState } from "react";
import CenterModal from "../common/CenterModal";
import { assetUrl } from "../../config/assets";
import { formatVnd } from "../hotel/phong/phongShared";
import { moTaGioPhucVu } from "./datPhong";
import { gomAnhDichVu } from "../../utils/anhDichVu";

/**
 * Popup chi tiết một dịch vụ của khách sạn (UC-KH-KHACHSAN-01 §5).
 *
 * Nổi giữa vùng nội dung, cao theo nội dung, trần 80dvh (FE-RSP-22/23).
 * Chỉ xem — không đặt dịch vụ ở đây. Component chỉ nhận props, không gọi API.
 *
 * @param {{dichVu:object|null, onClose:()=>void}} props
 */
const DichVuKhachSanChiTiet = ({ dichVu, onClose }) => {
  const [dangXem, setDangXem] = useState(0);

  const anhSach = useMemo(() => gomAnhDichVu(dichVu || {}), [dichVu]);
  const viTri = anhSach.length ? Math.min(dangXem, anhSach.length - 1) : 0;
  const anh = anhSach[viTri];

  const gio = moTaGioPhucVu(dichVu?.gio_bat_dau, dichVu?.gio_ket_thuc);
  const soLuot = Number(dichVu?.soluot_toi_da) || 0;
  const gia = Number(dichVu?.gia);

  return (
    <CenterModal
      isOpen={Boolean(dichVu)}
      onClose={onClose}
      ariaLabel={`Chi tiết dịch vụ ${dichVu?.dvks_ten || ""}`.trim()}
      size="lg"
    >
      <div className="flex items-start justify-between gap-3 border-b border-outline-variant/70 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wide text-primary">
            {dichVu?.dmdvks_ten || "Dịch vụ"}
          </p>
          <h3 className="text-lg font-semibold leading-snug text-on-surface">
            {dichVu?.dvks_ten}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng chi tiết dịch vụ"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition hover:bg-surface-container-low focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {anh ? (
          <div className="space-y-2">
            <div className="overflow-hidden rounded-xl border border-outline-variant/60 bg-surface-container-low">
              <img
                src={assetUrl(anh.link)}
                alt={anh.mota || `Ảnh dịch vụ ${dichVu?.dvks_ten || ""}`.trim()}
                className="aspect-[16/10] w-full object-contain"
              />
            </div>

            {anhSach.length > 1 ? (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {anhSach.map((item, index) => (
                  <button
                    key={`${item.link}-${index}`}
                    type="button"
                    onClick={() => setDangXem(index)}
                    aria-label={`Xem ảnh ${index + 1} trên ${anhSach.length}`}
                    aria-pressed={index === viTri}
                    className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                      index === viTri ? "border-primary" : "border-transparent opacity-80 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={assetUrl(item.link)}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          <div className="flex min-w-0 items-baseline gap-1">
            <dt className="shrink-0 text-on-surface-variant">Giá:</dt>
            <dd className="min-w-0 font-semibold text-primary">
              {Number.isFinite(gia) && gia > 0 ? `${formatVnd(gia)} đ` : "Chưa có giá"}
            </dd>
          </div>
          {gio ? (
            <div className="flex min-w-0 items-baseline gap-1">
              <dt className="shrink-0 text-on-surface-variant">Phục vụ:</dt>
              <dd className="min-w-0 font-medium text-on-surface">{gio}</dd>
            </div>
          ) : null}
          {soLuot > 0 ? (
            <div className="flex min-w-0 items-baseline gap-1">
              <dt className="shrink-0 text-on-surface-variant">Giới hạn:</dt>
              <dd className="min-w-0 font-medium text-on-surface">{soLuot} lượt/ngày</dd>
            </div>
          ) : null}
        </dl>

        {dichVu?.dvks_mota ? (
          <div className="mt-3">
            <h4 className="text-sm font-semibold text-on-surface">Mô tả</h4>
            <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-on-surface-variant">
              {dichVu.dvks_mota}
            </p>
          </div>
        ) : null}
      </div>

      <p className="border-t border-outline-variant/70 px-4 py-3 text-xs text-on-surface-variant">
        Dịch vụ chỉ để tham khảo. Quý khách chọn dịch vụ khi đặt phòng.
      </p>
    </CenterModal>
  );
};

export default DichVuKhachSanChiTiet;
