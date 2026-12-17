// src/components/hotel/tracuuphong/BangDichVuTheoNgay.jsx
import { formatNgay } from '../../../utils/donDatPhong';
import { lopTonDichVu, nhanTonDichVu } from '../../../utils/traCuuPhong';

/** Thứ trong tuần ngắn của một ngày `YYYY-MM-DD`. */
const thuNgan = (ngay) => {
  const [nam, thang, ngayTrongThang] = String(ngay).split('-').map(Number);
  const date = new Date(nam, thang - 1, ngayTrongThang);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('vi-VN', { weekday: 'short' });
};

/**
 * Bảng dịch vụ × N ngày (UC-KS-TRACUU-01 §5.3, TON-17).
 * Chỉ đọc: tra cứu suất còn lại, không đặt hộ.
 */
const BangDichVuTheoNgay = ({ items = [], meta = null, loading = false, error = '', onThuLai }) => {
  const ngayList = items[0]?.ton_theo_ngay?.map((cell) => cell.ngay) ?? [];
  const soCot = ngayList.length + 1;

  return (
    <section className="space-y-2">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-headline-sm font-bold text-on-surface">Dịch vụ còn chỗ</h2>
          <p className="text-body-sm text-on-surface-variant">
            {meta?.tu_ngay && meta?.den_ngay
              ? `${formatNgay(meta.tu_ngay)} – ${formatNgay(meta.den_ngay)} (${meta.so_ngay} ngày)`
              : 'Chỉ tra cứu, không đặt hộ'}
          </p>
        </div>
        <span className="rounded-full bg-tertiary-fixed/40 px-3 py-1 text-label-sm font-semibold text-on-tertiary-fixed">
          Không giới hạn = trần 0
        </span>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-error-container p-3 text-body-sm text-on-error-container">
          <span>{error}</span>
          <button
            type="button"
            onClick={onThuLai}
            className="min-h-11 rounded-lg border border-on-error-container/40 px-3 font-semibold sm:min-h-9"
          >
            Thử lại
          </button>
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="h-32 animate-pulse rounded-xl bg-surface-container" />
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest p-6 text-center text-body-sm text-outline">
          Chưa có dịch vụ nào được gán cho khu của khách sạn.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-outline-variant/60 bg-surface-container-lowest">
          <table className="min-w-full border-collapse text-left">
            <caption className="sr-only">Suất còn lại của từng dịch vụ theo ngày</caption>
            <thead>
              <tr className="bg-surface-container-low">
                <th
                  scope="col"
                  className="sticky left-0 z-20 min-w-[12rem] border-b border-outline-variant/60 bg-surface-container-low px-3 py-2 text-label-sm font-label-sm text-on-surface-variant"
                >
                  Dịch vụ
                </th>
                {ngayList.map((ngay) => (
                  <th
                    key={ngay}
                    scope="col"
                    className="min-w-[6.5rem] border-b border-outline-variant/60 px-2 py-2 text-center text-label-sm font-label-sm text-on-surface-variant"
                  >
                    <span className="block text-on-surface">{formatNgay(ngay).slice(0, 5)}</span>
                    <span className="block text-[11px] font-normal text-outline">
                      {thuNgan(ngay)}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((dv) => (
                <tr key={dv.dvks_ma} className="border-b border-outline-variant/20 last:border-0">
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-surface-container-lowest px-3 py-2 text-left align-middle"
                  >
                    <span className="block text-body-md font-semibold text-on-surface">
                      {dv.dvks_ten}
                    </span>
                    <span className="block text-[11px] font-normal text-outline">
                      {dv.gio_phucvu ? `Phục vụ ${dv.gio_phucvu}` : 'Chưa khai giờ phục vụ'}
                      {dv.toi_da > 0 ? ` · trần ${dv.toi_da}/ngày` : ''}
                    </span>
                  </th>
                  {ngayList.map((ngay) => {
                    const cell = (dv.ton_theo_ngay || []).find((item) => item.ngay === ngay);
                    return (
                      <td
                        key={ngay}
                        title={`${dv.dvks_ten} · ${formatNgay(ngay)} · ${nhanTonDichVu(cell)}`}
                        className={`px-2 py-2 text-center align-middle text-body-sm font-semibold ${lopTonDichVu(
                          cell
                        )}`}
                      >
                        {nhanTonDichVu(cell)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {soCot > 1 && (
        <p className="text-[11px] text-outline">
          Bảng dùng chung nguồn tồn với màn đặt phòng của khách; số liệu làm mới mỗi 20 giây.
        </p>
      )}
    </section>
  );
};

export default BangDichVuTheoNgay;
