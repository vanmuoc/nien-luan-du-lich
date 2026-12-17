// src/components/danhgia/AnhDanhGia.jsx
import { useEffect, useState } from 'react';

/**
 * Ảnh của một nhận xét đánh giá (DG-17) — chỉ nhận props, không gọi API (FE-CP-01).
 *
 * Hiện thumbnail (ảnh `loading="lazy"`), bấm vào mở ảnh lớn trong hộp thoại
 * `max-w-[92vw] sm:max-w-[80vw] max-h-[80dvh]`; đóng bằng nút, bấm nền hoặc phím `Esc`.
 *
 * @param {{danhSach?:Array<{link:string, mo_ta:?string}>, kichThuoc?:'sm'|'md',
 *          className?:string}} props
 */
const AnhDanhGia = ({ danhSach = [], kichThuoc = 'md', className = '' }) => {
  const [dangXem, setDangXem] = useState(null);
  const ds = (Array.isArray(danhSach) ? danhSach : []).filter((anh) => anh && anh.link);

  useEffect(() => {
    if (!dangXem) return undefined;
    const khiBamPhim = (event) => {
      if (event.key === 'Escape') setDangXem(null);
    };
    window.addEventListener('keydown', khiBamPhim);
    return () => window.removeEventListener('keydown', khiBamPhim);
  }, [dangXem]);

  if (!ds.length) return null;

  const coAnh =
    kichThuoc === 'sm' ? 'h-14 w-14' : 'h-16 w-16 sm:h-20 sm:w-20';

  return (
    <div className={className}>
      <ul className="flex flex-wrap gap-2">
        {ds.map((anh, index) => (
          <li key={`${anh.link}-${index}`}>
            <button
              type="button"
              onClick={() => setDangXem(anh)}
              aria-label={`Xem ảnh ${index + 1}${anh.mo_ta ? `: ${anh.mo_ta}` : ''}`}
              className={`group block overflow-hidden rounded-lg border border-outline-variant/60 focus:outline-none focus:ring-2 focus:ring-primary ${coAnh}`}
            >
              <img
                src={anh.link}
                alt={anh.mo_ta || `Ảnh nhận xét ${index + 1}`}
                loading="lazy"
                className="h-full w-full object-cover transition-transform group-hover:scale-105"
              />
            </button>
          </li>
        ))}
      </ul>

      {dangXem ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh nhận xét"
          onClick={() => setDangXem(null)}
          className="fixed inset-y-0 right-0 z-50 flex items-center justify-center bg-black/70 p-4"
          style={{ left: "var(--sidebar-offset, 0px)" }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="max-h-[80dvh] w-full max-w-[92vw] overflow-auto rounded-xl bg-surface-container-lowest p-2 shadow-xl sm:max-w-[80vw]"
          >
            <img
              src={dangXem.link}
              alt={dangXem.mo_ta || 'Ảnh nhận xét'}
              className="mx-auto max-h-[70dvh] w-auto max-w-full rounded-lg object-contain"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="min-w-0 break-words text-sm text-on-surface-variant">
                {dangXem.mo_ta || ''}
              </p>
              <button
                type="button"
                onClick={() => setDangXem(null)}
                className="min-h-11 rounded-lg border border-outline-variant px-3 text-sm font-medium text-on-surface transition hover:bg-surface-container-low sm:min-h-9"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default AnhDanhGia;
