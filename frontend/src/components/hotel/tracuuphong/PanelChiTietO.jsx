// src/components/hotel/tracuuphong/PanelChiTietO.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { copyText } from '../../../utils/clipboard';
import { TRANG_THAI_O, TRANG_THAI_NHAN, chuoiTinhTrang, gioPhut, nhanNhan } from '../../../utils/traCuuPhong';
import { formatNgay, formatThoiDiem } from '../../../utils/donDatPhong';

const NHAN_TRANG_THAI = {
  [TRANG_THAI_O.TRONG]: 'Còn trống',
  [TRANG_THAI_O.DA_BAN]: 'Đã bán',
  [TRANG_THAI_O.GIU_CHO]: 'Đang giữ chỗ',
  [TRANG_THAI_O.KHONG_BAN]: 'Không bán',
  [TRANG_THAI_O.LOI_CAU_HINH]: 'Lỗi cấu hình',
};

const LOP_TRANG_THAI = {
  [TRANG_THAI_O.TRONG]: 'bg-tertiary-fixed/60 text-on-tertiary-fixed',
  [TRANG_THAI_O.DA_BAN]: 'bg-error-container text-on-error-container',
  [TRANG_THAI_O.GIU_CHO]: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  [TRANG_THAI_O.KHONG_BAN]: 'bg-surface-container text-on-surface-variant',
  [TRANG_THAI_O.LOI_CAU_HINH]: 'bg-error-container text-on-error-container',
};

const LOP_NUT_CHINH =
  'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-primary-container px-3 text-label-md font-semibold text-on-primary hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50';

const LOP_NUT_HUY =
  'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-error/50 px-3 text-label-md font-semibold text-error hover:bg-error-container/40 disabled:cursor-not-allowed disabled:opacity-50';

