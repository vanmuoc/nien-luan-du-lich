// src/components/hotel/datphong/KhoiDanhGiaDon.jsx
import { Link } from 'react-router-dom';
import TheMuc from './TheMuc';
import NhanXetDon from './NhanXetDon';

/**
 * Khối "Nhận xét của khách" của **đơn đang xem** (UC-KS-DONHANG-01 + UC-KS-DANHGIA-02).
 *
 * Chỉ đọc: hiện điểm, lời nhắn, ảnh và phản hồi đã có; cuối khối có đường dẫn sang
 * `/hotel/danh-gia` để trả lời (không trả lời tại chỗ). Danh sách do hook
 * `useDanhGiaCuaDonKS` tải từ `GET /api/danh-gia-ks?hdksMa=…` (phân trang phía server).
 *
 * @param {{id?:string, duLieu?:{items?:object[], total?:number}, loading?:boolean,
 *          error?:{message:string}|null, onRetry?:Function}} props
 */
const KhoiDanhGiaDon = ({ id = undefined, duLieu, loading = false, error = null, onRetry }) => {
  const items = Array.isArray(duLieu?.items) ? duLieu.items : [];
  const total = Number(duLieu?.total) || 0;
  const conThua = total > items.length;

  if (loading) {
    return (
      <TheMuc id={id} tieuDe="Nhận xét của khách" icon="reviews">
        <div className="animate-pulse space-y-2" aria-hidden="true">
          <div className="h-4 w-24 rounded bg-surface-container-low" />
          <div className="h-20 rounded-xl bg-surface-container-low" />
          <div className="h-20 rounded-xl bg-surface-container-low" />
        </div>
      </TheMuc>
    );
  }

  if (error) {
    return (
      <TheMuc id={id} tieuDe="Nhận xét của khách" icon="reviews">
        <div
          role="alert"
          className="flex flex-col items-start gap-2 rounded-xl border border-outline-variant bg-surface-container-low px-3 py-3 text-sm text-on-surface-variant"
        >
          <span>Không tải được nhận xét: {error.message}</span>
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-11 rounded-lg border border-outline-variant px-3 font-medium text-on-surface transition hover:bg-surface-container-lowest sm:min-h-9"
            >
              Thử lại
            </button>
          ) : null}
        </div>
      </TheMuc>
    );
  }

  return (
    <TheMuc
      id={id}
      tieuDe="Nhận xét của khách"
      icon="reviews"
      phuDe={total ? `${total} nhận xét` : ''}
    >
      {items.length ? (
        <div className="space-y-3">
          <ul className="space-y-2">
            {items.map((item) => (
              <NhanXetDon key={`${item.loai}-${item.hdks_ma}-${item.ma_doi_tuong}`} item={item} />
            ))}
          </ul>

          {conThua ? (
            <p className="text-xs text-on-surface-variant">
              Đang hiện {items.length}/{total} nhận xét — xem đầy đủ ở mục Nhận xét của khách.
            </p>
          ) : null}

          <Link
            to="/hotel/danh-gia"
            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-container sm:min-h-9"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              reply
            </span>
            Trả lời trong mục Nhận xét của khách
          </Link>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-3 py-4 text-sm text-on-surface-variant">
          Đơn này chưa có nhận xét nào. Khách đánh giá được sau khi thanh toán và trả phòng.
        </p>
      )}
    </TheMuc>
  );
};

export default KhoiDanhGiaDon;
