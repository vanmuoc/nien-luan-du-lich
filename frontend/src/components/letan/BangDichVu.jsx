// src/components/letan/BangDichVu.jsx
import {
  coTheHuyDv,
  coTheNhanDv,
  khoaDongDv,
  lopTrangThaiDv,
  lyDoKhoaDv,
  moTaSoLuotDv,
  nhanTrangThaiDv,
} from '../../utils/dichVuLeTan';

/**
 * Bảng dòng dịch vụ của tab "Dịch vụ" màn lễ tân (UC-KS-CHECKINDV-01 §6).
 *
 * - Chỉ nhận props, không gọi API (FE-CP-01).
 * - Tick được dòng **trong giờ phục vụ, đúng ngày và còn lượt** (`DVCI-06`); dòng khác bị
 *   khoá kèm lý do.
 * - Mỗi dòng một cột **Thao tác** duy nhất: nhận nhanh 1 lượt, hoặc huỷ lượt nhận cuối
 *   (chỉ trong cùng ngày — `DVCI-09`).
 * - Bảng cuộn ngang trong khung, ô tick dính trái (FE-RSP-13).
 *
 * @param {{
 *   items: object[],
 *   loading?: boolean,
 *   error?: string,
 *   chonKeys?: string[],
 *   dangHuy?: string,
 *   dangNhan?: string,
 *   onToggle?: (item: object) => void,
 *   onToggleTrang?: (checked: boolean) => void,
 *   onNhanMot?: (item: object) => void,
 *   onHuy?: (item: object) => void,
 *   onThuLai?: () => void,
 * }} props
 */

const O_DAU = 'sticky left-0 z-10 bg-surface-container-lowest group-hover:bg-surface-container-low';
const O_DAU_DAU_BANG = 'sticky left-0 z-10 bg-surface-container-low';

