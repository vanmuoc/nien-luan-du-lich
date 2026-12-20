// src/components/hotel/tracuuphong/TheTonPhong.jsx
/**
 * Thẻ tổng quan của màn tra cứu (UC-KS-TRACUU-01 §5.1, TON-15).
 * Mỗi phòng chỉ vào **một** nhóm; phòng lỗi cấu hình không tính vào công suất.
 */
const THE = [
  { key: 'tong_phong', nhan: 'Tổng phòng', icon: 'meeting_room', lop: 'text-on-surface' },
  { key: 'phong_trong', nhan: 'Còn trống', icon: 'check_circle', lop: 'text-tertiary' },
  { key: 'phong_da_ban', nhan: 'Đã bán', icon: 'sell', lop: 'text-error' },
  { key: 'phong_giu_cho', nhan: 'Giữ chỗ', icon: 'schedule', lop: 'text-secondary' },
  { key: 'phong_khong_ban', nhan: 'Không bán', icon: 'block', lop: 'text-outline' },
  {
    // `VH-07`: phòng đang vô hiệu — tách khỏi "không bán" để khách sạn thấy ngay.
    key: 'phong_vo_hieu',
    nhan: 'Vô hiệu',
    icon: 'visibility_off',
    lop: 'text-on-surface-variant',
  },
  {
    key: 'phong_loi_cau_hinh',
    nhan: 'Lỗi cấu hình',
    icon: 'error',
    lop: 'text-error',
  },
];

const TheTonPhong = ({ tongQuan, loading = false }) => {
  const soLieu = tongQuan ?? {};
  const congSuat = Number(soLieu.cong_suat ?? 0);

  return (
    <section aria-label="Tổng quan phòng" className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 3xl:grid-cols-8">
        {THE.map((the) => (
          <div
            key={the.key}
            className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-3 shadow-sm sm:p-4"
          >
            <div className="flex items-center gap-1.5 text-outline">
              <span className="material-symbols-outlined text-[18px]">{the.icon}</span>
              <span className="text-label-sm font-label-sm">{the.nhan}</span>
            </div>
            <p className={`mt-1 text-headline-md font-bold ${the.lop}`}>
              {loading && !tongQuan ? '—' : (soLieu[the.key] ?? 0)}
            </p>
          </div>
        ))}

        <div className="rounded-xl border border-primary/30 bg-primary-container/10 p-3 shadow-sm sm:p-4">
          <div className="flex items-center gap-1.5 text-primary">
            <span className="material-symbols-outlined text-[18px]">percent</span>
            <span className="text-label-sm font-label-sm">Công suất</span>
          </div>
          <p className="mt-1 text-headline-md font-bold text-primary">
            {loading && !tongQuan ? '—' : `${congSuat}%`}
          </p>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.min(Math.max(congSuat, 0), 100)}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default TheTonPhong;
