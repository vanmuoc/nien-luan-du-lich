// src/components/danhgia/DanhSachNhanXet.jsx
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

const META_RONG = { page: 1, pageSize: 20, total: 0, totalPages: 0 };

/**
 * Danh sách nhận xét công khai **thuần hiển thị** (UC-KH-PHONG-01, UC-KH-KHACHSAN-01):
 * không có tiêu đề riêng, không gọi API — trang/khối cha truyền dữ liệu từ hook
 * `useDanhGiaCongKhai` xuống (FE-CP-01).
 *
 * Tên khách do BE trả **họ tên đầy đủ** (`DG-08`, chốt 20/12/2026).
 *
 * @param {{danhSach?:object[], hienDoiTuong?:boolean, loading?:boolean,
 *          error?:?object, meta?:object, page?:number,
 *          onPageChange?:(page:number)=>void, onPageSizeChange?:?((size:number)=>void),
 *          onRetry?:?(()=>void), emptyText?:string}} props
 * `hienDoiTuong` bật nhãn loại (phòng/dịch vụ/vệ sinh/phục vụ) — chỉ dùng cho danh sách
 * toàn khách sạn.
 */
const DanhSachNhanXet = ({
  danhSach = [],
  hienDoiTuong = false,
  loading = false,
  error = null,
  meta = META_RONG,
  page = 1,
  onPageChange,
  onPageSizeChange = null,
  onRetry = null,
  emptyText = 'Chưa có nhận xét nào.',
}) => {
  return (
    <>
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
          {emptyText}
        </p>
      ) : (
        <ul className="space-y-2">
          {danhSach.map((item, index) => {
            const nhanLoai = LOAI_NHAN[item.loai] || LOAI_NHAN.phong;

            return (
              <li
                key={`${item.loai || 'phong'}-${item.doi_tuong || ''}-${
                  item.thoi_diem || ''
                }-${index}`}
                className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest px-3 py-3 sm:px-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span
                      className="truncate text-sm font-semibold text-on-surface"
                      title={item.ten_khach || 'Khách'}
                    >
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
    </>
  );
};

export default DanhSachNhanXet;
