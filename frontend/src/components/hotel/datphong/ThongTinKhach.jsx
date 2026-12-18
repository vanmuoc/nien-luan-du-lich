// src/components/hotel/datphong/ThongTinKhach.jsx
import TheMuc from './TheMuc';

const NHAN = 'text-xs uppercase tracking-wide text-outline';

/**
 * Cột "Khách đặt" của trang chi tiết đơn khách sạn (UC-KS-DONHANG-01): tên, điện thoại,
 * email và ghi chú khách để lại lúc đặt.
 *
 * Chỉ nhận props, không gọi API (FE-CP-01).
 *
 * @param {{don:object}} props
 */
const ThongTinKhach = ({ don }) => (
  <TheMuc tieuDe="Khách đặt" icon="person">
    <dl className="space-y-2.5 text-sm">
      <div>
        <dt className={NHAN}>Họ tên</dt>
        <dd className="break-words font-semibold text-on-surface">{don?.hdks_tenkhach || '—'}</dd>
      </div>
      <div>
        <dt className={NHAN}>Điện thoại</dt>
        <dd className="break-words text-on-surface">
          {don?.hdks_sdt ? (
            <a
              href={`tel:${don.hdks_sdt}`}
              className="font-medium text-primary hover:underline"
            >
              {don.hdks_sdt}
            </a>
          ) : (
            '—'
          )}
        </dd>
      </div>
      <div>
        <dt className={NHAN}>Email</dt>
        <dd className="break-all text-on-surface">
          {don?.hdks_email ? (
            <a
              href={`mailto:${don.hdks_email}`}
              className="font-medium text-primary hover:underline"
            >
              {don.hdks_email}
            </a>
          ) : (
            '—'
          )}
        </dd>
      </div>
      <div>
        <dt className={NHAN}>Ghi chú của khách</dt>
        <dd className="whitespace-pre-line break-words text-on-surface-variant">
          {don?.hdks_ghichu || '—'}
        </dd>
      </div>
    </dl>
  </TheMuc>
);

export default ThongTinKhach;
