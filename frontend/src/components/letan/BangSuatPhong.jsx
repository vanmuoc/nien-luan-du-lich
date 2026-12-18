// src/components/letan/BangSuatPhong.jsx
import {
  TRANG_THAI_SUAT,
  coTheChon,
  coTheNhan,
  dsKhungGioSuat,
  gioDaTra,
  gioHen,
  gioTraDuKien,
  khoaSuat,
  lopTrangThaiSuat,
  lyDoKhoaNhan,
  moTaCanhBaoSuat,
  moTaKhachSuat,
  moTaSoKhach,
  nhanTrangThaiSuat,
} from '../../utils/leTan';
import { gioPhut } from '../../utils/traCuuPhong';

/**
 * Bảng suất phòng của màn lễ tân (UC-KS-CHECKIN-01 §6.3, UC-KS-TRAPHONG-01 §6).
 *
 * - Chỉ nhận props, không gọi API (FE-CP-01).
 * - Một **suất** = một phòng vật lý (`pdd_donvi`) của một đơn; tick được khi chưa nhận
 *   phòng (để nhận) hoặc đang ở (để trả) — `CI-02`, `CI-13`.
 * - Mỗi suất **đã nhận phòng** hiện hai dòng giờ: `Nhận HH:MM` (thực tế) và `Trả HH:MM`
 *   (thực tế khi đã trả, còn lại là dự kiến) — `CI-29`.
 * - Bấm **bất kỳ chỗ nào trên dòng** (trừ ô tick, liên kết SĐT và cột thao tác) để mở hộp
 *   thoại khách lưu trú; dòng chưa nhận phòng thì không bấm được (`CI-29`).
 * - Bảng cuộn ngang trong khung, cột chọn/phòng dính trái (FE-RSP-13); một cột thao tác duy nhất.
 *
 * @param {{
 *   items: object[],
 *   ngay: string,
 *   chonKeys: string[],
 *   dangHuy: string,
 *   dangHuyTra: string,
 *   onToggle: (suat: object) => void,
 *   onToggleTrang: (checked: boolean) => void,
 *   onNhanMot: (suat: object) => void,
 *   onTraMot: (suat: object) => void,
 *   onHuy: (suat: object) => void,
 *   onHuyTra: (suat: object) => void,
 *   onXemKhach?: (suat: object) => void,
 * }} props
 */

const O_DAU = 'sticky left-0 z-10 bg-surface-container-lowest group-hover:bg-surface-container-low';
const O_DAU_DAU_BANG = 'sticky left-0 z-10 bg-surface-container-low';

