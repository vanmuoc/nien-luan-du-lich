// src/components/hotel/tracuuphong/LuoiTonPhong.jsx
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { gomNhomPhong, lopO, nhanO } from '../../../utils/traCuuPhong';
import XemTruocPhong from './XemTruocPhong';

/** Rê chuột vào tên phòng bao lâu thì mở thẻ xem trước (ms). */
const CHO_MO_XEM_TRUOC = 400;
/** Rời tên phòng/thẻ bao lâu thì đóng thẻ xem trước (ms). */
const CHO_DONG_XEM_TRUOC = 200;

/**
 * Lưới **phòng vật lý × khung giờ** của một ngày (UC-KS-TRACUU-01 §6.4).
 *
 * - Dòng = phòng vật lý; cột = khung giờ của khách sạn (đúng thứ tự `meta.khung_gio`).
 * - Nhóm theo Khu → Tầng → phòng bán được, tiêu đề nhóm ghi tên + số phòng + dải số.
 * - Bảng cuộn ngang, cột "Phòng" dính trái (FE-RSP: bảng `overflow-x-auto` + sticky).
 * - Ô đã bán chỉ hiện trạng thái nhận phòng (chờ nhận / quá giờ / đang ở / đã trả) — TON-21;
 *   **không** ghi tên khách trên ô (tên chỉ có ở panel chi tiết). Ô chờ nhận / quá giờ nền hổ
 *   phách, đang ở nền xanh dương, đã trả nền đỏ nhạt (TON-25); nhãn do BE suy ra, FE chỉ hiển thị.
 * - Ô vừa đổi trạng thái nháy nền 2 giây sau lần tự làm mới (TON-18).
 * - Tên phòng là nút mở **thẻ xem trước** kiểu trang khách (ảnh, loại, sức chứa, diện tích, tiện
 *   nghi, giá từ); bấm thẻ mở `/phong/:phongMa` ở tab mới (`TON-27`). Rê chuột mở tạm, bấm thì
 *   ghim thẻ cho tới khi bấm ra ngoài / `Esc`.
 */
