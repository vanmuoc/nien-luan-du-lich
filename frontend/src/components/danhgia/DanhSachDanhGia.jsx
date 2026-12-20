// src/components/danhgia/DanhSachDanhGia.jsx
import DanhSachNhanXet from './DanhSachNhanXet';

/** Bốn điểm trung bình hiển thị ở đầu danh sách; điểm phòng dùng cột `khachsan.ks_danhgia`. */
const DIEM_MUC = [
  { khoa: 'diem_trung_binh', nhan: 'phòng', icon: 'star' },
  { khoa: 'diem_dichvu', nhan: 'dịch vụ', icon: 'room_service' },
  { khoa: 'diem_vesinh', nhan: 'vệ sinh', icon: 'cleaning_services' },
  { khoa: 'diem_phucvu', nhan: 'phục vụ', icon: 'support_agent' },
];

/**
 * Khối nhận xét công khai **đầy đủ** của phòng/khách sạn (UC-KH-DANHGIA-01,
 * UC-KH-DANHGIA-02): tiêu đề + 4 điểm trung bình + danh sách phân trang.
 *
 * Dùng cho trang khách sạn (`ChiTietKhachSan.jsx`); trang chi tiết phòng dùng
 * `KhoiDanhGiaPhong` (tóm tắt 4 tiêu chí + 2 tab “Phòng này / Toàn khách sạn”).
 * Cả hai khối dùng chung `DanhSachNhanXet` để vẽ danh sách.
 *
 * Chỉ nhận props, không gọi API (FE-CP-01). Tên khách do BE trả **họ tên đầy đủ**
 * (`DG-08`, chốt 20/12/2026).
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
  meta = { page: 1, pageSize: 20, total: 0, totalPages: 0 },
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

      <DanhSachNhanXet
        danhSach={danhSach}
        hienDoiTuong={hienDoiTuong}
        loading={loading}
        error={error}
        meta={meta}
        page={page}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        onRetry={onRetry}
      />
    </section>
  );
};

export default DanhSachDanhGia;
