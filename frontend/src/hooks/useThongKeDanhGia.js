// src/hooks/useThongKeDanhGia.js
import { useCallback, useEffect, useState } from 'react';
import { danhGiaKSService } from '../services/khachsan/danhGiaKSService';
import { thongKeKSService } from '../services/khachsan/thongKeKSService';
import { toApiError } from '../config/http';
import { usePagedList } from './usePagedList';
import { useThongKeTongQuan } from './useThongKeDoanhThu';

/**
 * Hook của 2 trang thống kê nhận xét. Mọi hook nhận thêm `nguon` để dùng chung cho
 * khách sạn (mặc định) và sàn (`thongKeSanService`) - UC-ADM-THONGKE-01.
 */

/** Thẻ tổng quan theo bộ lọc; bỏ response cũ khi lọc đổi nhanh (FE-PAG-11). */
export function useDanhGiaTongQuan(params, nguon = danhGiaKSService) {
  const fetcher = useCallback((query) => nguon.getTongQuan(query), [nguon]);
  return useThongKeTongQuan(fetcher, params);
}

/** Bảng nhận xét theo ngày/tháng/năm - phân trang server. */
export function useDanhGiaTheoThoiGian(params, nguon = danhGiaKSService) {
  const fetchPage = useCallback((query) => nguon.getTheoThoiGian(query), [nguon]);
  return usePagedList(fetchPage, {
    params,
    paramKey: 'tPage',
    pageSizeKey: 'tPageSize',
  });
}

/** Bảng nhận xét theo loại/sao/khu/phòng/dịch vụ/danh mục - phân trang server. */
export function useDanhGiaTheoNhom(params, nguon = danhGiaKSService) {
  const fetchPage = useCallback((query) => nguon.getTheoNhom(query), [nguon]);
  return usePagedList(fetchPage, {
    params,
    paramKey: 'gPage',
    pageSizeKey: 'gPageSize',
  });
}

/**
 * Bộ lọc khu/phòng/dịch vụ/danh mục - tải lại khi đổi khách sạn đang lọc.
 * `ksMa` rỗng = mọi khách sạn (chỉ trang của sàn dùng); màn khách sạn gọi không tham số.
 */
export function useBoLocDanhGia(ksMa = '', nguon = thongKeKSService) {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ data: null, error: null, key: null });
  const fetchKey = `${ksMa}#${reloadKey}`;

  useEffect(() => {
    let ignore = false;

    nguon
      .getBoLocDanhGia(ksMa ? { ksMa } : undefined)
      .then((data) => {
        if (!ignore) setState({ data, error: null, key: fetchKey });
      })
      .catch((error) => {
        if (!ignore) setState({ data: null, error: toApiError(error), key: fetchKey });
      });

    return () => {
      ignore = true;
    };
  }, [ksMa, nguon, fetchKey]);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);
  return { data: state.data, error: state.error, loading: state.key !== fetchKey, reload };
}
