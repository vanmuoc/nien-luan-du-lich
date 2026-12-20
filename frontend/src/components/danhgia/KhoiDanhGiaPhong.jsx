// src/components/danhgia/KhoiDanhGiaPhong.jsx
import TomTatDanhGia from './TomTatDanhGia';
import DanhSachNhanXet from './DanhSachNhanXet';

/** Hai phạm vi nhận xét của trang chi tiết phòng (UC-KH-PHONG-01). */
export const TAB_PHONG = 'phong';
export const TAB_KHACH_SAN = 'khachsan';

/** Nhãn đọc được của 4 tiêu chí lọc (khớp `loai` trả về của danh sách khách sạn). */
const NHAN_TIEU_CHI = {
  phong: 'phòng',
  dichvu: 'dịch vụ',
  vesinh: 'vệ sinh',
  phucvu: 'phục vụ',
};

const NutTab = ({ dangChon, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={dangChon}
    className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:min-h-9 ${
      dangChon
        ? 'border-primary bg-primary text-on-primary'
        : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary/50 hover:text-primary'
    }`}
  >
    {children}
  </button>
);

/**
 * Khối “Đánh giá & nhận xét” của trang chi tiết phòng (chốt 20/12/2026).
 *
 * Gồm **tóm tắt 4 tiêu chí của khách sạn** (phòng, dịch vụ, vệ sinh, phục vụ) + điểm riêng
 * của phòng đang xem, và **hai tab**: “Phòng này” (nhận xét của đúng phòng) / “Toàn khách sạn”
 * (cả 4 loại nhận xét). Mỗi tab phân trang **phía server** và giữ trang riêng.
 *
 * Component chỉ nhận props, không gọi API (FE-CP-01): page gọi `useDanhGiaCongKhai` cho cả
 * hai phạm vi rồi truyền xuống; đổi tab chỉ đổi nguồn đang hiện.
 *
 * @param {{tab?:'phong'|'khachsan', onDoiTab?:(tab:string)=>void,
 *          tomTatKhachSan?:?object, tomTatPhong?:?object,
 *          phong?:?object, khachSan?:?object,
 *          dangLoc?:string, onChonTieuChi?:(loai:string)=>void}} props
 * `dangLoc`/`onChonTieuChi` nối với hook của trang: bấm thẻ tiêu chí ở phần tóm tắt thì
 * chuyển sang tab “Toàn khách sạn” và lọc đúng loại đó (bấm lại = bỏ lọc).
 */
const KhoiDanhGiaPhong = ({
  tab = TAB_PHONG,
  onDoiTab,
  tomTatKhachSan = null,
  tomTatPhong = null,
  phong = null,
  khachSan = null,
  dangLoc = '',
  onChonTieuChi = null,
}) => {
  const dangXemKhachSan = tab === TAB_KHACH_SAN;
  const nguon = (dangXemKhachSan ? khachSan : phong) || {};
  const soPhong = Number(tomTatPhong?.so_danh_gia) || 0;
  const soKhachSan = Number(tomTatKhachSan?.so_danh_gia) || 0;
  const nhanLoc = NHAN_TIEU_CHI[dangLoc] || '';

  /** Đổi tab: về “Phòng này” thì bỏ lọc tiêu chí (bộ lọc chỉ thuộc danh sách khách sạn). */
  const doiTab = (next) => {
    if (next === TAB_PHONG && dangLoc) onChonTieuChi?.('');
    onDoiTab?.(next);
  };

  /** Bấm thẻ tiêu chí: chọn/bỏ lọc và luôn hiện danh sách toàn khách sạn. */
  const chonTieuChi = (loai) => {
    onChonTieuChi?.(loai || '');
    if (loai) onDoiTab?.(TAB_KHACH_SAN);
  };

  return (
    <section
      aria-labelledby="danh-gia-phong-heading"
      className="space-y-3 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4 sm:p-5"
    >
      <div className="min-w-0">
        <h2
          id="danh-gia-phong-heading"
          className="text-base font-semibold text-on-surface sm:text-lg"
        >
          Đánh giá &amp; nhận xét
        </h2>
        <p className="mt-0.5 text-sm text-on-surface-variant">
          Điểm của khách sạn theo 4 tiêu chí và cảm nhận của khách đã lưu trú.
        </p>
      </div>

      <TomTatDanhGia
        tomTat={tomTatKhachSan}
        tomTatPhong={tomTatPhong}
        dangLoc={dangLoc}
        onChonTieuChi={chonTieuChi}
      />

      <div role="group" aria-label="Phạm vi nhận xét" className="flex flex-wrap items-center gap-2">
        <NutTab dangChon={!dangXemKhachSan} onClick={() => doiTab(TAB_PHONG)}>
          Phòng này{soPhong ? ` (${soPhong})` : ''}
        </NutTab>
        <NutTab dangChon={dangXemKhachSan} onClick={() => doiTab(TAB_KHACH_SAN)}>
          Toàn khách sạn{soKhachSan ? ` (${soKhachSan})` : ''}
        </NutTab>

        {dangLoc ? (
          <span className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary/10 px-3 text-sm text-primary sm:min-h-9">
            Đang lọc: <strong className="font-semibold">{nhanLoc}</strong>
            <button
              type="button"
              onClick={() => onChonTieuChi?.('')}
              className="inline-flex min-h-11 items-center rounded-full px-1 font-medium underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:min-h-9"
            >
              Bỏ lọc
            </button>
          </span>
        ) : null}
      </div>

      <DanhSachNhanXet
        danhSach={nguon.duLieu || []}
        hienDoiTuong={dangXemKhachSan}
        loading={Boolean(nguon.loading)}
        error={nguon.error || null}
        meta={nguon.meta}
        page={nguon.page || 1}
        onPageChange={nguon.setPage}
        onPageSizeChange={nguon.setPageSize}
        onRetry={nguon.reload}
        emptyText={
          dangXemKhachSan
            ? dangLoc
              ? `Chưa có nhận xét về ${nhanLoc}.`
              : 'Khách sạn chưa có nhận xét nào.'
            : 'Phòng này chưa có nhận xét nào.'
        }
      />
    </section>
  );
};

export default KhoiDanhGiaPhong;
