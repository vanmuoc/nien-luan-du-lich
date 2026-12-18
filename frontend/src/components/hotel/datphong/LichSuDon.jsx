// src/components/hotel/datphong/LichSuDon.jsx
import { formatThoiDiem } from '../../../utils/donDatPhong';
import TheMuc from './TheMuc';

/**
 * Lịch sử trạng thái **đơn** (`chitiettrangthai_hdks`) của trang chi tiết đơn khách sạn.
 *
 * Mốc "đã nhận phòng" của từng suất **không** nằm ở đây — trạng thái suất đọc
 * `checkin_hdks` (UC-KS-CHECKIN-01 §11). Chỉ nhận props (FE-CP-01).
 *
 * @param {{lichSu?:object[]}} props
 */
const LichSuDon = ({ lichSu = [] }) => {
  const ds = Array.isArray(lichSu) ? lichSu : [];

  return (
    <TheMuc tieuDe="Trạng thái đơn" icon="history" phuDe={ds.length ? `${ds.length} mốc` : ''}>
      {ds.length ? (
        <ol className="space-y-2">
          {ds.map((moc, index) => (
            <li
              key={`${moc.ttd_ma}-${moc.thoidiem}-${index}`}
              className="flex min-w-0 items-start gap-3 rounded-xl border border-outline-variant/60 px-3 py-2"
            >
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-container/15 text-primary">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  flag
                </span>
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-on-surface">{moc.ttd_ten || moc.ttd_ma}</p>
                <p className="break-words text-xs text-on-surface-variant">
                  {formatThoiDiem(moc.thoidiem) || '—'}
                  {moc.ghi_chu ? ` · ${moc.ghi_chu}` : ''}
                </p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-5 text-center text-sm text-on-surface-variant">
          Chưa có mốc trạng thái nào.
        </p>
      )}
    </TheMuc>
  );
};

export default LichSuDon;
