// src/hooks/useThongKeDanhGia.js
import { useCallback, useEffect, useState } from 'react';
import { danhGiaKSService } from '../services/khachsan/danhGiaKSService';
import { thongKeKSService } from '../services/khachsan/thongKeKSService';
import { toApiError } from '../config/http';
import { usePagedList } from './usePagedList';

/**
 * Gọi endpoint tổng quan theo bộ lọc; bỏ response cũ khi lọc đổi nhanh (FE-PAG-11).
 * `loading` suy ra từ khoá đã tải xong để không setState đồng bộ trong effect.
 */
export function useDanhGiaTongQuan(params) {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ data: null, error: null, key: null });
  const key = JSON.stringify(params || {});
  const fetchKey = `${key}#${reloadKey}`;

  useEffect(() => {
    let ignore = false;

    danhGiaKSService
      .getTongQuan(JSON.parse(key))
      .then((data) => {
        if (!ignore) setState({ data, error: null, key: fetchKey });
      })
      .catch((error) => {
        if (!ignore) setState({ data: null, error: toApiError(error), key: fetchKey });
      });

    return () => {
      ignore = true;
    };
  }, [key, fetchKey]);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);
  return { data: state.data, error: state.error, loading: state.key !== fetchKey, reload };
}

const fetchTheoThoiGian = (query) => danhGiaKSService.getTheoThoiGian(query);
const fetchTheoNhom = (query) => danhGiaKSService.getTheoNhom(query);

/** Bảng nhận xét theo ngày/tháng/năm - phân trang server. */
export function useDanhGiaTheoThoiGian(params) {
  return usePagedList(fetchTheoThoiGian, {
    params,
    paramKey: 'tPage',
    pageSizeKey: 'tPageSize',
  });
}

/** Bảng nhận xét theo loại/sao/khu/phòng/dịch vụ/danh mục - phân trang server. */
export function useDanhGiaTheoNhom(params) {
  return usePagedList(fetchTheoNhom, {
    params,
    paramKey: 'gPage',
    pageSizeKey: 'gPageSize',
  });
}

/** Bộ lọc khu/phòng/dịch vụ/danh mục của khách sạn - tải một lần khi mở trang. */
export function useBoLocDanhGia() {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ data: null, error: null, key: null });

  useEffect(() => {
    let ignore = false;

    thongKeKSService
      .getBoLocDanhGia()
      .then((data) => {
        if (!ignore) setState({ data, error: null, key: reloadKey });
      })
      .catch((error) => {
        if (!ignore) setState({ data: null, error: toApiError(error), key: reloadKey });
      });

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);
  return { data: state.data, error: state.error, loading: state.key !== reloadKey, reload };
}
