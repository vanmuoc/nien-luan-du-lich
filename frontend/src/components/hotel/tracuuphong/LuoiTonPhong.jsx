// src/components/hotel/tracuuphong/LuoiTonPhong.jsx
import { Fragment, useEffect, useRef, useState } from 'react';
import {
  TRANG_THAI_O,
  gomNhomPhong,
  lopO,
  nhanO,
} from '../../../utils/traCuuPhong';

/**
 * Lưới **phòng vật lý × khung giờ** của một ngày (UC-KS-TRACUU-01 §6.4).
 *
 * - Dòng = phòng vật lý; cột = khung giờ của khách sạn (đúng thứ tự `meta.khung_gio`).
 * - Nhóm theo Khu → Tầng → phòng bán được, tiêu đề nhóm ghi tên + số phòng + dải số.
 * - Bảng cuộn ngang, cột "Phòng" dính trái (FE-RSP: bảng `overflow-x-auto` + sticky).
 * - Ô vừa đổi trạng thái nháy nền 2 giây sau lần tự làm mới (TON-18).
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
                              </span>
                            </td>
                          </tr>
                        )}

                        {nhom.phong.map((phong) => (
                          <tr key={phong.phong_ma} className="border-b border-outline-variant/20">
                            <th
                              scope="row"
                              className="sticky left-0 z-10 bg-surface-container-lowest px-3 py-2 text-left align-middle"
                            >
                              <span className="block text-body-md font-semibold text-on-surface">
                                {phong.phong_so || phong.phong_ten}
                              </span>
                              <span className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] font-normal text-outline">
                                <span>Sức chứa {phong.phong_succhua ?? '—'}</span>
                                {phong.da_duyet === false && (
                                  <span className="rounded-full bg-error-container px-1.5 py-0.5 font-semibold text-on-error-container">
                                    Chưa duyệt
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
                                    {o?.trang_thai === TRANG_THAI_O.TRONG &&
                                      o?.tran !== null &&
                                      o?.tran !== undefined && (
                                        <span className="block text-[11px] font-normal opacity-80">
                                          trần {o.tran}
                                        </span>
                                      )}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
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
  );
};

export default LuoiTonPhong;
