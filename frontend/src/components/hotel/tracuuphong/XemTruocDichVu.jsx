// src/components/hotel/tracuuphong/XemTruocDichVu.jsx
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useXemTruocDichVu } from '../../../hooks/useChiTietDichVuKS';
import { assetUrl } from '../../../config/assets';
import { formatVnd } from '../phong/phongShared';
import { moTaGioPhucVu } from '../../khachhang/datPhong';

/** Bề rộng thẻ xem trước (px) — tự hẹp lại khi màn hình nhỏ hơn. */
const BE_RONG = 340;
/** Khoảng cách tối thiểu giữa thẻ và mép màn hình (px). */
const LE = 8;
/** Khoảng hở ngang giữa tên dịch vụ và thẻ (px). */
const KHOANG_HO = 10;

/**
 * Thẻ **xem trước dịch vụ** mở từ tên dịch vụ trên bảng “Dịch vụ còn chỗ”
 * (UC-KS-TRACUU-01 §6 — `TON-30`), cùng kiểu với thẻ xem trước phòng (`TON-27`).
 *
 * - Dữ liệu: chi tiết + giá mới nhất từ `GET /api/dich-vu-ks/:id` và `/:id/gia`
 *   (cache trong phiên), không đổi hợp đồng `GET /api/ton-dich-vu-ks`.
 * - Rê 400ms mở tạm; bấm tên ghim thẻ (xử lý ở bảng). Bấm thẻ mở **hộp thoại chi tiết**
 *   ngay trong trang khách sạn.
 * - Nổi cạnh tên, tự đổi phía/kẹp lại khi sát mép; cao theo nội dung, trần `80dvh`,
 *   cuộn trong thẻ nên dùng được 320→3440px (FE-RSP-02, FE-RSP-23).
 *
 * @param {{
 *   dichVu: object,
 *   neo: HTMLElement|null,
 *   onGiuChuot: () => void,
 *   onRoiChuot: () => void,
 *   onXemChiTiet: () => void,
 * }} props
 */
