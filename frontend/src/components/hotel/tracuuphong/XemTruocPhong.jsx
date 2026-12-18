// src/components/hotel/tracuuphong/XemTruocPhong.jsx
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import useChiTietPhongCongKhai from '../../../hooks/useChiTietPhongCongKhai';
import { assetUrl } from '../../../config/assets';
import { formatVnd, iconForTienNghi } from '../phong/phongShared';
import { formatDienTich } from '../phong/phongText';

/** Bề rộng thẻ xem trước (px) — tự hẹp lại khi màn hình nhỏ hơn. */
const BE_RONG = 340;
/** Khoảng cách tối thiểu giữa thẻ và mép màn hình (px). */
const LE = 8;
/** Khoảng hở ngang giữa tên phòng và thẻ (px). */
const KHOANG_HO = 10;
/** Số tiện nghi hiện trong thẻ trước khi gộp thành “+N”. */
const SO_TIEN_NGHI = 5;

/**
 * Thẻ **xem trước phòng** kiểu trang khách hàng, mở từ tên phòng trên lưới tra cứu
 * (UC-KS-TRACUU-01 §6.4 — `TON-27`).
 *
 * - Dữ liệu lấy từ **API công khai** của phòng bán được: phòng con trong nhóm dùng
 *   `phong_ban_ma` (phòng đại diện) vì `GET /api/cong-khai/phong/:ma` chỉ trả phòng đại diện
 *   hoặc phòng độc lập; gọi qua hook `useChiTietPhongCongKhai` với `soNgay=1` (thẻ chỉ cần ảnh,
 *   loại phòng, sức chứa, diện tích, tiện nghi, giá từ — không cần lịch giá 14 ngày).
 * - Thẻ **nổi cạnh tên phòng** (`position: fixed`), tự nhảy sang trái khi sát mép phải và tự kẹp
 *   trong màn hình 320–3440px; cao theo nội dung, trần `80dvh`, cuộn bên trong (`FE-RSP-23`).
 * - Bấm thẻ ⇒ mở `/phong/:phongMa` ở **tab mới**. Phòng chưa duyệt hoặc chưa có trang công khai
 *   thì thẻ vẫn hiện thông tin sẵn có nhưng **khoá** đường dẫn, ghi rõ lý do.
 *
 * Component chỉ nhận props, không gọi API trực tiếp (FE-CP-01) — dữ liệu do hook nạp; vị trí do
 * `neo` (nút tên phòng) quyết định.
 */
