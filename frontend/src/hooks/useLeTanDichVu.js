// src/hooks/useLeTanDichVu.js
import { useCallback, useEffect, useRef, useState } from 'react';
import { checkinDvksService } from '../services/khachsan/checkinDvksService';
import { toApiError } from '../config/http';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '../config/pagination';
import { useLamMoiTuDong } from './useLamMoiTuDong';
import { CHU_KY_LAM_MOI_GIAY } from '../utils/traCuuPhong';

/**
 * Danh sách dòng dịch vụ của màn "Lễ tân - nhận dịch vụ" (UC-KS-CHECKINDV-01).
 *
 * - Phân trang **phía server** (`page`, `pageSize` mặc định 20, tối đa 100) — FE-PAG-01..04.
 * - Đổi bộ lọc/từ khoá ⇒ tự về trang 1 trong **cùng lượt render** (FE-PAG-05), không phát
 *   thêm request cho trang cũ.
 * - Tự làm mới 20 giây khi tab hiện; làm mới **im lặng** để không nháy skeleton.
 * - Bỏ qua response cũ khi đổi trang/bộ lọc (FE-PAG-11).
 *
 * @param {object} filters `ngay`, `trang_thai`, `q` (phải ổn định tham chiếu)
 */
export function useLeTanDichVu(filters = {}) {
  const filtersKey = JSON.stringify(filters);

  const [page, setPageState] = useState(1);
  const [pageSize, setPageSizeState] = useState(DEFAULT_PAGE_SIZE);
  const [filtersApDung, setFiltersApDung] = useState(filtersKey);

  // Đổi bộ lọc thì về trang 1 ngay trong lượt render này (FE-PAG-05).
  if (filtersApDung !== filtersKey) {
    setFiltersApDung(filtersKey);
    setPageState(1);
  }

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
        const result = await checkinDvksService.getPage({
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
    tai(giuManHinh);
  }, [tai, token]);

  const refresh = useCallback(() => {
    imLang.current = true;
    setToken((value) => value + 1);
  }, []);

  useLamMoiTuDong(refresh, CHU_KY_LAM_MOI_GIAY);

  const setPage = useCallback((next) => {
    setPageState(Math.max(1, Number(next) || 1));
  }, []);

  const setPageSize = useCallback((next) => {
    const size = Number(next);
    setPageSizeState(PAGE_SIZES.includes(size) ? size : DEFAULT_PAGE_SIZE);
    setPageState(1);
  }, []);

  return {
    items,
    meta,
    ngay: meta?.ngay ?? null,
    gioServer: meta?.gio_server ?? null,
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

export default useLeTanDichVu;
