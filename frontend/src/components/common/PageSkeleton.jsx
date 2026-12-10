/**
 * Skeleton giữ chỗ cho `<Suspense>` khi lazy-load route — FE-LZY-02.
 * Kích thước xấp xỉ trang thật để không nhảy layout.
 */
const PageSkeleton = ({ rows = 6 }) => (
  <div className="animate-pulse space-y-4" aria-hidden="true">
    <div className="h-24 rounded-xl bg-surface-container-low" />
    <div className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-4">
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={`skeleton-row-${index}`} className="h-9 rounded bg-surface-container-low" />
        ))}
      </div>
    </div>
  </div>
);

export default PageSkeleton;
