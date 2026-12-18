// src/hooks/useKhachSanLoc.js
import { useCallback, useEffect, useState } from 'react';
import { thongKeSanService } from '../services/san/thongKeSanService';
import { toApiError } from '../config/http';

/**
 * Danh sách khách sạn cho bộ lọc của 2 trang thống kê sàn (UC-ADM-THONGKE-01).
 * Tải một lần khi mở trang; `data` luôn là mảng để page không phải kiểm tra null.
 */
export function useKhachSanLoc() {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ data: null, error: null, key: null });

  useEffect(() => {
    let ignore = false;

    thongKeSanService
      .getKhachSan()
      .then((data) => {
        if (!ignore) {
          setState({ data: Array.isArray(data) ? data : [], error: null, key: reloadKey });
        }
      })
      .catch((error) => {
        if (!ignore) setState({ data: null, error: toApiError(error), key: reloadKey });
      });

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);
  return {
    data: state.data || [],
    error: state.error,
    loading: state.key !== reloadKey,
    reload,
  };
}
