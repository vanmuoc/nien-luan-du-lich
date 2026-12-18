// src/hooks/useThongKeDoanhThu.js
import { useCallback, useEffect, useState } from 'react';
import { thongKeKSService } from '../services/khachsan/thongKeKSService';
import { toApiError } from '../config/http';
import { usePagedList } from './usePagedList';

/**
 * Gọi một endpoint tổng quan theo bộ lọc; tự bỏ response cũ khi lọc đổi nhanh.
 * `loading` suy ra từ khoá đã tải xong để không setState đồng bộ trong effect.
 *
 * @param {(query:object)=>Promise<object>} fetcher
 * @param {object} params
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

/**
 * @param {object} params
 * @param {typeof thongKeKSService} [nguon] nguồn API: khách sạn (mặc định) hoặc sàn
 *   (`thongKeSanService`). Mặc định giữ nguyên hành vi 2 trang của khách sạn.
 */
export function useDoanhThuTongQuan(params, nguon = thongKeKSService) {
  const fetcher = useCallback((query) => nguon.getDoanhThuTongQuan(query), [nguon]);
  return useThongKeTongQuan(fetcher, params);
}

/** Bảng doanh thu theo ngày/tháng/năm - phân trang server (FE-PAG-01). */
export function useDoanhThuTheoThoiGian(params, nguon = thongKeKSService) {
  const fetchPage = useCallback((query) => nguon.getDoanhThuTheoThoiGian(query), [nguon]);
  return usePagedList(fetchPage, {
    params,
    paramKey: 'tPage',
    pageSizeKey: 'tPageSize',
  });
}

/** Bảng doanh thu theo khu/danh mục/loại/phòng/dịch vụ - phân trang server. */
export function useDoanhThuTheoNhom(params, nguon = thongKeKSService) {
  const fetchPage = useCallback((query) => nguon.getDoanhThuTheoNhom(query), [nguon]);
  return usePagedList(fetchPage, {
    params,
    paramKey: 'gPage',
    pageSizeKey: 'gPageSize',
  });
}
