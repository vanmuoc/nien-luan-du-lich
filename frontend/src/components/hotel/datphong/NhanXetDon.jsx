// src/components/hotel/datphong/NhanXetDon.jsx
import SaoDanhGia from '../../danhgia/SaoDanhGia';
import AnhDanhGia from '../../danhgia/AnhDanhGia';
import { formatThoiDiem } from '../../../utils/donDatPhong';

/** Bốn loại nhận xét khách để lại (`DG-11`) — icon + nhãn dự phòng khi thiếu tên đối tượng. */
const NHAN_LOAI = {
  phong: { nhan: 'Phòng', icon: 'meeting_room' },
  dichvu: { nhan: 'Dịch vụ', icon: 'room_service' },
  vesinh: { nhan: 'Vệ sinh', icon: 'cleaning_services' },
  phucvu: { nhan: 'Phục vụ', icon: 'support_agent' },
};

/**
 * Một nhận xét của khách cho đơn đang xem — **chỉ đọc** (UC-KS-DANHGIA-02).
 *
 * Khách sạn trả lời ở `/hotel/danh-gia`, không trả lời trong trang đơn. Component chỉ
 * nhận props, không gọi API (FE-CP-01). Nhãn loại và tên đối tượng nằm **cùng một chip**
 * (giống `/hotel/danh-gia`) để không lặp chữ "Phòng".
 *
 * @param {{item:{loai:string, sao?:number, noi_dung?:string, doi_tuong?:string,
 *          ma_doi_tuong?:string, thoi_diem?:string, phan_hoi?:string,
 *          phan_hoi_thoidiem?:string, da_phan_hoi?:boolean,
 *          hinh_anh?:Array<{link:string, mo_ta?:string}>}}} props
 */
const NhanXetDon = ({ item }) => {
  const loai = NHAN_LOAI[item?.loai] || NHAN_LOAI.phong;

  return (
    <li className="rounded-xl border border-outline-variant/60 px-3 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-surface-container px-2 py-0.5 text-xs font-medium text-on-surface-variant">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              {loai.icon}
            </span>
            <span className="min-w-0 truncate">
              {item?.doi_tuong || item?.ma_doi_tuong || loai.nhan}
            </span>
          </span>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <SaoDanhGia giaTri={item?.sao || 0} />
            <span className="text-xs text-on-surface-variant">
              {formatThoiDiem(item?.thoi_diem) || '—'}
            </span>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            item?.da_phan_hoi
              ? 'bg-emerald-500/15 text-emerald-700'
              : 'bg-amber-500/15 text-amber-700'
          }`}
        >
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
            {item?.da_phan_hoi ? 'check_circle' : 'pending'}
          </span>
          {item?.da_phan_hoi ? 'Đã phản hồi' : 'Chưa phản hồi'}
        </span>
      </div>

      {item?.noi_dung ? (
        <p className="mt-2 whitespace-pre-line break-words text-sm text-on-surface">
          {item.noi_dung}
        </p>
      ) : (
        <p className="mt-2 text-sm italic text-on-surface-variant">Khách chỉ chấm điểm.</p>
      )}

      <AnhDanhGia danhSach={item?.hinh_anh} kichThuoc="sm" className="mt-2" />

      {item?.phan_hoi ? (
        <div className="mt-2 rounded-lg border-l-4 border-primary/60 bg-primary-container/10 px-3 py-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Phản hồi của khách sạn
            {item.phan_hoi_thoidiem ? ` · ${formatThoiDiem(item.phan_hoi_thoidiem)}` : ''}
          </p>
          <p className="mt-0.5 whitespace-pre-line break-words text-sm text-on-surface">
            {item.phan_hoi}
          </p>
        </div>
      ) : null}
    </li>
  );
};

export default NhanXetDon;
