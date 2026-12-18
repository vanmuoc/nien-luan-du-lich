// src/components/hotel/datphong/ThePhongDaDat.jsx
import { formatNgay, formatTien } from '../../../utils/donDatPhong';

const NHAN = 'text-xs uppercase tracking-wide text-outline';

/**
 * Một phòng bán được của đơn (gom mọi dòng ngày/khung giờ) — UC-KS-DONHANG-01.
 *
 * Phần đầu thẻ có liên kết sang **trang phòng công khai** `/phong/:phongMa` (mở tab mới)
 * khi BE báo `cong_khai = true`. Phòng chưa được sàn duyệt công khai thì hiện chip khoá,
 * không tạo liên kết để khách sạn không mở phải trang 404.
 *
 * Chỉ nhận props, không gọi API (FE-CP-01).
 *
 * @param {{phong:{phong_ma:string, phong_ten?:string, phong_so?:string, cong_khai?:boolean,
 *          so_dong:number, tong_thanh_tien:number, tong_ks_nhan:number,
 *          dong:object[]}}} props
 */
const ThePhongDaDat = ({ phong }) => {
  const dong = Array.isArray(phong?.dong) ? phong.dong : [];
  const tenPhong = phong?.phong_ten || phong?.phong_ma || 'Phòng';
  const moTa = [phong?.phong_so ? `Số phòng ${phong.phong_so}` : '', phong?.phong_ma]
    .filter(Boolean)
    .join(' · ');
  const linkPhong = `/phong/${encodeURIComponent(phong.phong_ma)}`;

  return (
    <li className="overflow-hidden rounded-xl border border-outline-variant/60">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-outline-variant/60 bg-surface-container-low/60 px-3 py-2.5">
        <div className="min-w-0">
          <p className="break-words text-sm font-semibold text-on-surface">
            {phong.cong_khai === true ? (
              <a
                href={linkPhong}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 underline-offset-2 hover:text-primary hover:underline focus-visible:rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {tenPhong}
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">open_in_new</span>
              </a>
            ) : (
              tenPhong
            )}
          </p>
          <p className="text-xs text-on-surface-variant">
            {moTa} · {phong.so_dong} dòng đặt
          </p>
        </div>

        {phong.cong_khai === true ? (
          <a
            href={linkPhong}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-outline-variant px-3 text-xs font-semibold text-primary transition hover:bg-surface-container-low sm:min-h-9"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
              open_in_new
            </span>
            Xem trang phòng
          </a>
        ) : (
          <span
            title="Phòng chưa được sàn duyệt công khai nên khách chưa xem được trang phòng."
            className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2.5 py-1 text-xs font-medium text-on-surface-variant"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              lock
            </span>
            Chưa công khai
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[38rem] border-collapse text-sm">
          <caption className="sr-only">Các dòng đặt của phòng {tenPhong}</caption>
          <thead>
            <tr className="text-left text-xs text-on-surface-variant">
              <th
                scope="col"
                className="sticky left-0 z-10 bg-surface-container-lowest px-3 py-2 font-semibold"
              >
                Ngày
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Khung giờ
              </th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                SL
              </th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                Khách trả
              </th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                KS nhận
              </th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                Thành tiền
              </th>
            </tr>
          </thead>
          <tbody>
            {dong.map((row, index) => (
              <tr key={`${row.phong_ma}-${row.kg_ma}-${row.ngay}-${index}`}>
                <td className="sticky left-0 z-10 whitespace-nowrap border-t border-outline-variant/40 bg-surface-container-lowest px-3 py-2 tabular-nums text-on-surface">
                  {formatNgay(row.ngay)}
                </td>
                <td className="border-t border-outline-variant/40 px-3 py-2 text-on-surface">
                  {row.kg_ten || row.kg_ma}
                </td>
                <td className="border-t border-outline-variant/40 px-3 py-2 text-right tabular-nums text-on-surface">
                  {row.so_luong}
                </td>
                <td className="border-t border-outline-variant/40 px-3 py-2 text-right tabular-nums text-on-surface">
                  {formatTien(row.dongia)}
                </td>
                <td className="border-t border-outline-variant/40 px-3 py-2 text-right tabular-nums text-on-surface-variant">
                  {formatTien(row.giathue)}
                </td>
                <td className="border-t border-outline-variant/40 px-3 py-2 text-right font-semibold tabular-nums text-on-surface">
                  {formatTien(row.thanh_tien)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <dl className="flex flex-wrap items-center justify-end gap-x-5 gap-y-1 border-t border-outline-variant/60 px-3 py-2 text-sm">
        <div className="flex items-center gap-1.5">
          <dt className={NHAN}>Khách trả</dt>
          <dd className="font-semibold tabular-nums text-on-surface">
            {formatTien(phong.tong_thanh_tien)}
          </dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt className={NHAN}>KS nhận</dt>
          <dd className="font-semibold tabular-nums text-on-surface-variant">
            {formatTien(phong.tong_ks_nhan)}
          </dd>
        </div>
      </dl>
    </li>
  );
};

export default ThePhongDaDat;
