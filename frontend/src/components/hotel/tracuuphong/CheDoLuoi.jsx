// src/components/hotel/tracuuphong/CheDoLuoi.jsx
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Pagination from '../../common/Pagination';
import TheTonPhong from './TheTonPhong';
import LuoiTonPhong from './LuoiTonPhong';
import PanelChiTietO, { NoiDungChiTiet } from './PanelChiTietO';
import { useTraCuuPhong } from '../../../hooks/useTraCuuPhong';
import { useColumnResize } from '../../../hooks/useColumnResize';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { tonPhongKSService } from '../../../services/khachsan/tonPhongKSService';
import { khuService } from '../../../services/khachsan/khuService';
import { tangService } from '../../../services/khachsan/tangService';
import { danhMucPhongService } from '../../../services/khachsan/danhMucPhongService';
import { toApiError } from '../../../config/http';
import { CHU_KY_LAM_MOI_GIAY, moTaCanhBao, nhanNgayDangXem } from '../../../utils/traCuuPhong';
import { formatNgay } from '../../../utils/donDatPhong';

const lopONhap =
  'min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container';

const lopNut =
  'min-h-11 rounded-lg border border-outline-variant px-3 text-label-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-low';

/**
 * Panel chi tiết ô cạnh lưới (≥ 2560px) kéo giãn được — TON-25.
 * Bề rộng nhớ qua `localStorage`, double-click về mặc định, phím ←/→ đổi 16px.
 */
const COT_CHI_TIET = {
  min: 300,
  max: 720,
  initial: 380,
  storageKey: 'hotel:tra-cuu-chi-tiet-width',
};

/**
 * Chế độ **Lưới phòng** của màn tra cứu (UC-KS-TRACUU-01 §6.4) — giữ nguyên lưới cũ,
 * thêm dải thẻ phòng và thao tác lễ tân trong panel chi tiết ô (TON-21).
 *
 * - Bộ lọc + phân trang của lưới dùng khoá URL riêng (`page`, `pageSize`, `khu_ma`…);
 *   chế độ danh sách dùng tiền tố `s_` nên hai chế độ không đụng nhau.
 * - Panel mở thì tự nạp lại chi tiết mỗi 20 giây (trạng thái nhận phòng do giờ server
 *   quyết định — TON-18, TON-21).
 * - Nút Nhận/Trả/Huỷ nằm **trong panel** và chỉ gọi callback của trang; trang lo gọi
 *   API nhận/trả (component không gọi API — FE-CP-01).
 *
 * @param {object} props
 * @param {string} props.ngay ngày đang xem (`YYYY-MM-DD`)
 * @param {(ngay:string) => void} [props.onDoiNgay] đổi ngày đang xem — dùng cho gợi ý
 *   “khách có đơn ngày khác” của bộ lọc SĐT (`TON-31`)
 * @param {string} [props.xuLy] thao tác đang chạy (`nhan`/`tra`/`huy-nhan`/`huy-tra`)
 * @param {boolean} [props.dangTaiSuat] đang hỏi suất phòng của đơn để mở hộp thoại
 * @param {(don:object) => void} [props.onNhanO]
 * @param {(don:object) => void} [props.onTraO]
 * @param {(don:object) => void} [props.onHuyNhanO]
 * @param {(don:object) => void} [props.onHuyTraO]
 * @param {(phongMa:string, kgMa?:string|null, kgTen?:string, laNhom?:boolean) => void} [props.onVoHieuO]
 *   vô hiệu từ hôm nay — có `kgMa` thì chỉ vô hiệu đúng khung giờ đó (`VH-09`)
 * @param {(phongMa:string, kgMa?:string|null) => void} [props.onMoLaiO]
 *   mở lại phòng / một khung giờ đang vô hiệu
 * @param {string} [props.xuLyVoHieu] mã phòng đang gọi vô hiệu/mở lại
 * @param {number} [props.refreshToken] tăng khi trang vừa nhận/trả/huỷ hoặc bấm cập nhật
 */
