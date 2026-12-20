// src/components/danhgia/TomTatDanhGia.jsx
import SaoDanhGia from './SaoDanhGia';

/**
 * Bốn tiêu chí công khai của một khách sạn (`DG-11`): điểm trung bình + số nhận xét.
 * `diem_trung_binh` là `khachsan.ks_danhgia` (trung bình sao **phòng** toàn khách sạn,
 * `DG-04`); ba mục còn lại tính lúc đọc (`DG-15`).
 */
const MUC_TIEU_CHI = [
  {
    khoa: 'diem_trung_binh',
    soKhoa: 'so_danh_gia_phong',
    nhan: 'Phòng',
    icon: 'meeting_room',
    loai: 'phong',
  },
  {
    khoa: 'diem_dichvu',
    soKhoa: 'so_danh_gia_dichvu',
    nhan: 'Dịch vụ',
    icon: 'room_service',
    loai: 'dichvu',
  },
  {
    khoa: 'diem_vesinh',
    soKhoa: 'so_danh_gia_vesinh',
    nhan: 'Vệ sinh',
    icon: 'cleaning_services',
    loai: 'vesinh',
  },
  {
    khoa: 'diem_phucvu',
    soKhoa: 'so_danh_gia_phucvu',
    nhan: 'Phục vụ',
    icon: 'support_agent',
    loai: 'phucvu',
  },
];

/** Điểm 0/`null`/chuỗi rác ⇒ 0 (coi như chưa có đánh giá). */
const docDiem = (value) => {
  const so = Number(value);
  return Number.isFinite(so) && so > 0 ? so : 0;
};

const docSo = (value) => {
  const so = Number(value);
  return Number.isFinite(so) && so > 0 ? so : 0;
};

const dinhDangDiem = (so) => so.toFixed(1);

/**
 * Tóm tắt đánh giá của **khách sạn** (4 tiêu chí) và của **phòng đang xem** — chỉ nhận
 * props, không gọi API (FE-CP-01). Dữ liệu lấy từ `meta` của hai endpoint công khai
 * (`useDanhGiaCongKhai`), nên không phát sinh request riêng.
 *
 * @param {{tomTat?:?object, tomTatPhong?:?object, dangLoc?:string,
 *          onChonTieuChi?:?(loai:string)=>void}} props
 * `onChonTieuChi` có ⇒ mỗi tiêu chí thành nút lọc (bấm lại để bỏ); tiêu chí chưa có
 * nhận xét thì không bấm được. `dangLoc` là `loai` đang lọc để tô nổi thẻ tương ứng.
 */
const TomTatDanhGia = ({
  tomTat = null,
  tomTatPhong = null,
  dangLoc = '',
  onChonTieuChi = null,
}) => {
  const diemKhachSan = docDiem(tomTat?.diem_trung_binh);
  // Điểm tổng `ks_danhgia` là trung bình sao **phòng**, nên đếm theo số nhận xét phòng cho khớp.
  const soKhachSan = docSo(tomTat?.so_danh_gia_phong);
  const diemPhong = docDiem(tomTatPhong?.diem_trung_binh);
  const soPhong = docSo(tomTatPhong?.so_danh_gia);

  return (
    <div className="grid gap-3 rounded-xl border border-outline-variant/60 bg-surface-container-low p-3 sm:p-4 xl:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-wrap items-start gap-x-6 gap-y-3">
        {/* Điểm tổng của khách sạn */}
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wide text-outline">Điểm khách sạn</p>
          <p className="flex items-baseline gap-1">
            <span className="text-3xl font-bold leading-none text-on-surface">
              {diemKhachSan ? dinhDangDiem(diemKhachSan) : '—'}
            </span>
            <span className="text-sm text-on-surface-variant">/5</span>
          </p>
          {diemKhachSan ? (
            <SaoDanhGia giaTri={Math.round(diemKhachSan)} className="mt-1" />
          ) : null}
          <p className="mt-0.5 text-xs text-on-surface-variant">
            {soKhachSan ? `${soKhachSan} nhận xét` : 'Chưa có nhận xét'}
          </p>
        </div>

        {/* Điểm riêng của phòng đang xem — tách khỏi điểm khách sạn để không nhầm */}
        <div className="min-w-0 border-outline-variant/60 sm:border-l sm:pl-6">
          <p className="text-[11px] uppercase tracking-wide text-outline">Phòng này</p>
          <p className="flex items-baseline gap-1">
            <span className="text-2xl font-semibold leading-none text-on-surface">
              {diemPhong ? dinhDangDiem(diemPhong) : '—'}
            </span>
            <span className="text-sm text-on-surface-variant">/5</span>
          </p>
          <p className="mt-0.5 text-xs text-on-surface-variant">
            {soPhong ? `${soPhong} nhận xét` : 'Chưa có nhận xét'}
          </p>
        </div>
      </div>

      {/* Bốn tiêu chí của khách sạn — bấm để lọc danh sách nhận xét theo tiêu chí đó */}
      <ul className="grid min-w-0 gap-2 sm:grid-cols-2 2xl:grid-cols-4">
        {MUC_TIEU_CHI.map((muc) => {
          const diem = docDiem(tomTat?.[muc.khoa]);
          const so = docSo(tomTat?.[muc.soKhoa]);
          const dangChon = dangLoc === muc.loai;
          const bamDuoc = Boolean(onChonTieuChi) && so > 0;
          const noiDung = (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex min-w-0 items-center gap-1 text-xs font-medium text-on-surface-variant">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {muc.icon}
                  </span>
                  <span className="truncate">{muc.nhan}</span>
                </span>
                <span className="shrink-0 text-xs font-semibold text-on-surface">
                  {diem ? `${dinhDangDiem(diem)}/5` : 'Chưa có'}
                </span>
              </div>
              <div
                className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-container"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-amber-500"
                  style={{ width: `${(diem / 5) * 100}%` }}
                />
              </div>
              <p className="mt-0.5 text-[11px] text-on-surface-variant">
                {so ? `${so} nhận xét` : 'Chưa có nhận xét'}
                {dangChon ? <span className="font-semibold text-primary"> · Đang xem</span> : null}
              </p>
            </>
          );

          return (
            <li key={muc.khoa} className="min-w-0">
              {bamDuoc ? (
                <button
                  type="button"
                  aria-pressed={dangChon}
                  onClick={() => onChonTieuChi(dangChon ? '' : muc.loai)}
                  title={
                    dangChon
                      ? `Bỏ lọc ${muc.nhan.toLowerCase()}`
                      : `Xem nhận xét ${muc.nhan.toLowerCase()}`
                  }
                  className={`w-full min-w-0 rounded-lg border px-2.5 py-2 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
                    dangChon
                      ? 'border-primary bg-primary/5'
                      : 'border-transparent bg-surface-container-lowest hover:border-primary/50 hover:bg-surface-container-low'
                  }`}
                >
                  {noiDung}
                </button>
              ) : (
                <div className="w-full min-w-0 rounded-lg bg-surface-container-lowest px-2.5 py-2">
                  {noiDung}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default TomTatDanhGia;
