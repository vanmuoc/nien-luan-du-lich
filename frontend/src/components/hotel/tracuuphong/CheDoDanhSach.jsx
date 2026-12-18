// src/components/hotel/tracuuphong/CheDoDanhSach.jsx
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Pagination from '../../common/Pagination';
import BangSuatPhong from '../../letan/BangSuatPhong';
import { useLeTan } from '../../../hooks/useLeTan';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import {
  LOC_TRANG_THAI,
  NHAN_TRANG_THAI_SUAT,
  coTheChon,
  coTheNhan,
  coTheTra,
  gomTheoDon,
  khoaSuat,
} from '../../../utils/leTan';
import { gioCapNhat } from '../../../utils/traCuuPhong';

const lopONhap =
  'min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary';

const lopNut =
  'min-h-11 rounded-lg border border-outline-variant px-3 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-container-low sm:min-h-9';

/** Thẻ tổng quan suất phòng (UC-KS-CHECKIN-01 §6.3) — dải riêng của chế độ danh sách. */
const THE_TONG_QUAN = [
  { key: 'tong_suat', nhan: 'Tổng suất', icon: 'event_seat', lop: 'text-on-surface' },
  { key: 'da_nhan', nhan: NHAN_TRANG_THAI_SUAT.DANG_O, icon: 'check_circle', lop: 'text-tertiary' },
  {
    key: 'cho_nhan',
    nhan: NHAN_TRANG_THAI_SUAT.CHO_NHAN,
    icon: 'hourglass_top',
    lop: 'text-secondary',
  },
  { key: 'qua_gio', nhan: NHAN_TRANG_THAI_SUAT.QUA_GIO, icon: 'alarm', lop: 'text-error' },
  {
    key: 'giu_cho',
    nhan: NHAN_TRANG_THAI_SUAT.GIU_CHO,
    icon: 'schedule',
    lop: 'text-on-surface-variant',
  },
  { key: 'da_tra', nhan: NHAN_TRANG_THAI_SUAT.DA_TRA, icon: 'logout', lop: 'text-on-surface-variant' },
  { key: 'tre_gio', nhan: 'Trễ giờ trả', icon: 'timer', lop: 'text-error' },
  { key: 'tong_khach', nhan: 'Tổng khách', icon: 'groups', lop: 'text-primary' },
];

/**
 * Chế độ **Danh sách suất** của màn tra cứu (UC-KS-CHECKIN-01) — chính là bảng lễ tân
 * đặt ngay trong trang tra cứu, để một người vừa xem lưới vừa nhận/trả phòng.
 *
 * - Khoá URL riêng: `s_page`, `s_pageSize`, `s_kg_ma`, `s_trang_thai`, `s_tre_gio`, `s_q`
 *   nên không đụng `page`/`pageSize` của lưới (chế độ kia vẫn giữ nguyên khi quay lại).
 * - Ngày dùng chung tham số `ngay` của trang.
 * - Tick nhiều suất rồi bấm Nhận/Trả: trang mở hộp thoại và gọi API (component không gọi
 *   API — FE-CP-01). Huỷ nhận/trả hỏi lại qua `useConfirm` ở trang.
 *
 * @param {object} props
 * @param {string} props.ngay ngày đang xem (`YYYY-MM-DD`)
 * @param {string} [props.xuLy] thao tác đang chạy (`huy-nhan`/`huy-tra`/…)
 * @param {string} [props.xuLyKhoa] `khoaSuat` của suất đang huỷ
 * @param {number} [props.refreshToken] tăng khi trang vừa nhận/trả/huỷ hoặc bấm cập nhật
 * @param {(dsSuat: object[]) => void} [props.onNhan]
 * @param {(dsSuat: object[]) => void} [props.onTra]
 * @param {(suat: object) => void} [props.onHuyNhan]
 * @param {(suat: object) => void} [props.onHuyTra]
 * @param {(suat: object) => void} [props.onXemKhach]
 */