const XemTruocPhong = ({ phong, neo, onDong, onGiuChuot, onRoiChuot }) => {
  const theRef = useRef(null);
  const [toaDo, setToaDo] = useState(null);

  const maCongKhai = phong.la_phong_con ? phong.phong_ban_ma : phong.phong_ma;
  const daDuyet = phong.da_duyet !== false;
  const duocTai = Boolean(maCongKhai) && daDuyet;

  const { data, loading, error, reload } = useChiTietPhongCongKhai(
    duocTai ? maCongKhai : null,
    1
  );

  const dangTai = duocTai && loading;
  const loi = duocTai && !loading ? error : null;
  // `404` = phòng chưa có trang công khai (chưa duyệt, hoặc nhóm không còn phòng đại diện).
  const chuaCoTrang = !duocTai || Boolean(loi && loi.status === 404);
  const chiTiet = duocTai && !dangTai && !loi ? data : null;
  const moDuoc = Boolean(chiTiet) && !chuaCoTrang;

  const anhSach = Array.isArray(chiTiet?.anhPhong) ? chiTiet.anhPhong : [];
  const anh = anhSach.find((item) => item.anhchinh) || anhSach[0] || null;
  const tienNghi = Array.isArray(chiTiet?.tienNghi) ? chiTiet.tienNghi : [];
  const khungGio = Array.isArray(chiTiet?.khungGio) ? chiTiet.khungGio : [];

  const tenPhong =
    chiTiet?.phong?.phong_ten || phong.phong_ban_ten || phong.phong_ten || 'Phòng';
  const loaiPhong = chiTiet?.phong?.lp_ten || chiTiet?.phong?.dmp_ten || '';
  const sucChua = chiTiet?.phong?.phong_succhua ?? phong.phong_succhua;
  const dienTich = formatDienTich(chiTiet?.phong?.phong_dientich);
  const danhGia = Number(chiTiet?.phong?.phong_danhgia || 0);
  const soDanhGia = Number(chiTiet?.phong?.so_danh_gia || 0);
  const giaTu = chiTiet?.gia_tu;
  const noi = [phong.khu_ten, phong.tang_ten ? `Tầng ${phong.tang_ten}` : '']
    .filter(Boolean)
    .join(' · ');
  const duongDan = `/phong/${encodeURIComponent(maCongKhai || '')}`;
  // Bề rộng thật: không bao giờ tràn mép màn hình kể cả 320px (FE-RSP-02).
  const beRong = Math.min(BE_RONG, Math.max(0, window.innerWidth - LE * 2));

  /** Đặt thẻ cạnh nút tên phòng, đổi phía/kẹp lại khi sát mép màn hình. */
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

  // Thẻ cao lên khi ảnh/dữ liệu về ⇒ tính lại vị trí để không tràn đáy màn hình.
  useEffect(() => {
    const the = theRef.current;
    if (!the || typeof ResizeObserver === 'undefined') return undefined;
    const quanSat = new ResizeObserver(() => datViTri());
    quanSat.observe(the);
    return () => quanSat.disconnect();
  }, [datViTri]);

  return (
    <div
      ref={theRef}
      role="dialog"
      aria-label={`Thông tin phòng ${phong.phong_so || tenPhong}`}
      aria-busy={dangTai}
      data-xem-truoc-phong="1"
      style={{
        // `space-y-*` của khối cha gắn `margin-block-start` cho thẻ ⇒ phải xoá, nếu không
        // thẻ bị đẩy xuống 12px và tràn đáy màn hình dù đã kẹp vị trí.
        margin: 0,
        left: toaDo?.left ?? 0,
        top: toaDo?.top ?? 0,
        width: beRong,
        visibility: toaDo ? 'visible' : 'hidden',
      }}
      onMouseEnter={onGiuChuot}
      onMouseLeave={onRoiChuot}
      className="fixed z-50 max-h-[min(80dvh,34rem)] overflow-y-auto overscroll-contain rounded-2xl border border-outline-variant/70 bg-surface-container-lowest shadow-xl"
    >
      {/* Ảnh chính kiểu thẻ phòng của trang khách (UC-KH-PHONG-01 §5). */}
      <div className="relative bg-surface-container-low">
        {anh?.link ? (
          <img
            src={assetUrl(anh.link)}
            alt={`${tenPhong} - ảnh chính`}
            loading="lazy"
            className="aspect-[16/10] w-full object-cover"
          />
        ) : (
          <div
            className={`flex aspect-[16/10] w-full items-center justify-center text-outline ${
              dangTai ? 'animate-pulse bg-surface-container' : ''
            }`}
          >
            <span className="material-symbols-outlined text-3xl" aria-hidden="true">
              image
            </span>
          </div>
        )}

        <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">
          {phong.phong_so || 'Phòng'}
        </span>
        {anhSach.length > 1 && (
          <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white">
            {anhSach.length} ảnh
          </span>
        )}
      </div>

      <div className="space-y-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-[11px] font-medium uppercase tracking-wide text-primary">
            {loaiPhong || 'Phòng'}
          </p>
          {danhGia > 0 && soDanhGia > 0 && (
            <span className="inline-flex shrink-0 items-baseline gap-0.5 text-[11px] font-semibold text-on-surface">
              <span className="material-symbols-outlined text-[14px] text-amber-500" aria-hidden="true">
                star
              </span>
              {danhGia.toFixed(1)}
              <span className="font-normal text-outline">({soDanhGia})</span>
            </span>
          )}
        </div>

        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-on-surface">
          <span className="text-primary">{phong.phong_so || tenPhong}</span>
          {phong.phong_so && tenPhong ? ` · ${tenPhong}` : ''}
        </h3>

        {noi && <p className="line-clamp-1 text-[11px] text-on-surface-variant">{noi}</p>}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-on-surface-variant">
          {sucChua ? (
            <span className="inline-flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                group
              </span>
              {sucChua} khách
            </span>
          ) : null}
          {dienTich ? (
            <span className="inline-flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                square_foot
              </span>
              {dienTich}
            </span>
          ) : null}
          {khungGio.length > 0 ? (
            <span className="inline-flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                schedule
              </span>
              {khungGio.length} khung giờ
            </span>
          ) : null}
        </div>

        {tienNghi.length > 0 && (
          <ul className="flex flex-wrap gap-1">
            {tienNghi.slice(0, SO_TIEN_NGHI).map((item) => (
              <li
                key={item.tn_ma}
                title={item.tn_mota || item.tn_ten}
                className="inline-flex max-w-full items-center gap-1 rounded-full bg-surface-container px-2 py-0.5 text-[11px] text-on-surface-variant"
              >
                <span className="material-symbols-outlined shrink-0 text-[14px]" aria-hidden="true">
                  {iconForTienNghi(item.tn_ten)}
                </span>
                <span className="max-w-[9.5rem] truncate">{item.tn_ten}</span>
              </li>
            ))}
            {tienNghi.length > SO_TIEN_NGHI && (
              <li className="inline-flex items-center rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-semibold text-on-surface-variant">
                +{tienNghi.length - SO_TIEN_NGHI}
              </li>
            )}
          </ul>
        )}

        {chuaCoTrang && !dangTai && (
          <p className="flex items-start gap-1 rounded-lg bg-surface-container px-2 py-1.5 text-[11px] text-on-surface-variant">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              info
            </span>
            {daDuyet
              ? 'Phòng chưa có trang công khai cho khách.'
              : 'Phòng chưa duyệt nên chưa có trang công khai.'}
          </p>
        )}

        {loi && !chuaCoTrang && (
          <div className="rounded-lg bg-error-container px-2 py-1.5 text-[11px] text-on-error-container">
            <p>{loi.message}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-1 rounded border border-on-error-container/40 px-2 py-0.5 font-semibold"
            >
              Thử lại
            </button>
          </div>
        )}

        <div className="flex items-end justify-between gap-2 pt-1">
          <div className="min-w-0">
            <p className="text-[11px] text-outline">Giá từ</p>
            {giaTu ? (
              <p className="truncate text-lg font-bold leading-tight text-primary">
                {formatVnd(giaTu)} đ
              </p>
            ) : (
              <p className="truncate text-sm font-medium text-outline">
                {dangTai ? 'Đang tải…' : 'Chưa có giá'}
              </p>
            )}
          </div>

          {dangTai ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-outline-variant px-2.5 py-1.5 text-xs font-semibold text-outline">
              Đang tải…
            </span>
          ) : moDuoc ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-on-primary">
              Mở trang phòng
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                open_in_new
              </span>
            </span>
          ) : loi && !chuaCoTrang ? null : (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-outline-variant px-2.5 py-1.5 text-xs font-semibold text-outline">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                lock
              </span>
              Chưa có trang
            </span>
          )}
        </div>
      </div>

      {/* Bấm bất kỳ đâu trên thẻ ⇒ mở trang phòng công khai ở tab mới (yêu cầu 18/12/2026). */}
      {moDuoc && (
        <a
          href={duongDan}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onDong}
          aria-label={`Mở trang phòng ${tenPhong} ở tab mới`}
          className="absolute inset-0 z-10 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="sr-only">Mở trang phòng ở tab mới</span>
        </a>
      )}
    </div>
  );
};

export default XemTruocPhong;
