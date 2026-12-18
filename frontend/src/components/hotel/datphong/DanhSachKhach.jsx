// src/components/hotel/datphong/DanhSachKhach.jsx
import { formatNgay } from '../../../utils/donDatPhong';
import { NHAN_GIOI_TINH, NHAN_LOAI_GIAY_TO } from '../../../utils/leTan';

const NHAN = 'text-xs uppercase tracking-wide text-outline';

/** Một khách lưu trú đã khai của suất (CI-21..CI-25) — chỉ đọc. */
const KhachMotNguoi = ({ nguoi, index }) => (
  <li className="rounded-lg border border-outline-variant/60 px-3 py-2">
    <p className="break-words text-sm font-medium text-on-surface">
      {index + 1}. {nguoi.ho_ten || '—'}
    </p>
    <p className="mt-0.5 break-words text-xs text-on-surface-variant">
      {[
        NHAN_LOAI_GIAY_TO[nguoi.loai_giay_to] || nguoi.loai_giay_to || 'Giấy tờ',
        nguoi.so_giay_to,
        nguoi.ngay_sinh ? formatNgay(nguoi.ngay_sinh) : '',
        NHAN_GIOI_TINH[nguoi.gioi_tinh] || nguoi.gioi_tinh || '',
        nguoi.quoc_tich,
      ]
        .filter(Boolean)
        .join(' · ')}
    </p>
    {nguoi.que_quan || nguoi.thuong_tru ? (
      <p className="mt-0.5 break-words text-xs text-on-surface-variant">
        {[
          nguoi.que_quan ? `Quê quán: ${nguoi.que_quan}` : '',
          nguoi.thuong_tru ? `Thường trú: ${nguoi.thuong_tru}` : '',
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
    ) : null}
  </li>
);

/**
 * Danh sách khách đã khai của **một suất** (UC-KS-CHECKIN-01, `CI-25`) — chỉ đọc.
 *
 * Chỉ nhận props, không gọi API (FE-CP-01, FE-CP-07).
 *
 * @param {{khach?:object[], daNhanPhong?:boolean}} props
 */
const DanhSachKhach = ({ khach = [], daNhanPhong = false }) => {
  const ds = Array.isArray(khach) ? khach : [];

  return (
    <div>
      <p className={NHAN}>Khách lưu trú{ds.length ? ` (${ds.length})` : ''}</p>
      {ds.length ? (
        <ul className="mt-1.5 grid gap-2 sm:grid-cols-2">
          {ds.map((nguoi, index) => (
            <KhachMotNguoi key={nguoi.stt ?? index} nguoi={nguoi} index={index} />
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-on-surface-variant">
          {daNhanPhong ? 'Chưa khai báo khách.' : 'Chưa nhận phòng.'}
        </p>
      )}
    </div>
  );
};

export default DanhSachKhach;
