// src/components/letan/KhuDichVu.jsx
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Pagination from '../common/Pagination';
import ToastNotification from '../common/Crud/ToastNotification';
import BangDichVu from './BangDichVu';
import HopThoaiNhanDichVu from './HopThoaiNhanDichVu';
import { useToast } from '../hotel/phong/phongShared';
import { useConfirm } from '../../contexts/ConfirmContext';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useLeTanDichVu } from '../../hooks/useLeTanDichVu';
import { checkinDvksService } from '../../services/khachsan/checkinDvksService';
import { toApiError } from '../../config/http';
import { CHU_KY_LAM_MOI_GIAY, ngayCong, ngayIso } from '../../utils/traCuuPhong';
import {
  LOC_TRANG_THAI_DV,
  coTheNhanDv,
  conLaiDv,
  gomTheoDonDv,
  khoaDongDv,
  moTaLoiDichVu,
  moTaNgayDv,
} from '../../utils/dichVuLeTan';

/** `Date.now()` ⇒ `HH:MM:SS`. */
const gioCapNhat = (moc) => {
  if (!moc) return '';
  const date = new Date(moc);
  const hai = (so) => String(so).padStart(2, '0');
  return `${hai(date.getHours())}:${hai(date.getMinutes())}:${hai(date.getSeconds())}`;
};

const lopONhap =
  'min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary';

const lopNut =
  'min-h-11 rounded-lg border border-outline-variant px-3 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-container-low sm:min-h-9';

/** Thẻ tổng quan đầu tab. */
const THE_TONG_QUAN = [
  { key: 'tong_dong', nhan: 'Dòng dịch vụ', icon: 'room_service' },
  { key: 'dang_dung', nhan: 'Trong giờ', icon: 'schedule' },
  { key: 'chua_dung', nhan: 'Chưa tới giờ', icon: 'hourglass_top' },
  { key: 'qua_gio', nhan: 'Quá giờ', icon: 'alarm' },
  { key: 'da_dung', nhan: 'Đã dùng đủ', icon: 'task_alt' },
];

/**
 * Tab "Dịch vụ" của màn lễ tân (UC-KS-CHECKINDV-01).
 *
 * - Danh sách dòng dịch vụ của một ngày (mặc định hôm nay), phân trang **phía server**,
 *   tự làm mới 20 giây khi tab hiện.
 * - Tick nhiều dòng rồi **Nhận dịch vụ**, hoặc bấm **Nhận 1** trên dòng; mỗi **đơn** gửi một
 *   `POST` (transaction theo đơn).
 * - Huỷ lượt nhận nhầm hỏi lại qua `useConfirm` (không dùng `window.confirm`).
 */
