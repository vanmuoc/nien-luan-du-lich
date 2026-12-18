// src/hooks/useThongKeDoanhThu.js
import { useCallback, useEffect, useState } from 'react';
import { thongKeKSService } from '../services/khachsan/thongKeKSService';
import { toApiError } from '../config/http';
import { usePagedList } from './usePagedList';

/**
 * Gọi một endpoint tổng quan theo bộ lọc; tự bỏ response cũ khi lọc đổi nhanh.
 * `loading` suy ra từ khoá đã tải xong để không setState đồng bộ trong effect.
 */
export function useThongKeTongQuan(fetcher, params) {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ data: null, error: null, key: null });
  const key = JSON.stringify(params || {});
  const fetchKey = `${key}#${reloadKey}`;

  useEffect(() => {
    let ignore = false;

    fetcher(JSON.parse(key))
      .then((data) => {
        if (!ignore) setState({ data, error: null, key: fetchKey });
      })
      .catch((error) => {
        if (!ignore) setState({ data: null, error: toApiError(error), key: fetchKey });
      });

    return () => {
      ignore = true;
    };
  }, [fetcher, key, fetchKey]);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);
  return { data: state.data, error: state.error, loading: state.key !== fetchKey, reload };
}

const fetchTheoThoiGian = (query) => thongKeKSService.getDoanhThuTheoThoiGian(query);
const fetchTheoNhom = (query) => thongKeKSService.getDoanhThuTheoNhom(query);

/** Thẻ tổng quan doanh thu theo bộ lọc. */
export function useDoanhThuTongQuan(params) {
  return useThongKeTongQuan(thongKeKSService.getDoanhThuTongQuan, params);
}

/** Bảng doanh thu theo ngày/tháng/năm - phân trang server (FE-PAG-01). */
export function useDoanhThuTheoThoiGian(params) {
  return usePagedList(fetchTheoThoiGian, {
    params,
    paramKey: 'tPage',
    pageSizeKey: 'tPageSize',
  });
}

/** Bảng doanh thu theo khu/danh mục/loại/phòng/dịch vụ - phân trang server. */
export function useDoanhThuTheoNhom(params) {
  return usePagedList(fetchTheoNhom, {
    params,
    paramKey: 'gPage',
    pageSizeKey: 'gPageSize',
  });
}
