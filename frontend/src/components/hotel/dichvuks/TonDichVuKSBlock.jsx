// src/components/hotel/dichvuks/TonDichVuKSBlock.jsx

/** `2026-12-16` → `16/12`; chuỗi lạ giữ nguyên. */
const nhanNgay = (ngay) => {
  const [, month, day] = String(ngay || '').split('-');
  return day && month ? `${day}/${month}` : String(ngay || '—');
};

/** Nhãn tồn của một ngày: số còn lại / hết chỗ / không giới hạn. */
const nhanTon = (row) => {
  if (!row) return '—';
  if (row.con_lai === null || row.con_lai === undefined) return 'Không giới hạn';
  return Number(row.con_lai) > 0 ? `còn ${row.con_lai}` : 'Hết chỗ';
};

/**
 * Khối "Tồn n ngày tới" trong form dịch vụ của khách sạn (UC-KH-DATPHONG-02).
 *
 * - **Chỉ nhận props** (FE-CP-01): trang `DichVuKSCRUD` gọi hook `useTonDichVuKS`, component này
 *   chỉ vẽ. Đủ 3 trạng thái loading / rỗng / lỗi.
 * - `con_lai = null` (trần 0 của dữ liệu cũ) hiện "Không giới hạn", khớp cách trang khách xử lý.
 * - Dải ngày cuộn ngang **trong khối** để không đẩy form rộng ra ở màn hẹp.
 */
const TonDichVuKSBlock = ({ ton = null, loading = false, error = '', onRetry }) => {
  const dsNgay = Array.isArray(ton?.ton_theo_ngay) ? ton.ton_theo_ngay : [];
  const soNgay = dsNgay.length;

  return (
    <div className="rounded-xl border border-outline-variant/60 bg-surface-container-low px-3 py-2 md:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-label-sm font-medium text-on-surface">
          Tồn {soNgay || 7} ngày tới
          {ton?.toi_da > 0 && (
            <span className="ml-1 font-normal text-on-surface-variant">
              · trần {ton.toi_da} suất/ngày
            </span>
          )}
        </p>

        {error && (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg px-2 py-1 text-xs font-medium text-on-surface-variant underline decoration-dotted transition hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Thử lại
          </button>
        )}
      </div>

      {loading ? (
        <p className="mt-1 animate-pulse text-xs text-on-surface-variant" role="status">
          Đang tải tồn…
        </p>
      ) : error ? (
        <p className="mt-1 text-xs text-error" role="alert">
          {error}
        </p>
      ) : dsNgay.length === 0 ? (
        <p className="mt-1 text-xs text-on-surface-variant">
          Chưa có dữ liệu tồn — mọi ngày đang còn đủ trần.
        </p>
      ) : (
        <ul className="mt-1 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
          {dsNgay.map((row) => {
            const hetCho = row.con_lai !== null && Number(row.con_lai) <= 0;
            return (
              <li
                key={row.ngay}
                className={`shrink-0 rounded-lg border px-2 py-1 text-center ${
                  hetCho
                    ? 'border-error/40 bg-error/5'
                    : 'border-outline-variant/60 bg-surface-container-lowest'
                }`}
              >
                <span className="block text-[11px] text-outline">{nhanNgay(row.ngay)}</span>
                <span
                  className={`block text-xs font-medium ${
                    hetCho ? 'text-error' : 'text-on-surface'
                  }`}
                >
                  {nhanTon(row)}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-1 text-[11px] text-on-surface-variant">
        Chỉ để xem: tồn trừ dần khi có luồng đặt phòng; đổi số lượt/ngày không hồi tố các ngày đã
        phát sinh.
      </p>
    </div>
  );
};

export default TonDichVuKSBlock;
