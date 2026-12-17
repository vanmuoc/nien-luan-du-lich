// src/components/danhgia/DanhSachDanhGia.jsx
import Pagination from '../common/Pagination';
import SaoDanhGia from './SaoDanhGia';
import AnhDanhGia from './AnhDanhGia';
import { formatThoiDiem } from '../../utils/donDatPhong';

const DONG_SKELETON = (
  <div className="animate-pulse space-y-2 rounded-xl border border-outline-variant/60 p-4" aria-hidden="true">
    <div className="h-4 w-32 rounded bg-surface-container-low" />
    <div className="h-3 w-3/4 rounded bg-surface-container-low" />
    <div className="h-3 w-1/2 rounded bg-surface-container-low" />
  </div>
);

/** Biểu tượng + nhãn của 4 loại nhận xét (DG-11). */
const LOAI_NHAN = {
  phong: { icon: 'meeting_room', nhan: 'Phòng' },
  dichvu: { icon: 'room_service', nhan: 'Dịch vụ' },
  vesinh: { icon: 'cleaning_services', nhan: 'Vệ sinh' },
  phucvu: { icon: 'support_agent', nhan: 'Phục vụ' },
};

/** Bốn điểm trung bình hiển thị ở đầu danh sách; điểm phòng dùng cột `khachsan.ks_danhgia`. */
const DIEM_MUC = [
  { khoa: 'diem_trung_binh', nhan: 'phòng', icon: 'star' },
  { khoa: 'diem_dichvu', nhan: 'dịch vụ', icon: 'room_service' },
  { khoa: 'diem_vesinh', nhan: 'vệ sinh', icon: 'cleaning_services' },
  { khoa: 'diem_phucvu', nhan: 'phục vụ', icon: 'support_agent' },
];

/**
 * Danh sách nhận xét công khai của phòng/khách sạn (UC-KH-DANHGIA-01, UC-KH-DANHGIA-02) —
 * chỉ nhận props, không gọi API (FE-CP-01). Tên khách đã được BE ẩn (`Nguyễn V.A.`).
 *
 * Khách sạn có 4 loại nhận xét (phòng, dịch vụ, vệ sinh, phục vụ) và 4 điểm trung bình;
 * mỗi nhận xét tối đa 5 ảnh, kèm giờ phản hồi của khách sạn khi có (DG-14).
 *
 * @param {{tieuDe:string, moTa?:string, tomTat?:object, danhSach:object[], hienDoiTuong?:boolean,
 *          loading:boolean, error:?object, meta:object, page:number,
 *          onPageChange:(page:number)=>void, onPageSizeChange?:(size:number)=>void,
 *          onRetry?:()=>void}} props
 */
const DanhSachDanhGia = ({
  tieuDe,
  moTa = '',
  tomTat = null,
  danhSach = [],
  hienDoiTuong = false,
  loading = false,
  error = null,
  meta = { page: 1, pageSize: 10, total: 0, totalPages: 0 },
  page = 1,
  onPageChange,
  onPageSizeChange = null,
  onRetry = null,
}) => {
  const soNhanXet = Number(tomTat?.so_danh_gia) || 0;
  const cacDiem = DIEM_MUC.filter(
    (muc) => muc.khoa === 'diem_trung_binh' || hienDoiTuong
  ).map((muc) => ({ ...muc, giaTri: Number(tomTat?.[muc.khoa]) || 0 }));

  return (
    <section className="space-y-3 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-on-surface sm:text-lg">{tieuDe}</h2>
          {moTa ? <p className="mt-0.5 text-sm text-on-surface-variant">{moTa}</p> : null}
        </div>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
          {cacDiem.map((muc) => (
            <span key={muc.khoa} className="inline-flex items-baseline gap-1">
              <span
                className="material-symbols-outlined text-[18px] text-amber-500"
                aria-hidden="true"
              >
                {muc.icon}
              </span>
              {muc.giaTri > 0 ? (
                <span className="font-semibold text-on-surface">
                  {muc.giaTri.toFixed(1)}/5
                </span>
              ) : (
                <span className="text-on-surface-variant">Chưa có đánh giá</span>
              )}
              <span className="text-xs text-on-surface-variant">{muc.nhan}</span>
            </span>
          ))}

          {soNhanXet > 0 ? (
            <span className="text-on-surface-variant">· {soNhanXet} nhận xét</span>
          ) : null}
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {DONG_SKELETON}
          {DONG_SKELETON}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-2 rounded-xl border border-outline-variant bg-surface-container-low px-4 py-4 text-sm text-on-surface-variant sm:flex-row sm:items-center sm:justify-between"
        >
          <span>Không tải được nhận xét: {error.message}</span>
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-11 rounded-lg border border-outline-variant px-3 text-sm font-medium text-on-surface transition hover:bg-surface-container-lowest sm:min-h-9"
            >
              Thử lại
            </button>
          ) : null}
        </div>
      ) : danhSach.length === 0 ? (
        <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-6 text-center text-sm text-on-surface-variant">
          Chưa có nhận xét nào.
        </p>
      ) : (
        <ul className="space-y-2">
          {danhSach.map((item, index) => {
            const nhanLoai = LOAI_NHAN[item.loai] || LOAI_NHAN.phong;
            return (
              <li
                key={`${item.hdks_ma || ''}-${item.loai || ''}-${item.ma_doi_tuong || ''}-${
                  item.thoi_diem || ''
                }-${index}`}
                className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest px-3 py-3 sm:px-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-on-surface">
                      {item.ten_khach || 'Khách'}
                    </span>
                    <SaoDanhGia giaTri={item.sao || 0} />
                  </div>
                  <span className="text-xs text-on-surface-variant">
                    {formatThoiDiem(item.thoi_diem) || ''}
                  </span>
                </div>

                {hienDoiTuong ? (
                  <p className="mt-1 inline-flex max-w-full items-center gap-1 rounded-full bg-surface-container px-2 py-0.5 text-xs font-medium text-on-surface-variant">
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      {nhanLoai.icon}
                    </span>
                    <span className="min-w-0 truncate">
                      {item.doi_tuong || nhanLoai.nhan}
                    </span>
                  </p>
                ) : null}

                {item.noi_dung ? (
                  <p className="mt-1.5 whitespace-pre-line break-words text-sm text-on-surface">
                    {item.noi_dung}
                  </p>
                ) : (
                  <p className="mt-1.5 text-sm italic text-on-surface-variant">
                    Khách chỉ chấm điểm, không để lại lời nhắn.
                  </p>
                )}

                <AnhDanhGia danhSach={item.hinh_anh} kichThuoc="sm" className="mt-2" />

                {item.phan_hoi ? (
                  <div className="mt-2 rounded-lg border-l-4 border-primary/60 bg-primary-container/10 px-3 py-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                      Phản hồi từ khách sạn
                      {item.phan_hoi_thoidiem
                        ? ` · ${formatThoiDiem(item.phan_hoi_thoidiem)}`
                        : ''}
                    </p>
                    <p className="mt-0.5 whitespace-pre-line break-words text-sm text-on-surface">
                      {item.phan_hoi}
                    </p>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !error && danhSach.length > 0 ? (
        <Pagination
          page={page}
          pageSize={meta.pageSize}
          total={meta.total}
          totalPages={meta.totalPages}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange || undefined}
          compact
          stacked
        />
      ) : null}
    </section>
  );
};

export default DanhSachDanhGia;
