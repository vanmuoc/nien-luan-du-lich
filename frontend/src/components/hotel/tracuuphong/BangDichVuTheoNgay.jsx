// src/components/hotel/tracuuphong/BangDichVuTheoNgay.jsx
import { useCallback, useEffect, useRef, useState } from 'react';
import { formatNgay } from '../../../utils/donDatPhong';
import { lopTonDichVu, nhanTonDichVu } from '../../../utils/traCuuPhong';
import XemTruocDichVu from './XemTruocDichVu';
import HopThoaiChiTietDichVu from './HopThoaiChiTietDichVu';

/** Rê chuột vào tên dịch vụ bao lâu thì mở thẻ xem trước (ms). */
const CHO_MO_XEM_TRUOC = 400;
/** Rời tên dịch vụ/thẻ bao lâu thì đóng thẻ xem trước (ms). */
const CHO_DONG_XEM_TRUOC = 200;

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
 *
 * Tên dịch vụ là nút mở **thẻ xem trước** (rê 400ms hoặc bấm để ghim) và **hộp thoại
 * chi tiết** ngay trong trang khách sạn (`TON-30`): rê chuột mở tạm, bấm tên ghim thẻ,
 * bấm thẻ (hoặc `Enter`/`Space` khi focus tên) mở hộp thoại; dữ liệu chi tiết đọc API
 * hotel-only sẵn có, không đổi hợp đồng `GET /api/ton-dich-vu-ks`.
 */
const BangDichVuTheoNgay = ({ items = [], meta = null, loading = false, error = '', onThuLai }) => {
  const ngayList = items[0]?.ton_theo_ngay?.map((cell) => cell.ngay) ?? [];
  const soCot = ngayList.length + 1;

  /** `{ dv, neo, ghim }` — `neo` là nút tên dịch vụ để đặt thẻ cạnh đó. */
  const [xemTruoc, setXemTruoc] = useState(null);
  /** Dịch vụ đang mở hộp thoại chi tiết (null = đóng). */
  const [hopThoai, setHopThoai] = useState(null);
  const henRef = useRef(0);

  const huyHen = useCallback(() => {
    if (henRef.current) window.clearTimeout(henRef.current);
    henRef.current = 0;
  }, []);

  // Rời trang khi còn hẹn giờ ⇒ không setState lên component đã unmount.
  useEffect(() => huyHen, [huyHen]);

  const henDong = useCallback(() => {
    huyHen();
    henRef.current = window.setTimeout(() => {
      // Thẻ đã ghim thì chỉ đóng bằng bấm ra ngoài / `Esc` / bấm lại tên dịch vụ.
      setXemTruoc((cu) => (cu && cu.ghim ? cu : null));
    }, CHO_DONG_XEM_TRUOC);
  }, [huyHen]);

  const henMo = (dv, neo) => {
    huyHen();
    henRef.current = window.setTimeout(() => {
      setXemTruoc((cu) => (cu?.ghim ? cu : { dv, neo, ghim: false }));
    }, CHO_MO_XEM_TRUOC);
  };

  const moHopThoai = (dv) => {
    huyHen();
    setXemTruoc(null);
    setHopThoai(dv);
  };

  const bamTen = (dv, event) => {
    huyHen();
    const neo = event.currentTarget;
    setXemTruoc((cu) => {
      if (cu?.dv.dvks_ma !== dv.dvks_ma) return { dv, neo, ghim: true };
      // Đang là thẻ rê chuột ⇒ bấm để ghim; đã ghim rồi ⇒ bấm lần nữa để đóng.
      return cu.ghim ? null : { ...cu, ghim: true };
    });
  };

  /** Bàn phím không rê chuột được: `Enter`/`Space` mở thẳng hộp thoại chi tiết. */
  const khiPhimTen = (dv, event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    moHopThoai(dv);
  };

  // Dịch vụ không còn trong trang hiện tại ⇒ ẩn thẻ mà không setState trong effect.
  const xemTruocHienThi =
    xemTruoc && items.some((dv) => dv.dvks_ma === xemTruoc.dv.dvks_ma) ? xemTruoc : null;

  useEffect(() => {
    if (!xemTruocHienThi) return undefined;
    const khiNhan = (event) => {
      if (event.key === 'Escape') setXemTruoc(null);
    };
    const khiBamNgoai = (event) => {
      const neo = xemTruocHienThi.neo;
      if (neo?.contains(event.target)) return;
      if (event.target.closest?.('[data-xem-truoc-dichvu]')) return;
      setXemTruoc(null);
    };
    window.addEventListener('keydown', khiNhan);
    document.addEventListener('pointerdown', khiBamNgoai);
    return () => {
      window.removeEventListener('keydown', khiNhan);
      document.removeEventListener('pointerdown', khiBamNgoai);
    };
  }, [xemTruocHienThi]);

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
                    <button
                      type="button"
                      onClick={(event) => bamTen(dv, event)}
                      onMouseEnter={(event) => henMo(dv, event.currentTarget)}
                      onMouseLeave={henDong}
                      onKeyDown={(event) => khiPhimTen(dv, event)}
                      aria-haspopup="dialog"
                      aria-expanded={
                        xemTruocHienThi?.dv.dvks_ma === dv.dvks_ma ||
                        hopThoai?.dvks_ma === dv.dvks_ma
                      }
                      aria-label={`Xem chi tiết dịch vụ ${dv.dvks_ten}`}
                      className="group flex max-w-full items-center gap-1 rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span className="min-w-0 truncate text-body-md font-semibold text-on-surface underline-offset-2 group-hover:text-primary group-hover:underline">
                        {dv.dvks_ten}
                      </span>
                      <span
                        className="material-symbols-outlined shrink-0 text-[15px] text-outline group-hover:text-primary"
                        aria-hidden="true"
                      >
                        info
                      </span>
                    </button>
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
          Bảng dùng chung nguồn tồn với màn đặt phòng của khách; số liệu làm mới mỗi 20 giây. Rê
          hoặc bấm tên dịch vụ để xem nhanh, bấm thẻ để mở chi tiết.
        </p>
      )}

      {xemTruocHienThi && (
        <XemTruocDichVu
          dichVu={xemTruocHienThi.dv}
          neo={xemTruocHienThi.neo}
          onGiuChuot={huyHen}
          onRoiChuot={henDong}
          onXemChiTiet={() => moHopThoai(xemTruocHienThi.dv)}
        />
      )}

      <HopThoaiChiTietDichVu
        key={hopThoai?.dvks_ma || 'dong'}
        isOpen={Boolean(hopThoai)}
        dvksMa={hopThoai?.dvks_ma || ''}
        tenDuPhong={hopThoai?.dvks_ten || ''}
        onClose={() => setHopThoai(null)}
      />
    </section>
  );
};

export default BangDichVuTheoNgay;