const CheDoDanhSach = ({
  ngay,
  xuLy = '',
  xuLyKhoa = '',
  refreshToken = 0,
  onNhan,
  onTra,
  onHuyNhan,
  onHuyTra,
  onXemKhach,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const kgMa = searchParams.get('s_kg_ma') || '';
  const trangThai = searchParams.get('s_trang_thai') || '';
  const locTreGio = searchParams.get('s_tre_gio') === '1';
  const q = searchParams.get('s_q') || '';

  const boLoc = useMemo(() => {
    const loc = { ngay, kg_ma: kgMa, trang_thai: trangThai, q };
    if (locTreGio) loc.tre_gio = 1;
    return loc;
  }, [ngay, kgMa, trangThai, locTreGio, q]);

  const leTan = useLeTan(boLoc, { prefix: 's_' });

  const [search, setSearch] = useState(q);
  const searchTre = useDebouncedValue(search);
  const [chonKeys, setChonKeys] = useState([]);

  /** Ghi bộ lọc lên URL và luôn về trang 1 của **danh sách** (FE-PAG-05). */
  const capNhatLoc = useCallback(
    (partial) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(partial)) {
            if (value === '' || value === null || value === undefined) params.delete(key);
            else params.set(key, String(value));
          }
          params.set('s_page', '1');
          return params;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  // Đồng bộ ô tìm kiếm (debounce) lên URL.
  useEffect(() => {
    if (searchTre === q) return;
    capNhatLoc({ s_q: searchTre });
  }, [searchTre, q, capNhatLoc]);

  // Làm mới danh sách khi trang vừa thao tác nhận/trả hoặc bấm "Cập nhật ngay".
  const lamMoiDanhSach = leTan.refresh;
  const tokenTruoc = useRef(refreshToken);
  useEffect(() => {
    if (tokenTruoc.current === refreshToken) return;
    tokenTruoc.current = refreshToken;
    lamMoiDanhSach();
  }, [refreshToken, lamMoiDanhSach]);

  // Suất đã chọn thuộc trạng thái cũ sau khi nhận/trả ⇒ bỏ chọn ngay trong lượt render
  // (không setState trong effect — react-hooks/set-state-in-effect).
  const [tokenChon, setTokenChon] = useState(refreshToken);
  if (tokenChon !== refreshToken) {
    setTokenChon(refreshToken);
    setChonKeys([]);
  }

  const chonSet = useMemo(() => new Set(chonKeys), [chonKeys]);

  const suatChon = useMemo(
    () => leTan.items.filter((suat) => chonSet.has(khoaSuat(suat)) && coTheChon(suat)),
    [leTan.items, chonSet]
  );

  const suatNhan = useMemo(() => suatChon.filter(coTheNhan), [suatChon]);
  const suatTra = useMemo(() => suatChon.filter(coTheTra), [suatChon]);
  const nhomChon = useMemo(() => gomTheoDon(suatChon), [suatChon]);

  const toggle = useCallback((suat) => {
    const khoa = khoaSuat(suat);
    setChonKeys((prev) =>
      prev.includes(khoa) ? prev.filter((item) => item !== khoa) : [...prev, khoa]
    );
  }, []);

  const toggleTrang = useCallback(
    (checked) => {
      const trenTrang = leTan.items.filter(coTheChon).map(khoaSuat);
      setChonKeys((prev) =>
        checked
          ? [...new Set([...prev, ...trenTrang])]
          : prev.filter((khoa) => !trenTrang.includes(khoa))
      );
    },
    [leTan.items]
  );

  const nhanMot = useCallback(
    (suat) => {
      setChonKeys([khoaSuat(suat)]);
      onNhan?.([suat]);
    },
    [onNhan]
  );

  const traMot = useCallback(
    (suat) => {
      setChonKeys([khoaSuat(suat)]);
      onTra?.([suat]);
    },
    [onTra]
  );

  const xoaBoLoc = () => {
    setSearch('');
    setChonKeys([]);
    capNhatLoc({ s_kg_ma: '', s_trang_thai: '', s_tre_gio: '', s_q: '' });
  };

  const coBoLoc = Boolean(kgMa || trangThai || locTreGio || q);
  const dangTaiLanDau = leTan.loading && leTan.items.length === 0;
  const tongQuan = leTan.tongQuan ?? {};
  const dangHuy = xuLy === 'huy-nhan' ? xuLyKhoa : '';
  const dangHuyTra = xuLy === 'huy-tra' ? xuLyKhoa : '';

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-label-sm">
        <span className="text-body-sm text-on-surface-variant">
          {leTan.total} suất phòng trong ngày
        </span>
        {leTan.capNhatLuc && (
          <span className="rounded-full bg-surface-container px-3 py-1 text-on-surface-variant">
            Cập nhật lúc {gioCapNhat(leTan.capNhatLuc)}
          </span>
        )}
        {leTan.dangCapNhat && (
          <span className="rounded-full bg-primary-container/15 px-3 py-1 font-semibold text-primary">
            Đang cập nhật…
          </span>
        )}
        {leTan.error && leTan.items.length > 0 && (
          <span className="rounded-full bg-error-container px-3 py-1 font-semibold text-on-error-container">
            Mất kết nối, đang thử lại
          </span>
        )}
      </div>

      {/* ===== Dải thẻ suất phòng (8 thẻ) ===== */}
      <section
        aria-label="Tổng quan suất phòng"
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-8"
      >
        {THE_TONG_QUAN.map((the) => (
          <div
            key={the.key}
            className="min-w-0 rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-3"
          >
            <div className={`flex items-center gap-1.5 ${the.lop}`}>
              <span className="material-symbols-outlined text-[18px]">{the.icon}</span>
              <span className="truncate text-xs font-medium">{the.nhan}</span>
            </div>
            <p className="mt-1 text-xl font-bold tabular-nums text-on-surface">
              {Number(tongQuan[the.key] ?? 0)}
            </p>
          </div>
        ))}
      </section>

      {/* ===== Bộ lọc suất ===== */}
      <section aria-label="Bộ lọc suất phòng" className="space-y-2">
        <div className="grid grid-cols-1 gap-2 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm theo mã đơn, tên khách, SĐT hoặc số phòng…"
            aria-label="Tìm suất phòng"
            className={lopONhap}
          />

          <label className="min-w-0">
            <span className="sr-only">Khung giờ</span>
            <select
              value={kgMa}
              onChange={(event) => capNhatLoc({ s_kg_ma: event.target.value })}
              className={lopONhap}
            >
              <option value="">Tất cả khung giờ</option>
              {leTan.khungGio.map((kg) => (
                <option key={kg.kg_ma} value={kg.kg_ma}>
                  {kg.kg_ten} · {kg.gio}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {LOC_TRANG_THAI.map((item) => (
            <button
              key={item.value || 'all'}
              type="button"
              onClick={() => capNhatLoc({ s_trang_thai: item.value })}
              aria-pressed={trangThai === item.value}
              className={`min-h-11 rounded-lg border px-3 text-xs font-semibold transition-colors sm:min-h-9 ${
                trangThai === item.value
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => capNhatLoc({ s_tre_gio: locTreGio ? '' : 1 })}
            aria-pressed={locTreGio}
            className={`min-h-11 rounded-lg border px-3 text-xs font-semibold transition-colors sm:min-h-9 ${
              locTreGio
                ? 'border-error bg-error text-on-error'
                : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
            }`}
          >
            Trễ giờ trả
          </button>
          {coBoLoc && (
            <button type="button" onClick={xoaBoLoc} className={lopNut}>
              Xoá bộ lọc
            </button>
          )}
        </div>
      </section>

      {/* ===== Thanh chọn nhiều suất ===== */}
      {suatChon.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/40 bg-primary-container/10 p-2">
          <span className="text-sm font-semibold text-on-surface">
            Đã chọn {suatChon.length} suất · {nhomChon.length} đơn
            {suatTra.length > 0 && suatNhan.length > 0 ? ' (nhận + trả)' : ''}
          </span>
          {suatNhan.length > 0 && (
            <button
              type="button"
              onClick={() => onNhan?.(suatNhan)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-container"
            >
              <span className="material-symbols-outlined text-[18px]">login</span>
              Nhận phòng ({suatNhan.length})
            </button>
          )}
          {suatTra.length > 0 && (
            <button
              type="button"
              onClick={() => onTra?.(suatTra)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-container"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
              Trả phòng ({suatTra.length})
            </button>
          )}
          <button type="button" onClick={() => setChonKeys([])} className={lopNut}>
            Bỏ chọn
          </button>
        </div>
      )}

      {/* ===== Bảng suất (dùng chung component với màn lễ tân) ===== */}
      {dangTaiLanDau ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-16 animate-pulse rounded-lg bg-surface-container" />
          ))}
        </div>
      ) : leTan.error && leTan.items.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-error-container p-4 text-on-error-container">
          <span>{leTan.error}</span>
          <button
            type="button"
            onClick={leTan.refresh}
            className="min-h-11 rounded-lg border border-on-error-container/40 px-3 font-semibold"
          >
            Thử lại
          </button>
        </div>
      ) : leTan.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest p-8 text-center text-outline">
          <span className="material-symbols-outlined text-4xl">luggage</span>
          <p className="mt-2 text-sm text-on-surface">
            {coBoLoc ? 'Không có suất phù hợp bộ lọc' : 'Không có suất phòng nào trong ngày này'}
          </p>
          {coBoLoc && (
            <button type="button" onClick={xoaBoLoc} className={`${lopNut} mt-3`}>
              Xoá bộ lọc
            </button>
          )}
        </div>
      ) : (
        <>
          <BangSuatPhong
            items={leTan.items}
            ngay={ngay}
            chonKeys={chonKeys}
            dangHuy={dangHuy}
            dangHuyTra={dangHuyTra}
            onToggle={toggle}
            onToggleTrang={toggleTrang}
            onNhanMot={nhanMot}
            onTraMot={traMot}
            onHuy={onHuyNhan}
            onHuyTra={onHuyTra}
            onXemKhach={onXemKhach}
          />

          <Pagination
            page={leTan.page}
            pageSize={leTan.pageSize}
            total={leTan.total}
            totalPages={leTan.totalPages}
            onPageChange={leTan.setPage}
            onPageSizeChange={leTan.setPageSize}
          />

          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-outline">
            <span>Suất chưa nhận thì tick để nhận; suất đang ở tick để trả.</span>
            <span>Quá giờ chưa tới và trễ giờ trả chỉ cảnh báo, không tự huỷ đơn.</span>
            <span>Trả sớm không nhả suất đã bán; khách đánh giá được ngay sau khi trả.</span>
          </p>
        </>
      )}
    </div>
  );
};

export default CheDoDanhSach;
