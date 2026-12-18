// src/components/hotel/datphong/SuatPhongVatLy.jsx
import { formatNgay, formatThoiDiem } from '../../../utils/donDatPhong';
import DanhSachKhach from './DanhSachKhach';

const NHAN = 'text-xs uppercase tracking-wide text-outline';

/** Trạng thái một suất: chưa nhận → đang ở → đã trả (UC-KS-CHECKIN-01, `CI-10`). */
const trangThaiSuat = (suat) => {
  if (suat.checkout) {
    return {
      nhan: 'Đã trả phòng',
      icon: 'check_circle',
      lop: 'bg-emerald-500/15 text-emerald-700',
    };
  }
  if (suat.checkin) {
    return {
      nhan: 'Đang ở',
      icon: 'night_shelter',
      lop: 'bg-primary-container/15 text-primary',
    };
  }
  return {
    nhan: 'Chưa nhận phòng',
    icon: 'schedule',
    lop: 'bg-amber-500/15 text-amber-700',
  };
};

/**
 * Một **suất** = một phòng vật lý giữ nguyên cho mọi ngày/khung giờ của đơn
 * (UC-KS-CHECKIN-01). Hiện khung giờ, lần nhận/trả phòng thực tế và khách đã khai.
 *
 * Nút **Sửa khách** chỉ hiện khi suất đang ở; component chỉ gọi lại `onSuaKhach`,
 * không tự lưu (`CI-24`, FE-CP-01).
 *
 * @param {{suat:object, onSuaKhach?:((suat:object)=>void)|null}} props
 */
const SuatPhongVatLy = ({ suat, onSuaKhach = null }) => {
  const khungGio = Array.isArray(suat?.khung_gio) ? suat.khung_gio : [];
  const thai = trangThaiSuat(suat || {});
  const dangO = Boolean(suat?.checkin) && !suat?.checkout;

  return (
    <li className="overflow-hidden rounded-xl border border-outline-variant/60">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-outline-variant/60 bg-surface-container-low/60 px-3 py-2.5">
        <div className="min-w-0">
          <p className="break-words text-sm font-semibold text-on-surface">
            Suất {suat.don_vi} · {suat.phong_so || suat.phong_ma || '—'}
          </p>
          <p className="break-words text-xs text-on-surface-variant">{suat.phong_ten || ''}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${thai.lop}`}
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              {thai.icon}
            </span>
            {thai.nhan}
          </span>
          {dangO && onSuaKhach ? (
            <button
              type="button"
              onClick={() => onSuaKhach(suat)}
              className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-outline-variant px-3 text-xs font-semibold text-on-surface transition hover:bg-surface-container-low sm:min-h-9"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                edit
              </span>
              Sửa khách
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3 px-3 py-3 sm:grid-cols-2">
        <div className="min-w-0">
          <p className={NHAN}>Khung giờ</p>
          {khungGio.length ? (
            <ul className="mt-0.5 space-y-0.5 text-sm text-on-surface">
              {khungGio.map((kg, index) => (
                <li key={`${kg.kg_ma}-${kg.ngay}-${index}`} className="break-words">
                  {kg.kg_ten || kg.kg_ma} · {formatNgay(kg.ngay)} · {kg.gio_vao}–{kg.gio_ra}
                  {kg.qua_dem ? ' (+1 ngày)' : ''}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-0.5 text-sm text-on-surface-variant">—</p>
          )}
        </div>

        <div className="min-w-0 space-y-2">
          <div>
            <p className={NHAN}>Nhận phòng</p>
            <p className="mt-0.5 text-sm text-on-surface">
              {suat.checkin ? formatThoiDiem(suat.checkin.luc) || '—' : 'Chưa nhận phòng'}
              {suat.checkin?.so_khach
                ? ` · ${suat.checkin.so_khach}${
                    suat.phong_succhua ? `/${suat.phong_succhua}` : ''
                  } khách`
                : ''}
            </p>
            {suat.checkin?.ghi_chu ? (
              <p className="break-words text-xs text-on-surface-variant">{suat.checkin.ghi_chu}</p>
            ) : null}
          </div>
          <div>
            <p className={NHAN}>Trả phòng</p>
            <p className="mt-0.5 text-sm text-on-surface">
              {suat.checkout
                ? formatThoiDiem(suat.checkout.luc) || '—'
                : suat.checkin
                  ? 'Đang ở'
                  : '—'}
            </p>
            {suat.checkout?.ghi_chu ? (
              <p className="break-words text-xs text-on-surface-variant">{suat.checkout.ghi_chu}</p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="border-t border-outline-variant/60 px-3 py-3">
        <DanhSachKhach khach={suat.khach} daNhanPhong={Boolean(suat.checkin)} />
      </div>
    </li>
  );
};

export default SuatPhongVatLy;