const BangSuatPhong = ({
  items = [],
  ngay = '',
  chonKeys = [],
  dangHuy = '',
  dangHuyTra = '',
  onToggle,
  onToggleTrang,
  onNhanMot,
  onTraMot,
  onHuy,
  onHuyTra,
  onXemKhach,
}) => {
  const chonSet = new Set(chonKeys);
  const chonDuoc = items.filter(coTheChon);
  const daChonHet =
    chonDuoc.length > 0 && chonDuoc.every((suat) => chonSet.has(khoaSuat(suat)));

  return (
    <div className="overflow-x-auto rounded-xl border border-outline-variant/60">
      <table className="w-full min-w-[62rem] border-collapse text-sm">
        <caption className="sr-only">Suất phòng của ngày đang xem</caption>
        <thead>
          <tr className="text-left text-on-surface">
            <th scope="col" className={`${O_DAU_DAU_BANG} border-b border-outline-variant/60 px-2 py-2`}>
              <input
                type="checkbox"
                checked={daChonHet}
                onChange={(event) => onToggleTrang(event.target.checked)}
                disabled={chonDuoc.length === 0}
                aria-label="Chọn mọi suất nhận hoặc trả được trên trang"
                className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary disabled:opacity-40"
              />
            </th>
            <th scope="col" className="border-b border-outline-variant/60 px-3 py-2 font-semibold">
              Phòng
            </th>
            <th scope="col" className="border-b border-outline-variant/60 px-3 py-2 font-semibold">
              Khách
            </th>
            <th scope="col" className="border-b border-outline-variant/60 px-3 py-2 font-semibold">
              Khung giờ
            </th>
            <th scope="col" className="border-b border-outline-variant/60 px-3 py-2 text-right font-semibold">
              Khách / sức chứa
            </th>
            <th scope="col" className="border-b border-outline-variant/60 px-3 py-2 font-semibold">
              Trạng thái
            </th>
            <th scope="col" className="border-b border-outline-variant/60 px-3 py-2 font-semibold">
              Giờ hẹn
            </th>
            <th scope="col" className="border-b border-outline-variant/60 px-3 py-2 font-semibold">
              Thao tác
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((suat) => {
            const khoa = khoaSuat(suat);
            const daChon = chonSet.has(khoa);
            const canhBao = moTaCanhBaoSuat(suat);
            const khungGio = dsKhungGioSuat(suat, ngay);
            const dangONay = suat.trang_thai === TRANG_THAI_SUAT.DANG_O;
            const daTraRoi = suat.trang_thai === TRANG_THAI_SUAT.DA_TRA;
            // Suất đã thanh toán & chưa nhận: nút chỉ bấm được **trong cửa sổ nhận phòng**
            // (từ `nhan_tu` tới trước `nhan_den`) — `CI-30`.
            const choNhan =
              suat.trang_thai === TRANG_THAI_SUAT.CHO_NHAN ||
              suat.trang_thai === TRANG_THAI_SUAT.QUA_GIO;
            const nhanDuoc = coTheNhan(suat);
            const lyDoNhan = nhanDuoc
              ? ''
              : lyDoKhoaNhan(suat) || 'Chưa tới cửa sổ nhận phòng';
            // Giờ nhận thực tế + giờ trả (thực tế khi đã trả, còn lại là dự kiến) — CI-29.
            const gioNhan = gioPhut(suat.checkin?.luc);
            const daTraLuc = Boolean(suat.checkout?.luc);
            const gioTra = daTraLuc ? gioDaTra(suat) : gioTraDuKien(suat);
            // Chỉ suất đã nhận phòng mới có khách để xem (CI-29).
            const xemKhachDuoc = Boolean(suat.checkin) && Boolean(onXemKhach);
            const tenPhong = suat.phong_so || suat.phong_ma || `suất ${suat.don_vi}`;

            const moKhach = () => onXemKhach?.(suat);

            return (
              <tr
                key={khoa}
                onClick={xemKhachDuoc ? moKhach : undefined}
                onKeyDown={
                  xemKhachDuoc
                    ? (event) => {
                        // Ô tick/nút bên trong vẫn dùng Enter/Space của chúng.
                        if (event.target !== event.currentTarget) return;
                        if (event.key !== 'Enter' && event.key !== ' ') return;
                        event.preventDefault();
                        moKhach();
                      }
                    : undefined
                }
                tabIndex={xemKhachDuoc ? 0 : undefined}
                title={
                  xemKhachDuoc ? `Bấm để xem khách lưu trú của phòng ${tenPhong}` : undefined
                }
                aria-label={
                  xemKhachDuoc
                    ? `Xem khách lưu trú của phòng ${tenPhong}, suất ${suat.don_vi}`
                    : undefined
                }
                className={`group align-top transition-colors hover:bg-surface-container-low/60 ${
                  xemKhachDuoc ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary' : ''
                }`}
              >
                <td
                  onClick={(event) => event.stopPropagation()}
                  className={`${O_DAU} border-b border-outline-variant/40 px-2 py-2`}
                >
                  {coTheChon(suat) ? (
                    <input
                      type="checkbox"
                      checked={daChon}
                      onChange={() => onToggle(suat)}
                      aria-label={`Chọn suất ${suat.don_vi} của đơn ${suat.hdks_ma}`}
                      className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary"
                    />
                  ) : (
                    <span className="text-xs text-outline">—</span>
                  )}
                </td>

                <td className="border-b border-outline-variant/40 px-3 py-2">
                  <p className="font-semibold text-on-surface">
                    {suat.phong_so || suat.phong_ma}
                  </p>
                  <p className="text-xs text-on-surface-variant">{suat.phong_ten || '—'}</p>
                  <p className="text-xs text-outline">Suất {suat.don_vi}</p>
                </td>

                <td className="min-w-0 border-b border-outline-variant/40 px-3 py-2">
                  <p className="font-medium text-on-surface">{suat.hdks_tenkhach || '—'}</p>
                  {suat.hdks_sdt ? (
                    <a
                      href={`tel:${suat.hdks_sdt}`}
                      onClick={(event) => event.stopPropagation()}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      {suat.hdks_sdt}
                    </a>
                  ) : (
                    <p className="text-xs text-outline">Không có SĐT</p>
                  )}
                  <p className="text-xs text-outline">{suat.hdks_ma}</p>
                </td>

                <td className="border-b border-outline-variant/40 px-3 py-2">
                  <ul className="space-y-0.5">
                    {khungGio.length ? (
                      khungGio.map((kg) => (
                        <li key={kg.key} className="text-xs text-on-surface">
                          <span className="font-medium">{kg.kg_ten}</span>
                          <span className="text-on-surface-variant">
                            {' '}
                            · {kg.gio}
                            {kg.qua_dem ? ' (+1 ngày)' : ''}
                            {kg.hom_qua ? ' · hôm qua' : ''}
                          </span>
                        </li>
                      ))
                    ) : (
                      <li className="text-xs text-outline">—</li>
                    )}
                  </ul>
                </td>

                <td className="whitespace-nowrap border-b border-outline-variant/40 px-3 py-2 text-right tabular-nums">
                  {moTaSoKhach(suat)}
                  {suat.checkin && (
                    <p
                      className={`mt-0.5 whitespace-normal text-[11px] font-normal ${
                        xemKhachDuoc
                          ? 'text-primary underline decoration-dotted underline-offset-2'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      {moTaKhachSuat(suat)}
                    </p>
                  )}
                </td>

                <td className="border-b border-outline-variant/40 px-3 py-2">
                  <span
                    className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${lopTrangThaiSuat(
                      suat
                    )}`}
                  >
                    {nhanTrangThaiSuat(suat)}
                  </span>
                  {suat.checkin && (
                    <dl className="mt-1 space-y-0.5 text-xs tabular-nums text-on-surface-variant">
                      <div className="flex gap-1">
                        <dt className="text-outline">Nhận</dt>
                        <dd className="font-medium text-on-surface">{gioNhan || '—'}</dd>
                      </div>
                      <div className="flex gap-1">
                        <dt className="text-outline">Trả</dt>
                        <dd className="font-medium text-on-surface">
                          {gioTra || '—'}
                          {!daTraLuc && gioTra ? ' (dự kiến)' : ''}
                        </dd>
                      </div>
                    </dl>
                  )}
                  {canhBao.length > 0 && (
                    <ul className="mt-1 space-y-0.5">
                      {canhBao.map((dong) => (
                        <li key={dong} className="text-[11px] font-medium text-error">
                          {dong}
                        </li>
                      ))}
                    </ul>
                  )}
                </td>

                <td className="whitespace-nowrap border-b border-outline-variant/40 px-3 py-2 text-xs text-on-surface">
                  <p>{gioHen(suat) || '—'}</p>
                  {gioTraDuKien(suat) && (
                    <p className="text-[11px] text-on-surface-variant">
                      Trả {gioTraDuKien(suat)}
                    </p>
                  )}
                </td>

                <td
                  onClick={(event) => event.stopPropagation()}
                  className="border-b border-outline-variant/40 px-3 py-2"
                >
                  {choNhan ? (
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => onNhanMot(suat)}
                        disabled={!nhanDuoc}
                        title={lyDoNhan || undefined}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-primary-container px-3 text-xs font-semibold text-on-primary hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9"
                      >
                        <span className="material-symbols-outlined text-[18px]">login</span>
                        Nhận phòng
                      </button>
                      {!nhanDuoc && (
                        <p className="whitespace-normal text-[11px] font-medium text-error">
                          {lyDoNhan}
                        </p>
                      )}
                    </div>
                  ) : dangONay ? (
                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => onTraMot(suat)}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-primary px-3 text-xs font-semibold text-on-primary hover:bg-primary-container sm:min-h-9"
                      >
                        <span className="material-symbols-outlined text-[18px]">logout</span>
                        Trả phòng
                      </button>
                      <button
                        type="button"
                        onClick={() => onHuy(suat)}
                        disabled={dangHuy === khoa}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-error/40 px-3 text-xs font-semibold text-error hover:bg-error-container disabled:opacity-50 sm:min-h-9"
                      >
                        <span className="material-symbols-outlined text-[18px]">undo</span>
                        {dangHuy === khoa ? 'Đang huỷ…' : 'Huỷ nhận phòng'}
                      </button>
                    </div>
                  ) : daTraRoi ? (
                    <button
                      type="button"
                      onClick={() => onHuyTra(suat)}
                      disabled={dangHuyTra === khoa}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-outline-variant px-3 text-xs font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-50 sm:min-h-9"
                    >
                      <span className="material-symbols-outlined text-[18px]">undo</span>
                      {dangHuyTra === khoa ? 'Đang huỷ…' : 'Huỷ trả phòng'}
                    </button>
                  ) : (
                    <span className="text-xs text-outline">Chờ thanh toán</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default BangSuatPhong;