const KhuDichVu = () => {
  const confirm = useConfirm();
  const [toast, showToast] = useToast();

  const homNay = ngayIso();
  const [ngay, setNgay] = useState(homNay);
  const [trangThai, setTrangThai] = useState('');
  const [search, setSearch] = useState('');
  const searchTre = useDebouncedValue(search);

  const q = searchTre.trim();
  const boLoc = useMemo(
    () => ({ ngay, trang_thai: trangThai, q }),
    [ngay, trangThai, q]
  );

  const ds = useLeTanDichVu(boLoc);
  const taiLaiDichVu = ds.refresh;

  const [chonKeys, setChonKeys] = useState([]);
  const [dangNhan, setDangNhan] = useState('');
  const [dangHuy, setDangHuy] = useState('');

  const [hopThoai, setHopThoai] = useState(false);
  const [hopThoaiDong, setHopThoaiDong] = useState([]);
  const [soLuong, setSoLuong] = useState({});
  const [ghiChu, setGhiChu] = useState('');
  const [dangGui, setDangGui] = useState(false);
  const [loiHopThoai, setLoiHopThoai] = useState('');

  // Bộ lọc đổi ⇒ bỏ lựa chọn cũ để không gửi dòng không còn trên màn hình.
  const boLocTruoc = useRef(`${ngay}|${trangThai}|${q}`);
  useEffect(() => {
    const khoa = `${ngay}|${trangThai}|${q}`;
    if (boLocTruoc.current === khoa) return;
    boLocTruoc.current = khoa;
    setChonKeys([]);
  }, [ngay, trangThai, q]);

  const chonSet = useMemo(() => new Set(chonKeys), [chonKeys]);
  const dongChon = useMemo(
    () => ds.items.filter((item) => chonSet.has(khoaDongDv(item)) && coTheNhanDv(item)),
    [ds.items, chonSet]
  );
  const nhomHopThoai = useMemo(() => gomTheoDonDv(hopThoaiDong), [hopThoaiDong]);
  const soDonChon = useMemo(() => gomTheoDonDv(dongChon).length, [dongChon]);

  const toggle = useCallback((item) => {
    const khoa = khoaDongDv(item);
    setChonKeys((prev) =>
      prev.includes(khoa) ? prev.filter((value) => value !== khoa) : [...prev, khoa]
    );
  }, []);

  const toggleTrang = useCallback(
    (checked) => {
      const trenTrang = ds.items.filter(coTheNhanDv).map(khoaDongDv);
      setChonKeys((prev) => {
        if (!checked) return prev.filter((khoa) => !trenTrang.includes(khoa));
        const hop = new Set([...prev, ...trenTrang]);
        return [...hop];
      });
    },
    [ds.items]
  );

  /** Mở hộp thoại với **ảnh chụp** dòng đã chọn (tự làm mới phía sau không rút dòng ra). */
  const moHopThoai = useCallback(() => {
    if (!dongChon.length) return;
    const dsMoi = {};
    for (const item of dongChon) dsMoi[khoaDongDv(item)] = 1;
    setHopThoaiDong(dongChon);
    setSoLuong(dsMoi);
    setGhiChu('');
    setLoiHopThoai('');
    setHopThoai(true);
  }, [dongChon]);

  const dongHopThoai = useCallback(() => {
    if (dangGui) return;
    setHopThoai(false);
    setHopThoaiDong([]);
    setLoiHopThoai('');
  }, [dangGui]);

  const doiSoLuong = useCallback((khoa, value) => {
    setSoLuong((prev) => ({ ...prev, [khoa]: value }));
  }, []);

  /** Chuẩn hoá số lượt của hộp thoại; trả `null` khi có dòng sai. */
  const docSoLuong = useCallback(() => {
    const ketQua = new Map();
    for (const item of hopThoaiDong) {
      const khoa = khoaDongDv(item);
      const value = Number(soLuong[khoa]);
      const toiDa = conLaiDv(item);
      if (!Number.isInteger(value) || value < 1 || value > toiDa) return null;
      ketQua.set(khoa, value);
    }
    return ketQua;
  }, [hopThoaiDong, soLuong]);

  /** Gửi một `POST` cho mỗi đơn; dòng lỗi không chặn đơn khác. */
  const guiNhan = useCallback(async () => {
    if (dangGui || !hopThoaiDong.length) return;

    const daDoc = docSoLuong();
    if (!daDoc) {
      setLoiHopThoai('Số lượt nhận phải là số nguyên từ 1 đến số lượt còn lại của từng dòng');
      return;
    }

    setDangGui(true);
    setLoiHopThoai('');

    const daNhan = [];
    const loi = [];

    for (const don of nhomHopThoai) {
      const dongGui = don.dong.map((item) => ({
        dvksMa: item.dvks_ma,
        ngay: item.ngay,
        soLuong: daDoc.get(khoaDongDv(item)),
      }));

      try {
        const ketQua = await checkinDvksService.checkin(don.hdks_ma, {
          dong: dongGui,
          ghiChu: ghiChu.trim() || undefined,
        });
        daNhan.push(...(Array.isArray(ketQua?.checkin) ? ketQua.checkin : []));
      } catch (err) {
        const apiError = toApiError(err);
        loi.push({ hdks_ma: don.hdks_ma, message: moTaLoiDichVu(apiError, dongGui) });
      }
    }

    setDangGui(false);

    if (loi.length && !daNhan.length) {
      setLoiHopThoai(loi.map((item) => `Đơn ${item.hdks_ma}: ${item.message}`).join(' · '));
      return;
    }

    if (loi.length) {
      showToast(`Đã nhận ${daNhan.length} dòng, ${loi.length} đơn lỗi`, 'error');
    } else {
      const tongLuotNhan = daNhan.reduce((tong, item) => tong + Number(item.so_luong || 0), 0);
      showToast(`Đã nhận ${tongLuotNhan} lượt ở ${daNhan.length} dòng dịch vụ`, 'success');
    }

    setHopThoai(false);
    setHopThoaiDong([]);
    setChonKeys([]);
    taiLaiDichVu();
  }, [dangGui, hopThoaiDong, docSoLuong, nhomHopThoai, ghiChu, showToast, taiLaiDichVu]);

  /** Nhận nhanh **một** lượt của một dòng. */
  const nhanMot = useCallback(
    async (item) => {
      if (dangNhan) return;
      const khoa = khoaDongDv(item);
      setDangNhan(khoa);

      try {
        await checkinDvksService.checkin(item.hdks_ma, {
          dong: [{ dvksMa: item.dvks_ma, ngay: item.ngay, soLuong: 1 }],
        });
        showToast(`Đã nhận 1 lượt ${item.dvks_ten}`, 'success');
        setChonKeys((prev) => prev.filter((value) => value !== khoa));
        taiLaiDichVu();
      } catch (err) {
        showToast(toApiError(err).message, 'error');
      } finally {
        setDangNhan('');
      }
    },
    [dangNhan, showToast, taiLaiDichVu]
  );

  /** Huỷ lượt nhận **cuối** của một dòng (chỉ trong cùng ngày). */
  const huyLuot = useCallback(
    async (item) => {
      if (dangHuy) return;
      const luotCuoi = item.checkin?.[item.checkin.length - 1];
      if (!luotCuoi) return;

      const dongY = await confirm(
        `Huỷ lượt nhận "${item.dvks_ten}" lúc ${String(luotCuoi.luc ?? '').slice(11, 16)} ` +
          `của đơn ${item.hdks_ma}?`,
        { title: 'Huỷ lượt dịch vụ', confirmText: 'Huỷ lượt', danger: true }
      );
      if (!dongY) return;

      const khoa = khoaDongDv(item);
      setDangHuy(khoa);
      try {
        await checkinDvksService.huyCheckin(item.hdks_ma, {
          dvksMa: item.dvks_ma,
          ngay: item.ngay,
          donVi: luotCuoi.don_vi,
        });
        showToast('Đã huỷ lượt nhận dịch vụ', 'success');
        taiLaiDichVu();
      } catch (err) {
        showToast(toApiError(err).message, 'error');
      } finally {
        setDangHuy('');
      }
    },
    [dangHuy, confirm, showToast, taiLaiDichVu]
  );

  const tongQuan = ds.tongQuan ?? {};
  const dangTaiLanDau = ds.loading && ds.items.length === 0;
  const matKetNoi = Boolean(ds.error) && ds.items.length > 0;
  const coBoLoc = Boolean(trangThai || q || ngay !== homNay);

  return (
    <div className="space-y-4">
      {/* ===== Đầu tab ===== */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-on-surface sm:text-2xl">Dịch vụ trong ngày</h2>
          <p className="mt-1 text-sm text-on-surface-variant">
            Dịch vụ khách đã mua theo ngày, số lượt đã dùng và lượt còn lại. Chỉ nhận được
            đúng ngày và trong khung giờ phục vụ; tự cập nhật mỗi {CHU_KY_LAM_MOI_GIAY} giây.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ds.capNhatLuc && (
            <span className="rounded-full bg-surface-container px-3 py-1 text-xs text-on-surface-variant">
              Cập nhật lúc {gioCapNhat(ds.capNhatLuc)}
            </span>
          )}
          {ds.dangCapNhat && (
            <span className="rounded-full bg-primary-container/15 px-3 py-1 text-xs font-semibold text-primary">
              Đang cập nhật…
            </span>
          )}
          {matKetNoi && (
            <span className="rounded-full bg-error-container px-3 py-1 text-xs font-semibold text-on-error-container">
              Mất kết nối, đang thử lại
            </span>
          )}
          <button
            type="button"
            onClick={ds.refresh}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary-container px-4 text-sm font-semibold text-on-primary hover:bg-primary"
          >
            <span className="material-symbols-outlined text-[20px]">refresh</span>
            Cập nhật ngay
          </button>
        </div>
      </div>

      {/* ===== Thẻ tổng quan ===== */}
      <section
        aria-label="Tổng quan dịch vụ"
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5"
      >
        {THE_TONG_QUAN.map((the) => (
          <div
            key={the.key}
            className="min-w-0 rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-3"
          >
            <div className="flex items-center gap-1.5 text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px]">{the.icon}</span>
              <span className="truncate text-xs font-medium">{the.nhan}</span>
            </div>
            <p className="mt-1 text-xl font-bold tabular-nums text-on-surface">
              {Number(tongQuan[the.key] ?? 0)}
            </p>
          </div>
        ))}
      </section>

      {/* ===== Ngày + bộ lọc ===== */}
      <section aria-label="Bộ lọc dịch vụ" className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-on-surface">{moTaNgayDv(ngay)}</span>
          <button type="button" onClick={() => setNgay(ngayCong(-1))} className={lopNut}>
            Hôm qua
          </button>
          <button
            type="button"
            onClick={() => setNgay(homNay)}
            aria-pressed={ngay === homNay}
            className={lopNut}
          >
            Hôm nay
          </button>
          <button type="button" onClick={() => setNgay(ngayCong(1))} className={lopNut}>
            Ngày mai
          </button>
          <input
            type="date"
            value={ngay}
            min={ngayCong(-1)}
            max={ngayCong(30)}
            onChange={(event) => setNgay(event.target.value || homNay)}
            aria-label="Chọn ngày xem dịch vụ"
            className="min-h-11 min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary sm:min-h-9"
          />
        </div>

        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm theo mã đơn, tên khách, SĐT hoặc tên dịch vụ…"
            aria-label="Tìm dòng dịch vụ"
            className={`${lopONhap} md:flex-1`}
          />
          <p className="text-xs text-on-surface-variant">
            Tổng {Number(tongQuan.tong_luot ?? 0)} lượt · đã dùng{' '}
            {Number(tongQuan.luot_da_dung ?? 0)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {LOC_TRANG_THAI_DV.map((item) => (
            <button
              key={item.value || 'all'}
              type="button"
              onClick={() => setTrangThai(item.value)}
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
          {coBoLoc && (
            <button
              type="button"
              onClick={() => {
                setNgay(homNay);
                setTrangThai('');
                setSearch('');
              }}
              className={lopNut}
            >
              Xoá bộ lọc
            </button>
          )}
        </div>
      </section>

      {/* ===== Thanh chọn nhiều dòng ===== */}
      {dongChon.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/40 bg-primary-container/10 p-2">
          <span className="text-sm font-semibold text-on-surface">
            Đã chọn {dongChon.length} dòng · {soDonChon} đơn
          </span>
          <button
            type="button"
            onClick={moHopThoai}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-container"
          >
            <span className="material-symbols-outlined text-[18px]">room_service</span>
            Nhận dịch vụ ({dongChon.length})
          </button>
          <button type="button" onClick={() => setChonKeys([])} className={lopNut}>
            Bỏ chọn
          </button>
        </div>
      )}

      {matKetNoi && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-error-container p-3 text-sm text-on-error-container">
          <span>{ds.error}</span>
          <button
            type="button"
            onClick={ds.refresh}
            className="rounded-lg border border-current/30 px-2 py-1 text-xs font-semibold"
          >
            Thử lại
          </button>
        </div>
      )}

      <BangDichVu
        items={ds.items}
        loading={dangTaiLanDau}
        error={ds.error}
        chonKeys={chonKeys}
        dangHuy={dangHuy}
        dangNhan={dangNhan}
        onToggle={toggle}
        onToggleTrang={toggleTrang}
        onNhanMot={nhanMot}
        onHuy={huyLuot}
        onThuLai={ds.refresh}
      />

      <Pagination
        page={ds.page}
        pageSize={ds.pageSize}
        total={ds.total}
        totalPages={ds.totalPages}
        totalLabel="dòng"
        onPageChange={ds.setPage}
        onPageSizeChange={ds.setPageSize}
      />

      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-outline">
        <span>Chỉ dòng trong giờ phục vụ, đúng ngày và còn lượt mới tick được.</span>
        <span>Nhận/huỷ không đổi tiền, không đổi tồn dịch vụ và không đổi trạng thái đơn.</span>
        <span>Huỷ lượt nhận nhầm chỉ trong cùng ngày.</span>
      </p>

      <HopThoaiNhanDichVu
        isOpen={hopThoai}
        onClose={dongHopThoai}
        nhom={nhomHopThoai}
        soLuong={soLuong}
        onChangeSoLuong={doiSoLuong}
        ghiChu={ghiChu}
        onChangeGhiChu={setGhiChu}
        submitting={dangGui}
        error={loiHopThoai}
        onSubmit={guiNhan}
      />

      <ToastNotification toast={toast} />
    </div>
  );
};

export default KhuDichVu;
