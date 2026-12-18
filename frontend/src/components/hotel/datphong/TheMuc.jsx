// src/components/hotel/datphong/TheMuc.jsx

/**
 * Một thẻ nhóm nội dung của trang chi tiết đơn khách sạn (UC-KS-DONHANG-01).
 *
 * Chỉ nhận props (FE-CP-01): `hanhDong` là chỗ trang gắn nút/link, `children` là nội dung.
 * Có `id` để trang gắn liên kết neo (`#danh-gia-don`).
 *
 * @param {{id?:string, tieuDe:string, phuDe?:string, icon?:string,
 *          hanhDong?:import('react').ReactNode, className?:string,
 *          children?:import('react').ReactNode}} props
 */
const TheMuc = ({
  id = undefined,
  tieuDe,
  phuDe = '',
  icon = '',
  hanhDong = null,
  className = '',
  children,
}) => (
  <section
    id={id}
    className={`scroll-mt-4 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest shadow-sm ${className}`}
  >
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant/60 px-4 py-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-2">
        {icon ? (
          <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-on-surface">{tieuDe}</h2>
          {phuDe ? <p className="text-xs text-on-surface-variant">{phuDe}</p> : null}
        </div>
      </div>
      {hanhDong}
    </header>
    <div className="px-4 py-3 sm:px-5 sm:py-4">{children}</div>
  </section>
);

export default TheMuc;
