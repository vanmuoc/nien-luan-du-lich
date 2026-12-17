// src/components/khachhang/ThanhTimKiemPhong.jsx
import { useId, useState } from "react";
import { homNayYmd } from "../../utils/giaHieuLuc";

/**
 * Thanh tìm kiếm phòng của trang `/phong` (UC-KH-TIMKIEM-01).
 *
 * Chỉ nhận props, không gọi API (FE-CP-01): danh sách gợi ý điểm đến do trang lấy qua
 * `useDiemDenGoiY` rồi truyền xuống; mọi thay đổi đẩy lên bằng `onDoi`/`onChonGoiY`.
 *
 * Ô “Điểm đến” là combobox có gợi ý (bàn phím: ↓ ↑ để chọn, Enter để lấy gợi ý, Esc để đóng).
 * Ngày nhận/trả dùng `input type="date"`; nhận = trả nghĩa là tìm trong đúng ngày đó
 * (sản phẩm bán theo khung giờ, không bán theo đêm).
 *
 * Bố cục: một cột dưới `lg`, từ `lg` xếp ngang và **co giãn hết hàng** — không đặt trần px,
 * không cuộn ngang từ 320px (FE-RSP-01..18).
 */
const NHAN_LOAI = { tinh: "Tỉnh/Thành", khach_san: "Khách sạn" };

const lopOF =
  "w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30";

const lopNhan = "mb-1 block text-xs font-semibold uppercase tracking-wide text-on-surface-variant";

const ThanhTimKiemPhong = ({
  giaTri,
  goiY = [],
  dangTaiGoiY = false,
  loiGoiY = "",
  loiNhap = "",
  coLoc = false,
  onDoi,
  onChonGoiY,
  onSubmit,
  onXoa,
}) => {
  const [moGoiY, setMoGoiY] = useState(false);
  const [chiSo, setChiSo] = useState(-1);
  const listId = useId();

  const chon = (item) => {
    onChonGoiY(item);
    setMoGoiY(false);
    setChiSo(-1);
  };

  const xuLyPhim = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setMoGoiY(true);
      setChiSo((truoc) => Math.min(truoc + 1, goiY.length - 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setChiSo((truoc) => Math.max(truoc - 1, -1));
      return;
    }
    if (event.key === "Escape") {
      setMoGoiY(false);
      setChiSo(-1);
      return;
    }
    if (event.key === "Enter" && moGoiY && chiSo >= 0 && goiY[chiSo]) {
      event.preventDefault();
      chon(goiY[chiSo]);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end"
    >
      {/* Điểm đến — combobox gợi ý tỉnh/thành + khách sạn */}
      <div className="min-w-0 flex-1 basis-64">
        <label htmlFor={`${listId}-diem-den`} className={lopNhan}>
          Điểm đến
        </label>
        <div
          className="relative"
          onFocus={() => setMoGoiY(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setMoGoiY(false);
          }}
        >
          <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-lg text-outline">
            location_on
          </span>
          <input
            id={`${listId}-diem-den`}
            type="text"
            role="combobox"
            aria-expanded={moGoiY}
            aria-controls={listId}
            aria-autocomplete="list"
            autoComplete="off"
            maxLength={50}
            value={giaTri.diemDen}
            placeholder="Thành phố, tỉnh hoặc khách sạn"
            onChange={(event) => {
              onDoi({ diemDen: event.target.value, chon: null });
              setMoGoiY(true);
              setChiSo(-1);
            }}
            onKeyDown={xuLyPhim}
            className={`${lopOF} pl-10`}
          />

          {moGoiY && (
            <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-auto rounded-xl border border-outline-variant bg-surface-container-lowest p-1 shadow-lg">
              {dangTaiGoiY && (
                <p className="px-3 py-2 text-sm text-on-surface-variant">Đang tìm điểm đến…</p>
              )}

              {!dangTaiGoiY && loiGoiY && (
                <p className="px-3 py-2 text-sm text-error">{loiGoiY}</p>
              )}

              {!dangTaiGoiY && !loiGoiY && goiY.length === 0 && (
                <p className="px-3 py-2 text-sm text-on-surface-variant">
                  {giaTri.diemDen.trim()
                    ? `Không có điểm đến nào khớp với “${giaTri.diemDen.trim()}”.`
                    : "Chưa có điểm đến nào đang mở bán."}
                </p>
              )}

              {!dangTaiGoiY && !loiGoiY && goiY.length > 0 && (
                <ul id={listId} role="listbox" aria-label="Gợi ý điểm đến" className="flex flex-col">
                  {goiY.map((item, index) => (
                    <li key={`${item.loai}-${item.ma}`}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={index === chiSo}
                        onMouseEnter={() => setChiSo(index)}
                        onClick={() => chon(item)}
                        className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition ${
                          index === chiSo ? "bg-primary/10" : "hover:bg-surface-container-low"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[20px] text-primary">
                          {item.loai === "tinh" ? "map" : "apartment"}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-on-surface">
                            {item.ten}
                          </span>
                          <span className="block truncate text-xs text-on-surface-variant">
                            {NHAN_LOAI[item.loai] || "Điểm đến"}
                            {item.th_ten && item.loai !== "tinh" ? ` · ${item.th_ten}` : ""}
                            {item.so_phong ? ` · ${item.so_phong} phòng` : ""}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Ngày nhận – trả phòng */}
      <div className="min-w-0 flex-1 basis-64">
        <span className={lopNhan}>Ngày nhận – Trả phòng</span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            aria-label="Ngày nhận phòng"
            min={homNayYmd()}
            value={giaTri.nhan}
            onChange={(event) => onDoi({ nhan: event.target.value })}
            className={lopOF}
          />
          <input
            type="date"
            aria-label="Ngày trả phòng"
            min={giaTri.nhan || homNayYmd()}
            value={giaTri.tra}
            onChange={(event) => onDoi({ tra: event.target.value })}
            className={lopOF}
          />
        </div>
      </div>

      {/* Số phòng – số người */}
      <div className="min-w-0 flex-1 basis-52">
        <span className={lopNhan}>Số phòng – Số người</span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            inputMode="numeric"
            aria-label="Số phòng"
            placeholder="Phòng"
            min="1"
            max="10"
            value={giaTri.soPhong}
            onChange={(event) => onDoi({ soPhong: event.target.value })}
            className={lopOF}
          />
          <input
            type="number"
            inputMode="numeric"
            aria-label="Số người"
            placeholder="Khách"
            min="1"
            max="50"
            value={giaTri.soNguoi}
            onChange={(event) => onDoi({ soNguoi: event.target.value })}
            className={lopOF}
          />
        </div>
      </div>

      <div className="flex min-w-0 gap-2 lg:shrink-0">
        <button
          type="submit"
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition hover:bg-primary-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:flex-none"
        >
          <span className="material-symbols-outlined text-[20px]">search</span>
          Tìm kiếm
        </button>
        {coLoc && (
          <button
            type="button"
            onClick={onXoa}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-outline-variant px-4 py-2.5 text-sm font-medium text-on-surface transition hover:bg-surface-container-low lg:flex-none"
          >
            <span className="material-symbols-outlined text-[18px]">filter_alt_off</span>
            Xoá
          </button>
        )}
      </div>

      {loiNhap && (
        <p role="alert" className="basis-full text-sm font-medium text-error">
          {loiNhap}
        </p>
      )}
    </form>
  );
};

export default ThanhTimKiemPhong;