const BangDichVu = ({
  items = [],
  loading = false,
  error = '',
  chonKeys = [],
  dangHuy = '',
  dangNhan = '',
  onToggle,
  onToggleTrang,
  onNhanMot,
  onHuy,
  onThuLai,
}) => {
  const chonSet = new Set(chonKeys);
  const chonDuoc = items.filter(coTheNhanDv);
  const daChonHet =
    chonDuoc.length > 0 && chonDuoc.every((item) => chonSet.has(khoaDongDv(item)));

  if (loading && items.length === 0) {
    return (
      <div className="overflow-hidden rounded-xl border border-outline-variant/60">
        <div className="space-y-2 p-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-11 animate-pulse rounded-lg bg-surface-container" />
          ))}
        </div>
      </div>
    );
  }

  if (error && items.length === 0) {
    return (
      <div className="rounded-xl border border-error/40 bg-error-container/40 px-4 py-6 text-center text-sm text-on-error-container">
        <p>{error}</p>
        {onThuLai && (
          <button
            type="button"
            onClick={onThuLai}
            className="mt-3 min-h-11 rounded-lg border border-current/40 px-4 text-sm font-semibold"
          >
            Thử lại
          </button>
        )}
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-8 text-center text-sm text-on-surface-variant">
        Ngày này chưa có dòng dịch vụ nào cần phục vụ.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-outline-variant/60">
      <table className="w-full min-w-[56rem] border-collapse text-sm">
        <caption className="sr-only">Dòng dịch vụ của ngày đang xem</caption>
        <thead>
          <tr className="text-left text-on-surface">
            <th
              scope="col"
              className={`${O_DAU_DAU_BANG} w-10 border-b border-outline-variant/60 px-2 py-2`}
            >
              <input
                type="checkbox"
                checked={daChonHet}
                onChange={(event) => onToggleTrang?.(event.target.checked)}
                disabled={chonDuoc.length === 0}
                aria-label="Chọn mọi dòng dịch vụ nhận được trên trang"
                className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary disabled:opacity-40"
              />
            </th>
            <th scope="col" className="border-b border-outline-variant/60 px-3 py-2 font-semibold">
              Đơn
            </th>
            <th scope="col" className="border-b border-outline-variant/60 px-3 py-2 font-semibold">
              Khách
            </th>
            <th scope="col" className="border-b border-outline-variant/60 px-3 py-2 font-semibold">
              Dịch vụ
            </th>
            <th scope="col" className="border-b border-outline-variant/60 px-3 py-2 font-semibold">
              Khung giờ
            </th>
            <th
              scope="col"
              className="border-b border-outline-variant/60 px-3 py-2 text-right font-semibold"
            >
              Đã dùng
            </th>
            <th scope="col" className="border-b border-outline-variant/60 px-3 py-2 font-semibold">
              Trạng thái
            </th>
            <th scope="col" className="border-b border-outline-variant/60 px-3 py-2 font-semibold">
              Thao tác
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const khoa = khoaDongDv(item);
            const daChon = chonSet.has(khoa);
            const nhanDuoc = coTheNhanDv(item);
            const huyDuoc = coTheHuyDv(item) && item.checkin?.length > 0;
            const luotCuoi = huyDuoc ? item.checkin[item.checkin.length - 1] : null;
            const lyDo = nhanDuoc ? '' : lyDoKhoaDv(item);

            return (
              <tr
                key={khoa}
                className="group border-b border-outline-variant/40 align-top last:border-b-0 hover:bg-surface-container-low/60"
              >
                <td className={`${O_DAU} px-2 py-2`}>
                  <input
                    type="checkbox"
                    checked={daChon}
                    onChange={() => onToggle?.(item)}
                    disabled={!nhanDuoc}
                    aria-label={`Chọn dịch vụ ${item.dvks_ten} của đơn ${item.hdks_ma}`}
                    className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary disabled:opacity-40"
                  />
                </td>
                <td className="px-3 py-2 font-semibold text-on-surface">
                  <span className="whitespace-nowrap">{item.hdks_ma}</span>
                </td>
                <td className="px-3 py-2">
                  <p className="min-w-0 max-w-[16rem] truncate text-on-surface">
                    {item.hdks_tenkhach || '—'}
                  </p>
                  {item.hdks_sdt && (
                    <a
                      href={`tel:${item.hdks_sdt}`}
                      className="text-xs text-primary hover:underline"
                    >
                      {item.hdks_sdt}
                    </a>
                  )}
                </td>
                <td className="px-3 py-2 text-on-surface">
                  <p className="min-w-0 max-w-[16rem] truncate">{item.dvks_ten || item.dvks_ma}</p>
                  <p className="text-[11px] text-on-surface-variant">{item.dvks_ma}</p>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-on-surface-variant">
                  {item.khung_gio || '—'}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums text-on-surface">
                  {moTaSoLuotDv(item)}
                </td>
                <td className="px-3 py-2">
                  <span
                    className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${lopTrangThaiDv(
                      item
                    )}`}
                  >
                    {nhanTrangThaiDv(item)}
                  </span>
                  {lyDo && (
                    <p className="mt-1 text-[11px] text-on-surface-variant">{lyDo}</p>
                  )}
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {nhanDuoc && (
                      <button
                        type="button"
                        onClick={() => onNhanMot?.(item)}
                        disabled={Boolean(dangNhan)}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-semibold text-on-primary hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <span className="material-symbols-outlined text-[16px]">check</span>
                        {dangNhan === khoa ? 'Đang lưu…' : 'Nhận 1'}
                      </button>
                    )}
                    {huyDuoc && (
                      <button
                        type="button"
                        onClick={() => onHuy?.(item)}
                        disabled={Boolean(dangHuy)}
                        title={`Huỷ lượt nhận lúc ${String(luotCuoi?.luc ?? '').slice(11, 16)}`}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-outline-variant px-3 text-xs font-semibold text-on-surface hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <span className="material-symbols-outlined text-[16px]">undo</span>
                        {dangHuy === khoa ? 'Đang huỷ…' : 'Huỷ'}
                      </button>
                    )}
                    {!nhanDuoc && !huyDuoc && <span className="text-xs text-outline">—</span>}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default BangDichVu;