const XemTruocDichVu = ({ dichVu, neo, onGiuChuot, onRoiChuot, onXemChiTiet }) => {
  const theRef = useRef(null);
  const [toaDo, setToaDo] = useState(null);
  const { chiTiet, gia, loading, error, reload } = useXemTruocDichVu(dichVu?.dvks_ma);

  const dv = chiTiet || {};
  const ten = dv.dvks_ten || dichVu?.dvks_ten || 'Dịch vụ';
  const gio =
    moTaGioPhucVu(dv.dvks_khunggiobatdauphucvu, dv.dvks_khunggiothoiphucvu) ||
    dichVu?.gio_phucvu ||
    '';
  const tran = Number(dv.dvks_soluotphucphutoidatrongngay ?? dichVu?.toi_da) || 0;
  const khuTen = dv.khu_ten || '';
  const danhGia = Number(dv.dvks_danhgia || 0);
  const giaMoiNhat = gia.length ? Number(gia[0].gdv_gia) || 0 : 0;
  const anhChinh = dv.anh_chinh || '';
  const phanLoai = [...new Set([dv.dmdvks_ten, dv.ndv_ten, dv.ldvks_ten].filter(Boolean))];
  // Bề rộng thật: không bao giờ tràn mép màn hình kể cả 320px (FE-RSP-02).
  const beRong = Math.min(BE_RONG, Math.max(0, window.innerWidth - LE * 2));

  /** Đặt thẻ cạnh nút tên dịch vụ, đổi phía/kẹp lại khi sát mép màn hình. */
  const datViTri = useCallback(() => {
    const the = theRef.current;
    if (!the || !neo || !neo.isConnected) return;

    const r = neo.getBoundingClientRect();
    const b = the.getBoundingClientRect();

    let left = r.right + KHOANG_HO;
    if (left + b.width > window.innerWidth - LE) left = r.left - b.width - KHOANG_HO;
    if (left < LE) left = Math.max(LE, Math.min(r.left, window.innerWidth - b.width - LE));

    let top = r.top;
    if (top + b.height > window.innerHeight - LE) top = window.innerHeight - b.height - LE;
    if (top < LE) top = LE;

    setToaDo({ left: Math.round(left), top: Math.round(top) });
  }, [neo]);

  // Đo lần đầu trong khung vẽ kế tiếp (không setState đồng bộ trong effect).
  useLayoutEffect(() => {
    const khung = window.requestAnimationFrame(datViTri);
    window.addEventListener('scroll', datViTri, true);
    window.addEventListener('resize', datViTri);
    return () => {
      window.cancelAnimationFrame(khung);
      window.removeEventListener('scroll', datViTri, true);
      window.removeEventListener('resize', datViTri);
    };
  }, [datViTri]);

  // Ảnh/dữ liệu về muộn làm thẻ cao lên ⇒ tính lại vị trí để không tràn đáy màn hình.
  useEffect(() => {
    const the = theRef.current;
    if (!the || typeof ResizeObserver === 'undefined') return undefined;
    const quanSat = new ResizeObserver(() => datViTri());
    quanSat.observe(the);
    return () => quanSat.disconnect();
  }, [datViTri]);

  const moChiTiet = () => onXemChiTiet?.();

  return (
    <div
      ref={theRef}
      role="button"
      tabIndex={0}
      aria-label={`Xem chi tiết dịch vụ ${ten}`}
      aria-busy={loading}
      data-xem-truoc-dichvu="1"
      onClick={moChiTiet}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        moChiTiet();
      }}
      style={{
        // `space-y-*`/`gap` của khối cha có thể gắn margin ⇒ xoá để vị trí đo được đúng.
        margin: 0,
        left: toaDo?.left ?? 0,
        top: toaDo?.top ?? 0,
        width: beRong,
        visibility: toaDo ? 'visible' : 'hidden',
      }}
      onMouseEnter={onGiuChuot}
      onMouseLeave={onRoiChuot}
      className="fixed z-50 max-h-[min(80dvh,34rem)] cursor-pointer overflow-y-auto overscroll-contain rounded-2xl border border-outline-variant/70 bg-surface-container-lowest shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {/* Ảnh chính kiểu thẻ dịch vụ của trang khách (UC-KH-KHACHSAN-01 §5). */}
      <div className="relative bg-surface-container-low">
        {anhChinh ? (
          <img
            src={assetUrl(anhChinh)}
            alt={`${ten} - ảnh chính`}
            loading="lazy"
            className="aspect-[16/10] w-full object-cover"
          />
        ) : (
          <div
            className={`flex aspect-[16/10] w-full items-center justify-center text-outline ${
              loading ? 'animate-pulse bg-surface-container' : ''
            }`}
          >
            <span className="material-symbols-outlined text-3xl" aria-hidden="true">
              image
            </span>
          </div>
        )}

        <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">
          {dichVu?.dvks_ma || 'Dịch vụ'}
        </span>
      </div>

      <div className="space-y-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-[11px] font-medium uppercase tracking-wide text-primary">
            {phanLoai[0] || 'Dịch vụ khách sạn'}
          </p>
          {danhGia > 0 && (
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-on-surface">
              <span
                className="material-symbols-outlined text-[14px] text-amber-500"
                aria-hidden="true"
              >
                star
              </span>
              {danhGia.toFixed(1)}
            </span>
          )}
        </div>

        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-on-surface">
          {ten}
        </h3>

        {phanLoai.length > 1 && (
          <p className="line-clamp-1 text-[11px] text-on-surface-variant">
            {phanLoai.join(' · ')}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-on-surface-variant">
          {gio && (
            <span className="inline-flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                schedule
              </span>
              {gio}
            </span>
          )}
          <span className="inline-flex items-center gap-0.5">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              groups
            </span>
            {tran > 0 ? `Trần ${tran}/ngày` : 'Không giới hạn'}
          </span>
          {khuTen && (
            <span className="inline-flex min-w-0 items-center gap-0.5">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                place
              </span>
              <span className="truncate">{khuTen}</span>
            </span>
          )}
        </div>

        {dv.dvks_mota && (
          <p className="line-clamp-2 text-[11px] leading-relaxed text-on-surface-variant">
            {dv.dvks_mota}
          </p>
        )}

        {error && (
          <div className="rounded-lg bg-error-container px-2 py-1.5 text-[11px] text-on-error-container">
            <p>{error.message || 'Không tải được chi tiết dịch vụ.'}</p>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                reload();
              }}
              className="mt-1 rounded border border-on-error-container/40 px-2 py-0.5 font-semibold"
            >
              Thử lại
            </button>
          </div>
        )}

        <div className="flex items-end justify-between gap-2 pt-1">
          <div className="min-w-0">
            <p className="text-[11px] text-outline">Giá mới nhất</p>
            {giaMoiNhat > 0 ? (
              <p className="truncate text-lg font-bold leading-tight text-primary">
                {formatVnd(giaMoiNhat)} đ
              </p>
            ) : (
              <p className="truncate text-sm font-medium text-outline">
                {loading ? 'Đang tải…' : 'Chưa có giá'}
              </p>
            )}
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-on-primary">
            Xem chi tiết
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              arrow_forward
            </span>
          </span>
        </div>
      </div>
    </div>
  );
};

export default XemTruocDichVu;
