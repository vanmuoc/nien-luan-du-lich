// src/hooks/useLeTan.js
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { checkinService } from '../services/khachsan/checkinService';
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
 * Danh sách suất phòng của màn "Lễ tân" (UC-KS-CHECKIN-01).
 *
 * - Phân trang **phía server** qua URL (`page`, `pageSize`) — FE-PAG-01..04.
 * - Tự làm mới 20 giây khi tab hiện (`CI-06` cần số mới); làm mới **im lặng** để
 *   không nháy skeleton và không xoá số cũ khi mất mạng.
 * - Bỏ qua response cũ khi đổi trang/bộ lọc (FE-PAG-11).
 *
 * @param {object} filters `ngay`, `kg_ma`, `trang_thai`, `q` (phải ổn định tham chiếu)
 * @param {{prefix?:string}} [options] tiền tố khoá phân trang trên URL — màn tra cứu dùng
 *   `s_` để không đụng `page`/`pageSize` của lưới phòng (mặc định rỗng: màn lễ tân).
 */
export function useLeTan(filters = {}, { prefix = '' } = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = readPositive(searchParams.get(`${prefix}page`), 1);
  const rawPageSize = readPositive(searchParams.get(`${prefix}pageSize`), DEFAULT_PAGE_SIZE);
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
        const result = await checkinService.getPage({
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
    // Tải dữ liệu là việc của effect — cùng mẫu `useTraCuuPhong`.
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
          params.set(`${prefix}page`, String(nextPage));
          params.set(`${prefix}pageSize`, String(nextPageSize));
          return params;
        },
        { replace: true }
      );
    },
    [setSearchParams, prefix]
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

  return {
    items,
    meta,
    ngay: meta?.ngay ?? null,
    gioServer: meta?.gio_server ?? null,
    khungGio: meta?.khung_gio ?? [],
    tongQuan: meta?.tong_quan ?? null,
    page,
    pageSize,
    total: meta?.total ?? 0,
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

export default useLeTan;
