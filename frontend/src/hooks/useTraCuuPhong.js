// src/hooks/useTraCuuPhong.js
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { tonPhongKSService } from '../services/khachsan/tonPhongKSService';
import { toApiError } from '../config/http';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '../config/pagination';
import { useLamMoiTuDong } from './useLamMoiTuDong';
import { CHU_KY_LAM_MOI_GIAY } from '../utils/traCuuPhong';

/** Số nguyên dương từ query string; thiếu/sai ⇒ mặc định. */
function readPositive(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : fallback;
}

/**
 * Lưới phòng vật lý của màn "Tra cứu phòng trống" (UC-KS-TRACUU-01).
 *
 * - Phân trang **phía server** qua URL (`page`, `pageSize`) — FE-PAG-01..04.
 * - Tự làm mới 20 giây khi tab hiện (TON-18); làm mới **im lặng** để không nháy
 *   skeleton và không xoá số cũ khi mất mạng.
 * - Bỏ qua response cũ khi đổi trang/bộ lọc (FE-PAG-11).
 *
 * @param {object} filters `ngay`, `khu_ma`, `tang_stt`, `dmp_ma`, `q`, `sdt`,
 *   `chi_con_trong`, `chi_da_duyet`
 *
 * Từ `TON-29`, `page`/`pageSize` là **nhóm phòng**: server cắt trang theo nhóm nên một trang
 * có thể nhiều hơn `pageSize` dòng; `meta.totalPages` do server tính theo nhóm.
 */
export function useTraCuuPhong(filters = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = readPositive(searchParams.get('page'), 1);
  const rawPageSize = readPositive(searchParams.get('pageSize'), DEFAULT_PAGE_SIZE);
  const pageSize = PAGE_SIZES.includes(rawPageSize) ? rawPageSize : DEFAULT_PAGE_SIZE;

  const filtersKey = JSON.stringify(filters);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dangCapNhat, setDangCapNhat] = useState(false);
  const [error, setError] = useState('');
  const [capNhatLuc, setCapNhatLuc] = useState(null);
  const [token, setToken] = useState(0);

  const seq = useRef(0);
  const imLang = useRef(false);

  const tai = useCallback(
    async (giuManHinh) => {
      const ticket = ++seq.current;

      if (giuManHinh) setDangCapNhat(true);
      else setLoading(true);
      setError('');

      try {
        const result = await tonPhongKSService.getLuoi({
          page,
          pageSize,
          ...JSON.parse(filtersKey),
        });
        if (ticket !== seq.current) return;
        setItems(result.data);
        setMeta(result.meta);
        setCapNhatLuc(Date.now());
      } catch (err) {
        // Giữ nguyên dữ liệu cũ: mất mạng khi tự làm mới không được xoá trắng bảng.
        if (ticket === seq.current) setError(toApiError(err).message);
      } finally {
        if (ticket === seq.current) {
          setLoading(false);
          setDangCapNhat(false);
        }
      }
    },
    [page, pageSize, filtersKey]
  );

  useEffect(() => {
    const giuManHinh = imLang.current;
    imLang.current = false;
    // Tải dữ liệu là việc của effect — cùng mẫu `useTonDichVuKS`.
    tai(giuManHinh);
  }, [tai, token]);

  const refresh = useCallback(() => {
    imLang.current = true;
    setToken((value) => value + 1);
  }, []);

  useLamMoiTuDong(refresh, CHU_KY_LAM_MOI_GIAY);

  const writeParams = useCallback(
    (nextPage, nextPageSize) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          params.set('page', String(nextPage));
          params.set('pageSize', String(nextPageSize));
          return params;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const setPage = useCallback(
    (next) => writeParams(Math.max(1, Number(next) || 1), pageSize),
    [writeParams, pageSize]
  );

  const setPageSize = useCallback(
    (next) => {
      const size = Number(next);
      writeParams(1, PAGE_SIZES.includes(size) ? size : DEFAULT_PAGE_SIZE);
    },
    [writeParams]
  );

  // `TON-29`: số trang tính theo **nhóm phòng** nên có thể ít hơn trước; URL còn `page` cũ
  // (bookmark, hoặc đổi dữ liệu làm mất nhóm) thì lùi về trang cuối thay vì hiện lưới rỗng.
  useEffect(() => {
    if (loading || !meta) return;
    const tongSoTrang = Number(meta.totalPages) || 0;
    if (tongSoTrang > 0 && page > tongSoTrang) setPage(tongSoTrang);
  }, [loading, meta, page, setPage]);

  const tongQuan = meta?.tong_quan ?? null;

  return {
    items,
    meta,
    khungGio: meta?.khung_gio ?? [],
    tongQuan,
    canhBao: meta?.canh_bao ?? [],
    ngay: meta?.ngay ?? null,
    // `TON-31`: SĐT đang lọc (đã chuẩn hoá) + ngày khác có đơn của khách để gợi ý.
    sdt: meta?.sdt ?? null,
    ngayCoDon: meta?.ngay_co_don ?? [],
    page,
    pageSize,
    total: meta?.total ?? 0,
    // `TON-29`: số nhóm **trên trang** (không phải tổng số nhóm) để footer ghi
    // “21 phòng · 7 nhóm” đúng với những gì đang hiện.
    soNhom: new Set(items.map((phong) => phong.phong_ban_ma)).size,
    soPhongTrang: items.length,
    totalPages: meta?.totalPages ?? 0,
    loading,
    dangCapNhat,
    error,
    capNhatLuc,
    setPage,
    setPageSize,
    refresh,
  };
}

export default useTraCuuPhong;