const LuoiTonPhong = ({
  items = [],
  khungGio = [],
  onChonO,
  dangChon = null,
  ngay = '',
}) => {
  const truocRef = useRef(new Map());
  const [nhay, setNhay] = useState({});

  /** `{ phong, neo, ghim }` — `neo` là nút tên phòng để đặt thẻ cạnh đó. */
  const [xemTruoc, setXemTruoc] = useState(null);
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
      // Thẻ đã ghim thì chỉ đóng bằng bấm ra ngoài / `Esc` / bấm lại tên phòng.
      setXemTruoc((cu) => (cu && cu.ghim ? cu : null));
    }, CHO_DONG_XEM_TRUOC);
  }, [huyHen]);

  const henMo = (phong, neo) => {
    huyHen();
    henRef.current = window.setTimeout(() => {
      setXemTruoc((cu) => (cu?.ghim ? cu : { phong, neo, ghim: false }));
    }, CHO_MO_XEM_TRUOC);
  };

  const bamTenPhong = (phong, event) => {
    huyHen();
    const neo = event.currentTarget;
    setXemTruoc((cu) => {
      if (cu?.phong.phong_ma !== phong.phong_ma) return { phong, neo, ghim: true };
      // Đang là thẻ rê chuột ⇒ bấm để ghim; đã ghim rồi ⇒ bấm lần nữa để đóng.
      return cu.ghim ? null : { ...cu, ghim: true };
    });
  };

  // Phòng không còn trong trang hiện tại ⇒ ẩn thẻ mà không setState trong effect.
  const xemTruocHienThi =
    xemTruoc && items.some((phong) => phong.phong_ma === xemTruoc.phong.phong_ma)
      ? xemTruoc
      : null;

  useEffect(() => {
    if (!xemTruocHienThi) return undefined;
    const khiNhan = (event) => {
      if (event.key === 'Escape') setXemTruoc(null);
    };
    const khiBamNgoai = (event) => {
      const neo = xemTruocHienThi.neo;
      if (neo?.contains(event.target)) return;
      if (event.target.closest?.('[data-xem-truoc-phong]')) return;
      setXemTruoc(null);
    };
    window.addEventListener('keydown', khiNhan);
    document.addEventListener('pointerdown', khiBamNgoai);
    return () => {
      window.removeEventListener('keydown', khiNhan);
      document.removeEventListener('pointerdown', khiBamNgoai);
    };
  }, [xemTruocHienThi]);

  useEffect(() => {
    const moi = new Map();
    for (const phong of items) {
      for (const o of phong.o || []) {
        moi.set(`${phong.phong_ma}|${o.kg_ma}`, o.trang_thai);
      }
    }

    const doi = {};
    if (truocRef.current.size > 0) {
      for (const [khoa, trangThai] of moi) {
        const cu = truocRef.current.get(khoa);
        if (cu && cu !== trangThai) doi[khoa] = true;
      }
    }
    truocRef.current = moi;

    if (Object.keys(doi).length === 0) return undefined;
    // Đặt trong timer (không setState đồng bộ trong effect) — nháy 2 giây rồi tắt.
    const bat = setTimeout(() => setNhay(doi), 0);
    const tat = setTimeout(() => setNhay({}), 2000);
    return () => {
      clearTimeout(bat);
      clearTimeout(tat);
    };
  }, [items]);

  const khuList = gomNhomPhong(items);
  const soCot = khungGio.length + 1;

  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-outline-variant/60 bg-surface-container-lowest">
        <table className="min-w-full border-collapse text-left">
          <caption className="sr-only">
            Lưới phòng vật lý và khung giờ ngày {ngay}
          </caption>
          <thead>
            <tr className="bg-surface-container-low">
              <th
                scope="col"
                className="sticky left-0 z-20 min-w-[10rem] border-b border-outline-variant/60 bg-surface-container-low px-3 py-2 text-label-sm font-label-sm text-on-surface-variant"
              >
                Phòng
              </th>
              {khungGio.map((kg) => (
                <th
                  key={kg.kg_ma}
                  scope="col"
                  className="min-w-[7.5rem] border-b border-outline-variant/60 px-2 py-2 text-center text-label-sm font-label-sm text-on-surface-variant"
                >
                  <span className="block text-on-surface">{kg.kg_ten}</span>
                  <span className="block text-[11px] font-normal text-outline">
                    {kg.gio}
                    {kg.qua_dem ? ' (+1)' : ''}
                  </span>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {khuList.map((khu) => (
              <Fragment key={khu.khu_ma}>
                <tr>
                  <th
                    scope="colgroup"
                    colSpan={soCot}
                    className="border-b border-outline-variant/40 bg-surface-container px-3 py-2 text-left text-label-md font-label-md font-bold text-on-surface"
                  >
                    {khu.khu_ten}
                  </th>
                </tr>

                {khu.tang.map((tang) => (
                  <Fragment key={tang.tang_stt}>
                    <tr>
                      <th
                        scope="colgroup"
                        colSpan={soCot}
                        className="border-b border-outline-variant/30 bg-surface-container-low px-3 py-1.5 text-left text-label-sm font-label-sm text-on-surface-variant"
                      >
                        Tầng {tang.tang_ten}
                      </th>
                    </tr>

                    {tang.nhom.map((nhom) => {
                      // Phòng độc lập có `phong_ban_ma` = chính nó: tiêu đề nhóm sẽ lặp
                      // đúng tên phòng ở dòng dưới nên bỏ, chỉ giữ cho nhóm nhiều phòng.
                      const coTieuDeNhom =
                        nhom.phong.length > 1 || Boolean(nhom.phong[0]?.la_phong_con);
                      // `TON-29`: nhóm luôn hiện **đủ** phòng; phòng không khớp bộ lọc vẫn ở
                      // trong nhóm nên tiêu đề ghi thêm “1 khớp lọc”.
                      const soKhop = nhom.phong.filter(
                        (phong) => phong.khop_loc !== false
                      ).length;
                      const locMotPhan = soKhop < nhom.phong.length;

                      return (
                        <Fragment key={`${tang.tang_stt}-${nhom.ban_ma}`}>
                          {coTieuDeNhom && (
                            <tr>
                              <td
                                colSpan={soCot}
                                className="border-b border-outline-variant/20 px-3 pt-2 pb-1 text-body-sm font-semibold text-on-surface-variant"
                              >
                                {nhom.ban_ten} · {nhom.phong.length} phòng{' '}
                                <span className="font-normal text-outline">
                                  {nhom.phong[0]?.phong_so}
                                  {nhom.phong.length > 1
                                    ? `–${nhom.phong[nhom.phong.length - 1]?.phong_so}`
                                    : ''}
                                  {locMotPhan ? ` · ${soKhop} khớp lọc` : ''}
                                </span>
                              </td>
                            </tr>
                          )}

                          {nhom.phong.map((phong) => {
                            // `TON-31`: khi bộ lọc thu hẹp (tìm phòng / SĐT khách), tô nổi
                            // đúng phòng khớp để không phải dò trong cả nhóm.
                            const khop = locMotPhan && phong.khop_loc !== false;

                            return (
                              <tr
                                key={phong.phong_ma}
                                className={`border-b border-outline-variant/20 ${
                                  khop ? 'bg-primary-fixed' : ''
                                }`}
                              >
                              <th
                                scope="row"
                                className={`sticky left-0 z-10 px-3 py-2 text-left align-middle ${
                                  khop ? 'bg-primary-fixed' : 'bg-surface-container-lowest'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={(event) => bamTenPhong(phong, event)}
                                  onMouseEnter={(event) => henMo(phong, event.currentTarget)}
                                  onMouseLeave={henDong}
                                  aria-haspopup="dialog"
                                  aria-expanded={
                                    xemTruocHienThi?.phong.phong_ma === phong.phong_ma
                                  }
                                  aria-label={`Xem thông tin phòng ${
                                    phong.phong_so || phong.phong_ten
                                  }`}
                                  className="group flex max-w-full items-center gap-1 rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                >
                                  <span className="min-w-0 truncate text-body-md font-semibold text-on-surface underline-offset-2 group-hover:text-primary group-hover:underline">
                                    {phong.phong_so || phong.phong_ten}
                                  </span>
                                  <span
                                    className="material-symbols-outlined shrink-0 text-[15px] text-outline group-hover:text-primary"
                                    aria-hidden="true"
                                  >
                                    info
                                  </span>
                                </button>
                                <span className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] font-normal text-outline">
                                  <span>Sức chứa {phong.phong_succhua ?? '—'}</span>
                                  {khop && (
                                    <span className="rounded-full bg-primary px-1.5 py-0.5 font-semibold text-on-primary">
                                      Khớp lọc
                                    </span>
                                  )}
                                  {phong.da_duyet === false && (
                                    <span className="rounded-full bg-error-container px-1.5 py-0.5 font-semibold text-on-error-container">
                                      Chưa duyệt
                                    </span>
                                  )}
                                  {phong.vo_hieu && (
                                    <span className="rounded-full bg-surface-container-high px-1.5 py-0.5 font-semibold text-on-surface-variant">
                                      {phong.nhom_vo_hieu ? 'Vô hiệu theo nhóm' : 'Vô hiệu'}
                                    </span>
                                  )}
                                  {!phong.vo_hieu && phong.so_khung_gio_vo_hieu > 0 && (
                                    <span
                                      className="rounded-full bg-surface-container-high px-1.5 py-0.5 font-semibold text-on-surface-variant"
                                      title="Phòng còn bán ở các khung giờ khác"
                                    >
                                      Nghỉ {phong.so_khung_gio_vo_hieu}/{phong.so_khung_gio} khung
                                      giờ
                                    </span>
                                  )}
                                </span>
                              </th>

                              {khungGio.map((kg) => {
                                const o = (phong.o || []).find((item) => item.kg_ma === kg.kg_ma);
                                const khoa = `${phong.phong_ma}|${kg.kg_ma}`;
                                const dangChonO =
                                  dangChon?.phong_ma === phong.phong_ma &&
                                  dangChon?.kg_ma === kg.kg_ma;

                                return (
                                  <td key={kg.kg_ma} className="p-1 align-middle">
                                    <button
                                      type="button"
                                      onClick={() => onChonO?.(phong, kg)}
                                      title={`${phong.phong_so || phong.phong_ten} · ${kg.kg_ten} · ${kg.gio}`}
                                      className={lopO(o, {
                                        dangChon: dangChonO,
                                        nhay: Boolean(nhay[khoa]),
                                      })}
                                    >
                                      <span className="block truncate">{nhanO(o)}</span>
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                            );
                          })}
                        </Fragment>
                      );
                    })}
                  </Fragment>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {xemTruocHienThi && (
        <XemTruocPhong
          phong={xemTruocHienThi.phong}
          neo={xemTruocHienThi.neo}
          onDong={() => setXemTruoc(null)}
          onGiuChuot={huyHen}
          onRoiChuot={henDong}
        />
      )}
    </>
  );
};

export default LuoiTonPhong;