/** Nội dung chi tiết một ô — dùng chung cho panel nổi (< 2560px) và panel cạnh (≥ 2560px). */
export const NoiDungChiTiet = ({
  chiTiet,
  loading = false,
  error = '',
  onThuLai,
  onNhan,
  onTra,
  onHuyNhan,
  onHuyTra,
  xuLy = '',
  dangTaiSuat = false,
}) => {
  // Khoá của ô đang mở: trạng thái "đã sao chép" chỉ đúng cho đúng ô đó.
  const khoa = `${chiTiet?.phong?.phong_ma ?? ''}|${chiTiet?.kg?.kg_ma ?? ''}|${
    chiTiet?.ngay ?? ''
  }`;
  const [daChepKhoa, setDaChepKhoa] = useState('');
  const daChep = Boolean(khoa) && daChepKhoa === khoa;

  if (loading && !chiTiet) {
    return (
      <div className="space-y-3 p-4">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-16 animate-pulse rounded-lg bg-surface-container" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3 p-4">
        <p className="rounded-lg bg-error-container p-3 text-body-sm text-on-error-container">
          {error}
        </p>
        <button
          type="button"
          onClick={onThuLai}
          className="min-h-11 rounded-lg border border-outline-variant px-3 text-label-md font-semibold text-on-surface hover:bg-surface-container-low"
        >
          Thử lại
        </button>
      </div>
    );
  }

  if (!chiTiet) {
    return (
      <p className="p-4 text-body-sm text-outline">
        Bấm một ô trên lưới để xem chi tiết phòng, khung giờ và đơn đang chiếm.
      </p>
    );
  }

  const { phong, kg, don } = chiTiet;
  const daThanhToan = don?.hdks_trangthai_tt === 'DA_THANH_TOAN';
  const chuoi = chuoiTinhTrang(chiTiet);
  const trangThaiNhan = nhanNhan(chiTiet);
  const choNhan =
    chiTiet.nhan_trang_thai === TRANG_THAI_NHAN.CHUA_NHAN ||
    chiTiet.nhan_trang_thai === TRANG_THAI_NHAN.QUA_GIO;
  const dangO = chiTiet.nhan_trang_thai === TRANG_THAI_NHAN.DANG_O;
  const daTra = chiTiet.nhan_trang_thai === TRANG_THAI_NHAN.DA_TRA;
  const coThaoTac = Boolean(onNhan || onTra || onHuyNhan || onHuyTra);
  const khoaThaoTac = Boolean(xuLy) || dangTaiSuat;
  /** Suất của đúng ô đang xem — panel chỉ có `don`, cần thêm phòng để báo lỗi/khoá nút. */
  const suatCuaO = don
    ? { ...don, phong_so: phong.phong_so, phong_ma: phong.phong_ma }
    : null;

  const chep = async (value) => {
    const xong = await copyText(value);
    if (!xong) return;
    setDaChepKhoa(khoa);
    setTimeout(() => setDaChepKhoa(''), 2000);
  };

  return (
    <div className="space-y-4 p-4">
      <div className="min-w-0">
        <p className="text-label-sm font-label-sm text-outline">Phòng · Khung giờ · Ngày</p>
        <h3 className="mt-0.5 truncate text-headline-sm font-bold text-on-surface">
          {phong.phong_so || phong.phong_ten} · {kg.kg_ten}
        </h3>
        <p className="text-body-sm text-on-surface-variant">
          {phong.phong_ban_ten} · {phong.khu_ten} · Tầng {phong.tang_ten}
        </p>
        <p className="text-body-sm text-on-surface-variant">
          {formatNgay(chiTiet.ngay)} · {kg.gio}
          {kg.qua_dem ? ' (+1)' : ''}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full px-3 py-1 text-label-sm font-semibold ${
            LOP_TRANG_THAI[chiTiet.trang_thai] || LOP_TRANG_THAI[TRANG_THAI_O.KHONG_BAN]
          }`}
        >
          {NHAN_TRANG_THAI[chiTiet.trang_thai] || '—'}
        </span>
        {chiTiet.trang_thai === TRANG_THAI_O.DA_BAN && trangThaiNhan && (
          <span className="text-body-sm font-semibold text-on-surface">{trangThaiNhan}</span>
        )}
      </div>

      {chiTiet.trang_thai === TRANG_THAI_O.LOI_CAU_HINH && (
        <p className="rounded-lg bg-error-container p-3 text-body-sm text-on-error-container">
          Bảng giá khai {chiTiet.tran} suất nhưng nhóm chỉ có {chiTiet.so_phong_vat_ly} phòng vật
          lý nên bị chặn bán. Sửa `so_luong` ở bảng giá của phòng để mở lại.
        </p>
      )}

      {don ? (
        <section className="space-y-2 rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-3">
          <p className="text-label-sm font-label-sm text-outline">Đơn đang chiếm ô này</p>
          <p className="text-headline-sm font-bold text-on-surface">{don.hdks_ma}</p>

          <dl className="space-y-1 text-body-sm">
            <div className="flex flex-wrap gap-1">
              <dt className="text-outline">Khách:</dt>
              <dd className="min-w-0 text-on-surface">{don.hdks_tenkhach || '—'}</dd>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <dt className="text-outline">SĐT:</dt>
              <dd className="flex min-w-0 flex-wrap items-center gap-1.5">
                {don.hdks_sdt ? (
                  <>
                    <a
                      href={`tel:${don.hdks_sdt}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      {don.hdks_sdt}
                    </a>
                    <button
                      type="button"
                      onClick={() => chep(don.hdks_sdt)}
                      className="rounded border border-outline-variant px-1.5 py-0.5 text-[11px] text-on-surface hover:bg-surface-container-low"
                    >
                      Sao chép
                    </button>
                  </>
                ) : (
                  <span className="text-on-surface">—</span>
                )}
              </dd>
            </div>
            <div className="flex flex-wrap gap-1">
              <dt className="text-outline">Thanh toán:</dt>
              <dd className={daThanhToan ? 'text-tertiary' : 'text-secondary'}>
                {daThanhToan
                  ? 'Đã thanh toán'
                  : `Chưa thanh toán · giữ chỗ đến ${gioPhut(don.hdks_hanthanhtoan) || '—'}`}
              </dd>
            </div>
            <div className="flex flex-wrap gap-1">
              <dt className="text-outline">Lập lúc:</dt>
              <dd className="text-on-surface">{formatThoiDiem(don.hdks_thoidiemlaphd) || '—'}</dd>
            </div>
            <div className="flex flex-wrap gap-1">
              <dt className="text-outline">Số phòng vật lý của đơn:</dt>
              <dd className="text-on-surface">{don.so_phong_vat_ly_cua_don ?? '—'}</dd>
            </div>
            <div className="flex flex-wrap gap-1">
              <dt className="text-outline">Tổng suất phòng (phòng × ngày):</dt>
              <dd className="text-on-surface">{don.so_phong_cua_don ?? '—'}</dd>
            </div>
            <div className="flex flex-wrap gap-1">
              <dt className="text-outline">Suất đang xem:</dt>
              <dd className="text-on-surface">{don.don_vi ?? '—'}</dd>
            </div>
            <div className="flex flex-wrap gap-1">
              <dt className="text-outline">Nhận phòng:</dt>
              <dd className={don.checkin ? 'text-tertiary' : 'text-on-surface-variant'}>
                {don.checkin
                  ? `${formatThoiDiem(don.checkin.luc) || '—'} · ${don.checkin.so_khach} khách`
                  : 'Chưa nhận phòng'}
              </dd>
            </div>
            {don.checkin && (
              <div className="flex flex-wrap gap-1">
                <dt className="text-outline">Khách lưu trú:</dt>
                <dd className="min-w-0 text-on-surface">
                  {don.checkin.da_khai_khach
                    ? `${don.checkin.so_khach} khách${
                        don.checkin.khach_dai_dien ? ` · ${don.checkin.khach_dai_dien}` : ''
                      }`
                    : 'Chưa khai báo khách'}
                </dd>
              </div>
            )}
            {don.checkin?.ghi_chu && (
              <div className="flex flex-wrap gap-1">
                <dt className="text-outline">Ghi chú nhận phòng:</dt>
                <dd className="min-w-0 text-on-surface">{don.checkin.ghi_chu}</dd>
              </div>
            )}
            <div className="flex flex-wrap gap-1">
              <dt className="text-outline">Trả phòng:</dt>
              <dd className={don.checkout ? 'text-on-surface' : 'text-on-surface-variant'}>
                {don.checkout
                  ? formatThoiDiem(don.checkout.luc) || '—'
                  : don.checkin
                    ? 'Đang ở'
                    : '—'}
              </dd>
            </div>
            {don.checkout?.ghi_chu && (
              <div className="flex flex-wrap gap-1">
                <dt className="text-outline">Ghi chú trả phòng:</dt>
                <dd className="min-w-0 text-on-surface">{don.checkout.ghi_chu}</dd>
              </div>
            )}
          </dl>

          <Link
            to={`/hotel/dat-phong/${don.hdks_ma}`}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary-container px-3 text-label-md font-semibold text-on-primary hover:bg-primary"
          >
            <span className="material-symbols-outlined text-[18px]">open_in_new</span>
            Mở đơn {don.hdks_ma}
          </Link>
        </section>
      ) : (
        <p className="rounded-lg border border-dashed border-outline-variant p-3 text-body-sm text-outline">
          Ô này chưa có đơn nào chiếm.
        </p>
      )}

      {coThaoTac && don && chiTiet.trang_thai === TRANG_THAI_O.DA_BAN && (
        <section className="space-y-2 rounded-xl border border-primary/30 bg-primary-container/10 p-3">
          <p className="text-label-sm font-label-sm text-outline">Thao tác lễ tân</p>
          <p className="text-body-sm text-on-surface">
            {trangThaiNhan || 'Đã bán'}
            {don.don_vi ? ` · suất ${don.don_vi}` : ''}
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {choNhan && onNhan && (
              <button
                type="button"
                onClick={() => onNhan(suatCuaO)}
                disabled={khoaThaoTac}
                className={LOP_NUT_CHINH}
              >
                <span className="material-symbols-outlined text-[18px]">login</span>
                Nhận phòng
              </button>
            )}
            {dangO && onTra && (
              <button
                type="button"
                onClick={() => onTra(suatCuaO)}
                disabled={khoaThaoTac}
                className={LOP_NUT_CHINH}
              >
                <span className="material-symbols-outlined text-[18px]">logout</span>
                Trả phòng
              </button>
            )}
            {dangO && onHuyNhan && (
              <button
                type="button"
                onClick={() => onHuyNhan(suatCuaO)}
                disabled={khoaThaoTac}
                className={LOP_NUT_HUY}
              >
                <span className="material-symbols-outlined text-[18px]">undo</span>
                Huỷ nhận phòng
              </button>
            )}
            {daTra && onHuyTra && (
              <button
                type="button"
                onClick={() => onHuyTra(suatCuaO)}
                disabled={khoaThaoTac}
                className={LOP_NUT_HUY}
              >
                <span className="material-symbols-outlined text-[18px]">undo</span>
                Huỷ trả phòng
              </button>
            )}
            {!choNhan && !dangO && !daTra && (
              <p className="text-body-sm text-on-surface-variant">
                Không có thao tác nhận/trả cho suất này.
              </p>
            )}
          </div>

          {dangTaiSuat && (
            <p className="text-[11px] text-outline">Đang tải suất phòng của đơn…</p>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={() => chep(chuoi)}
        disabled={!chuoi}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-outline-variant px-3 text-label-md font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-50"
      >
        <span className="material-symbols-outlined text-[18px]">
          {daChep ? 'check' : 'content_copy'}
        </span>
        {daChep ? 'Đã sao chép' : 'Sao chép tình trạng'}
      </button>
    </div>
  );
};

/**
 * Popup chi tiết ô cho màn < 2560px: **nổi giữa vùng nội dung** (mobile và desktop),
 * cao theo nội dung với trần 80dvh — FE-RSP-23.
 * (≥ 2560px dùng panel cạnh bảng — xem `TraCuuPhong.jsx`.)
 */
const PanelChiTietO = ({ open, onClose, children }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-y-0 right-0 z-40 flex items-center justify-center 4xl:hidden"
      style={{ left: "var(--sidebar-offset, 0px)" }}
    >
      <button
        type="button"
        aria-label="Đóng chi tiết"
        onClick={onClose}
        className="absolute inset-0 bg-inverse-surface/40"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Chi tiết ô phòng"
        className="relative flex max-h-[80dvh] w-full max-w-[min(92vw,28rem)] flex-col overflow-y-auto rounded-2xl bg-surface-container-lowest shadow-xl sm:max-w-[min(80%,28rem)]"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-outline-variant/60 bg-surface-container-lowest px-4 py-3">
          <h2 className="min-w-0 truncate text-label-md font-bold text-on-surface">
            Chi tiết ô phòng
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-outline hover:bg-surface-container-low hover:text-on-surface sm:h-9 sm:w-9"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export default PanelChiTietO;