const CheDoLuoi = ({
  ngay,
  onDoiNgay,
  xuLy = '',
  dangTaiSuat = false,
  onNhanO,
  onTraO,
  onHuyNhanO,
  onHuyTraO,
  onVoHieuO,
  onMoLaiO,
  xuLyVoHieu = '',
  refreshToken = 0,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const khuMa = searchParams.get('khu_ma') || '';
  const tangStt = searchParams.get('tang_stt') || '';
  const dmpMa = searchParams.get('dmp_ma') || '';
  const q = searchParams.get('q') || '';
  // `TON-31`: SĐT khách đặt — bộ lọc **riêng** (AND với `q` và các bộ lọc khác).
  const sdt = searchParams.get('sdt') || '';
  const chiConTrong = searchParams.get('chi_con_trong') === '1';
  const chiDaDuyet = searchParams.get('chi_da_duyet') === '1';

  const boLoc = useMemo(
    () => ({
      ngay,
      khu_ma: khuMa,
      tang_stt: tangStt,
      dmp_ma: dmpMa,
      q,
      sdt,
      chi_con_trong: chiConTrong,
      chi_da_duyet: chiDaDuyet,
    }),
    [ngay, khuMa, tangStt, dmpMa, q, sdt, chiConTrong, chiDaDuyet]
  );

  const luoi = useTraCuuPhong(boLoc);
  const cotChiTiet = useColumnResize(COT_CHI_TIET);

  const [search, setSearch] = useState(q);
  const searchTre = useDebouncedValue(search);

  const [sdtInput, setSdtInput] = useState(sdt);
  const sdtTre = useDebouncedValue(sdtInput);

  const [khuList, setKhuList] = useState([]);
  const [danhMucList, setDanhMucList] = useState([]);
  const [tangTheoKhu, setTangTheoKhu] = useState({ khu_ma: '', list: [] });

  const [chon, setChon] = useState(null);
  const [chiTiet, setChiTiet] = useState(null);
  const [chiTietLoading, setChiTietLoading] = useState(false);
  const [chiTietError, setChiTietError] = useState('');
  const chiTietSeq = useRef(0);

  /** Ghi bộ lọc lên URL và luôn về trang 1 (FE-PAG-05). */
  const capNhatLoc = useCallback(
    (partial) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(partial)) {
            if (value === '' || value === false || value === null || value === undefined) {
              params.delete(key);
            } else {
              params.set(key, value === true ? '1' : String(value));
            }
          }
          params.set('page', '1');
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
    capNhatLoc({ q: searchTre });
  }, [searchTre, q, capNhatLoc]);

  // Ô SĐT khách cũng debounce rồi ghi `sdt` lên URL (`TON-31`).
  useEffect(() => {
    if (sdtTre === sdt) return;
    capNhatLoc({ sdt: sdtTre });
  }, [sdtTre, sdt, capNhatLoc]);

  // Danh mục cho bộ lọc: khu + danh mục phòng (lỗi danh mục không chặn trang).
  useEffect(() => {
    let ignore = false;
    khuService
      .getAllByKs()
      .then((data) => {
        if (!ignore) setKhuList(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!ignore) setKhuList([]);
      });
    danhMucPhongService
      .getAllByKs()
      .then((data) => {
        if (!ignore) setDanhMucList(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!ignore) setDanhMucList([]);
      });
    return () => {
      ignore = true;
    };
  }, []);

  // Tầng theo khu; gắn `khu_ma` vào kết quả để không hiện tầng của khu vừa rời.
  useEffect(() => {
    if (!khuMa) return undefined;
    let ignore = false;
    tangService
      .getAllByKhu(khuMa)
      .then((data) => {
        if (!ignore) setTangTheoKhu({ khu_ma: khuMa, list: Array.isArray(data) ? data : [] });
      })
      .catch(() => {
        if (!ignore) setTangTheoKhu({ khu_ma: khuMa, list: [] });
      });
    return () => {
      ignore = true;
    };
  }, [khuMa]);

  const tangList = khuMa && tangTheoKhu.khu_ma === khuMa ? tangTheoKhu.list : [];

  const taiChiTiet = useCallback(
    async (o) => {
      const ticket = ++chiTietSeq.current;
      setChiTietLoading(true);
      setChiTietError('');
      try {
        const data = await tonPhongKSService.getChiTietO({
          phong_ma: o.phong_ma,
          kg_ma: o.kg_ma,
          ngay,
        });
        if (ticket !== chiTietSeq.current) return;
        setChiTiet(data);
      } catch (error) {
        if (ticket === chiTietSeq.current) setChiTietError(toApiError(error).message);
      } finally {
        if (ticket === chiTietSeq.current) setChiTietLoading(false);
      }
    },
    [ngay]
  );

  // Mở/đổi ô, đổi ngày hoặc vừa nhận/trả phòng đều tải lại đúng ô đang chọn.
  useEffect(() => {
    if (!chon) return;
    // Tải chi tiết là việc của effect — cùng mẫu `useTonDichVuKS`.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    taiChiTiet(chon);
  }, [chon, taiChiTiet, refreshToken]);

  // Panel đang mở ⇒ nạp lại chi tiết mỗi chu kỳ để trạng thái nhận phòng không cũ (TON-21).
  useEffect(() => {
    if (!chon) return undefined;
    const id = setInterval(() => taiChiTiet(chon), CHU_KY_LAM_MOI_GIAY * 1000);
    return () => clearInterval(id);
  }, [chon, taiChiTiet]);

  // Làm mới lưới khi trang vừa thao tác nhận/trả hoặc bấm "Cập nhật ngay".
  const lamMoiLuoi = luoi.refresh;
  const tokenTruoc = useRef(refreshToken);
  useEffect(() => {
    if (tokenTruoc.current === refreshToken) return;
    tokenTruoc.current = refreshToken;
    lamMoiLuoi();
  }, [refreshToken, lamMoiLuoi]);

  const dongChiTiet = useCallback(() => {
    chiTietSeq.current += 1;
    setChon(null);
    setChiTietError('');
    setChiTietLoading(false);
  }, []);

  const moChiTiet = (phong, kg) => setChon({ phong_ma: phong.phong_ma, kg_ma: kg.kg_ma });

  // Esc đóng panel.
  useEffect(() => {
    if (!chon) return undefined;
    const khiNhan = (event) => {
      if (event.key === 'Escape') dongChiTiet();
    };
    window.addEventListener('keydown', khiNhan);
    return () => window.removeEventListener('keydown', khiNhan);
  }, [chon, dongChiTiet]);

  // Phòng không còn trong trang hiện tại ⇒ ẩn panel (A15) mà không setState trong effect.
  const chonHienThi = useMemo(() => {
    if (!chon) return null;
    const conTrong = luoi.items.some((phong) => phong.phong_ma === chon.phong_ma);
    return conTrong ? chon : null;
  }, [chon, luoi.items]);

  // Chi tiết chỉ hiện khi đúng ô đang chọn (tránh nháy số của ô trước).
  const chiTietHienThi =
    chiTiet &&
    chonHienThi &&
    chiTiet.phong?.phong_ma === chonHienThi.phong_ma &&
    chiTiet.kg?.kg_ma === chonHienThi.kg_ma &&
    chiTiet.ngay === ngay
      ? chiTiet
      : null;

  const xoaBoLoc = () => {
    setSearch('');
    setSdtInput('');
    capNhatLoc({
      khu_ma: '',
      tang_stt: '',
      dmp_ma: '',
      q: '',
      sdt: '',
      chi_con_trong: false,
      chi_da_duyet: false,
    });
  };

  const coBoLoc = Boolean(khuMa || tangStt || dmpMa || q || sdt || chiConTrong || chiDaDuyet);
  const chuaCoKhungGio = !luoi.loading && luoi.khungGio.length === 0;
  const dangTaiLanDau = luoi.loading && luoi.items.length === 0;

  const noiDungChiTiet = (
    <NoiDungChiTiet
      chiTiet={chiTietHienThi}
      loading={chiTietLoading}
      error={chonHienThi ? chiTietError : ''}
      onThuLai={() => taiChiTiet(chonHienThi)}
      onNhan={onNhanO}
      onTra={onTraO}
      onHuyNhan={onHuyNhanO}
      onHuyTra={onHuyTraO}
      onVoHieu={onVoHieuO}
      onMoLai={onMoLaiO}
      xuLy={xuLy}
      xuLyVoHieu={xuLyVoHieu}
      dangTaiSuat={dangTaiSuat}
    />
  );

  return (
    <div className="min-w-0 space-y-3">
      {/* Chốt 20/12/2026: ẩn dòng “N phòng vật lý · Cập nhật lúc …” cho gọn; chỉ giữ
          nhãn trạng thái khi đang làm mới hoặc mất kết nối (số liệu cũ vẫn hiện). */}
      {(luoi.dangCapNhat || (luoi.error && luoi.items.length > 0)) && (
        <div className="flex flex-wrap items-center gap-2 text-label-sm">
          {luoi.dangCapNhat && (
            <span className="rounded-full bg-primary-container/15 px-3 py-1 font-semibold text-primary">
              Đang cập nhật…
            </span>
          )}
          {luoi.error && luoi.items.length > 0 && (
            <span className="rounded-full bg-error-container px-3 py-1 font-semibold text-on-error-container">
              Mất kết nối, đang thử lại
            </span>
          )}
        </div>
      )}

      {luoi.canhBao.length > 0 && (
        <ul className="space-y-1">
          {luoi.canhBao.map((item) => (
            <li
              key={`${item.loai}-${item.ban_ma}`}
              className={`flex gap-2 rounded-lg p-3 text-body-sm ${
                item.loai === 'tat_ca_vo_hieu'
                  ? 'bg-amber-100 text-amber-900'
                  : 'bg-error-container text-on-error-container'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">
                {item.loai === 'tat_ca_vo_hieu' ? 'block' : 'warning'}
              </span>
              <span>{moTaCanhBao(item)}</span>
            </li>
          ))}
        </ul>
      )}

      <TheTonPhong tongQuan={luoi.tongQuan} loading={luoi.loading} />

      <section aria-label="Bộ lọc lưới phòng" className="space-y-2">
        <div className="grid gap-2 md:grid-cols-2">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm theo số phòng hoặc tên phòng…"
            aria-label="Tìm phòng"
            className="min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container"
          />
          <input
            type="search"
            inputMode="tel"
            value={sdtInput}
            onChange={(event) => setSdtInput(event.target.value)}
            placeholder="SĐT khách đặt — vd 0905 123 456"
            aria-label="Tìm phòng theo số điện thoại khách đặt"
            className="min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <label className="flex min-h-11 items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-label-sm text-on-surface">
            <input
              type="checkbox"
              checked={chiConTrong}
              onChange={(event) => capNhatLoc({ chi_con_trong: event.target.checked })}
              className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary"
            />
            Chỉ hiện còn trống
          </label>
          <label className="flex min-h-11 items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-label-sm text-on-surface">
            <input
              type="checkbox"
              checked={chiDaDuyet}
              onChange={(event) => capNhatLoc({ chi_da_duyet: event.target.checked })}
              className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary"
            />
            Chỉ phòng đã duyệt
          </label>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <label className="min-w-0">
            <span className="mb-1 block text-label-sm text-on-surface-variant">Khu</span>
            <select
              value={khuMa}
              onChange={(event) => capNhatLoc({ khu_ma: event.target.value, tang_stt: '' })}
              className={lopONhap}
            >
              <option value="">Tất cả khu</option>
              {khuList.map((khu) => (
                <option key={khu.khu_ma} value={khu.khu_ma}>
                  {khu.khu_ten}
                </option>
              ))}
            </select>
          </label>

          <label className="min-w-0">
            <span className="mb-1 block text-label-sm text-on-surface-variant">Tầng</span>
            <select
              value={tangStt}
              onChange={(event) => capNhatLoc({ tang_stt: event.target.value })}
              disabled={!khuMa}
              className={`${lopONhap} disabled:cursor-not-allowed disabled:opacity-60`}
            >
              <option value="">{khuMa ? 'Tất cả tầng' : 'Chọn khu trước'}</option>
              {tangList.map((tang) => (
                <option key={tang.tang_stt} value={tang.tang_stt}>
                  {tang.tang_ten}
                </option>
              ))}
            </select>
          </label>

          <label className="min-w-0">
            <span className="mb-1 block text-label-sm text-on-surface-variant">Danh mục phòng</span>
            <select
              value={dmpMa}
              onChange={(event) => capNhatLoc({ dmp_ma: event.target.value })}
              className={lopONhap}
            >
              <option value="">Tất cả danh mục</option>
              {danhMucList.map((danhMuc) => (
                <option key={danhMuc.dmp_ma} value={danhMuc.dmp_ma}>
                  {danhMuc.dmp_ten}
                </option>
              ))}
            </select>
          </label>
        </div>

        {coBoLoc && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-body-sm text-on-surface-variant">
              Tổng: {luoi.total} phòng vật lý
            </span>
            <button type="button" onClick={xoaBoLoc} className={lopNut}>
              Xoá bộ lọc
            </button>
          </div>
        )}
      </section>

      <div className="flex flex-col gap-4 4xl:flex-row 4xl:items-start">
        <div className="min-w-0 flex-1 space-y-3">
          {chuaCoKhungGio ? (
            <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest p-8 text-center">
              <span className="material-symbols-outlined text-4xl text-outline-variant">
                schedule
              </span>
              <p className="mt-2 text-body-md text-on-surface">Chưa cấu hình khung giờ</p>
              <p className="text-body-sm text-outline">
                Thêm khung giờ cho khách sạn để lưới phòng có cột.
              </p>
              <Link
                to="/hotel/khung-gio"
                className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary-container px-4 text-label-md font-semibold text-on-primary hover:bg-primary"
              >
                Mở cấu hình khung giờ
              </Link>
            </div>
          ) : dangTaiLanDau ? (
            <div className="space-y-2">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="h-14 animate-pulse rounded-lg bg-surface-container" />
              ))}
            </div>
          ) : luoi.error && luoi.items.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-error-container p-4 text-on-error-container">
              <span>{luoi.error}</span>
              <button
                type="button"
                onClick={luoi.refresh}
                className="min-h-11 rounded-lg border border-on-error-container/40 px-3 font-semibold"
              >
                Thử lại
              </button>
            </div>
          ) : luoi.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest p-8 text-center text-outline">
              <span className="material-symbols-outlined text-4xl">search_off</span>
              <p className="mt-2 text-body-md text-on-surface">
                {sdt
                  ? `Không có phòng của khách SĐT ${luoi.sdt || sdt} trong ngày ${formatNgay(ngay)}`
                  : coBoLoc
                    ? 'Không có phòng phù hợp bộ lọc'
                    : 'Chưa có phòng vật lý nào'}
              </p>

              {sdt && chiConTrong && (
                <p className="mt-1 text-body-sm">
                  Đang bật “Chỉ hiện còn trống” nên phòng đã bán — kể cả phòng của khách — không
                  hiện; bỏ tick để xem cả phòng đã bán.
                </p>
              )}

              {sdt && luoi.ngayCoDon.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <span className="text-body-sm">Khách có đơn ngày:</span>
                  {luoi.ngayCoDon.map((ngayGoiY) => (
                    <button
                      key={ngayGoiY}
                      type="button"
                      onClick={() => onDoiNgay?.(ngayGoiY)}
                      className={lopNut}
                    >
                      {nhanNgayDangXem(ngayGoiY)}
                    </button>
                  ))}
                </div>
              )}

              {coBoLoc && (
                <button type="button" onClick={xoaBoLoc} className={`${lopNut} mt-3`}>
                  Xoá bộ lọc
                </button>
              )}
            </div>
          ) : (
            <>
              <LuoiTonPhong
                items={luoi.items}
                khungGio={luoi.khungGio}
                ngay={ngay}
                onChonO={moChiTiet}
                dangChon={chonHienThi}
              />

              <Pagination
                page={luoi.page}
                pageSize={luoi.pageSize}
                total={luoi.total}
                totalPages={luoi.totalPages}
                // `TON-29`: trang cắt theo nhóm phòng nên số dòng không đều — ghi rõ
                // số phòng của trang và số nhóm thay cho dải "a–b / c".
                summary={`${luoi.soPhongTrang} phòng · ${luoi.soNhom} nhóm`}
                sizeLabel="Số dòng tối thiểu"
                onPageChange={luoi.setPage}
                onPageSizeChange={luoi.setPageSize}
              />

              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-outline">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-tertiary-fixed" /> Trống
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm border border-amber-300 bg-amber-100" />{' '}
                  Chờ nhận
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm border border-blue-300 bg-blue-100" />{' '}
                  Đang ở
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-error-container" /> Đã trả
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-secondary-fixed" /> Giữ chỗ
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-surface-container" /> Không bán
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-surface-container-high ring-1 ring-outline" />{' '}
                  Vô hiệu
                </span>
                <span>· Ô đã bán ghi chờ nhận / quá giờ / đang ở / đã trả kèm giờ.</span>
              </p>
            </>
          )}
        </div>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Kéo để đổi độ rộng chi tiết ô phòng"
          aria-valuemin={cotChiTiet.min}
          aria-valuemax={cotChiTiet.max}
          aria-valuenow={cotChiTiet.width}
          tabIndex={0}
          {...cotChiTiet.separatorProps}
          className={`sticky top-0 hidden h-[calc(100dvh-2rem)] w-1.5 shrink-0 cursor-col-resize touch-none rounded-full bg-outline-variant transition-colors hover:bg-primary/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary 4xl:block ${
            cotChiTiet.dragging ? 'bg-primary/50' : ''
          }`}
        />

        <aside
          style={{ width: cotChiTiet.width }}
          className="sticky top-0 hidden max-h-[calc(100dvh-2rem)] 4xl:block 4xl:shrink-0"
        >
          <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto overflow-x-hidden rounded-xl border border-outline-variant/60 bg-surface-container-lowest">
            <div className="border-b border-outline-variant/60 px-4 py-3">
              <h2 className="text-label-md font-bold text-on-surface">Chi tiết ô phòng</h2>
            </div>
            {noiDungChiTiet}
          </div>
        </aside>
      </div>

      <PanelChiTietO open={Boolean(chonHienThi)} onClose={dongChiTiet}>
        {noiDungChiTiet}
      </PanelChiTietO>
    </div>
  );
};

export default CheDoLuoi;
