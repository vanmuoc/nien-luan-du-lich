// src/components/hotel/datphong/TrangThaiChiTietDon.jsx
import { Link } from 'react-router-dom';

/** Liên kết quay lại danh sách đơn — dùng ở cả 4 trạng thái của trang. */
export const QuayLai = () => (
  <Link
    to="/hotel/dat-phong"
    className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary hover:underline"
  >
    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
      arrow_back
    </span>
    Danh sách đơn
  </Link>
);

/**
 * Ba trạng thái không có dữ liệu của trang chi tiết đơn khách sạn (UC-KS-DONHANG-01):
 * đang tải (skeleton), lỗi (`404` = không tìm thấy đơn, còn lại cho **Thử lại**) và rỗng.
 *
 * Chỉ nhận props, không gọi API (FE-CP-01, FE-CP-07).
 *
 * @param {{dangTai?:boolean, error?:{status?:number, message:string}|null,
 *          onRetry?:Function}} props
 */
const TrangThaiChiTietDon = ({ dangTai = false, error = null, onRetry }) => {
  if (dangTai) {
    return (
      <div className="space-y-4">
        <QuayLai />
        <div className="animate-pulse space-y-3" aria-hidden="true">
          <div className="h-28 rounded-2xl bg-surface-container" />
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="h-72 rounded-2xl bg-surface-container" />
            <div className="h-72 rounded-2xl bg-surface-container" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <QuayLai />
        <div
          role="alert"
          className="flex flex-col items-center gap-2 rounded-2xl border border-outline-variant bg-surface-container-lowest px-4 py-12 text-center"
        >
          <span className="material-symbols-outlined text-4xl text-outline-variant">
            {error.status === 404 ? 'search_off' : 'error'}
          </span>
          <p className="text-base font-semibold text-on-surface">
            {error.status === 404 ? 'Không tìm thấy đơn' : 'Không tải được chi tiết đơn'}
          </p>
          <p className="max-w-reading text-sm text-on-surface-variant">{error.message}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {error.status !== 404 && onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
              >
                Thử lại
              </button>
            ) : null}
            <Link
              to="/hotel/dat-phong"
              className="inline-flex min-h-11 items-center rounded-lg border border-outline-variant px-4 text-sm font-medium text-on-surface transition hover:bg-surface-container-low"
            >
              Về danh sách đơn
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <QuayLai />
      <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest px-4 py-8 text-center text-sm text-on-surface-variant">
        Chưa có dữ liệu đơn.
      </p>
    </div>
  );
};

export default TrangThaiChiTietDon;
