// src/components/hotel/tracuuphong/DaiNgay.jsx
import { dsNgayGoiY, ngayCong, ngayIso, nhanNgayDangXem } from '../../../utils/traCuuPhong';

/**
 * Dải chọn ngày: 7 nút nhanh (hôm nay .. +6) + ô chọn ngày trong cửa sổ 60 ngày
 * (UC-KS-TRACUU-01 §6.3, TON-14). Không cho xem ngày quá khứ.
 */
const DaiNgay = ({ ngay, onChange }) => {
  const homNay = ngayIso();
  const toiDa = ngayCong(59);
  const dsNgay = dsNgayGoiY(homNay);

  const doi = (giaTri) => {
    if (giaTri && giaTri !== ngay) onChange(giaTri);
  };

  return (
    <section aria-label="Chọn ngày xem" className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {dsNgay.map((item) => {
          const dangChon = item.ngay === ngay;
          return (
            <button
              key={item.ngay}
              type="button"
              onClick={() => doi(item.ngay)}
              aria-pressed={dangChon}
              className={`min-h-11 rounded-lg border px-3 text-label-sm font-semibold transition-colors sm:min-h-9 ${
                dangChon
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
              }`}
            >
              <span className="block">{item.nhan}</span>
              <span
                className={`block text-[11px] font-normal ${
                  dangChon ? 'text-on-primary/80' : 'text-outline'
                }`}
              >
                {item.thu}
              </span>
            </button>
          );
        })}

        <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
          <button
            type="button"
            onClick={() => doi(ngayCong(-1, new Date(`${ngay}T00:00:00`)))}
            disabled={ngay <= homNay}
            aria-label="Ngày trước"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition-colors hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:w-9"
          >
            <span className="material-symbols-outlined text-[20px]">chevron_left</span>
          </button>
          <input
            type="date"
            value={ngay}
            min={homNay}
            max={toiDa}
            onChange={(event) => doi(event.target.value)}
            aria-label="Chọn ngày xem"
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container sm:min-h-9 sm:w-44 sm:flex-none"
          />
          <button
            type="button"
            onClick={() => doi(ngayCong(1, new Date(`${ngay}T00:00:00`)))}
            disabled={ngay >= toiDa}
            aria-label="Ngày sau"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition-colors hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:w-9"
          >
            <span className="material-symbols-outlined text-[20px]">chevron_right</span>
          </button>
        </div>
      </div>

      <p className="text-body-sm text-on-surface-variant">
        Đang xem: <strong className="text-on-surface">{nhanNgayDangXem(ngay)}</strong>
        <span className="text-outline"> · chỉ tra cứu từ hôm nay đến {toiDa}</span>
      </p>
    </section>
  );
};

export default DaiNgay;
