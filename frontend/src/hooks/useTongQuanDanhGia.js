// src/hooks/useTongQuanDanhGia.js
import { useCallback, useEffect, useState } from 'react';
import { danhGiaKSService } from '../services/khachsan/danhGiaKSService';
import { toApiError } from '../config/http';

/**
 * Thẻ tổng quan trang nhận xét của khách sạn (UC-KS-DANHGIA-02):
 * điểm phòng, điểm dịch vụ, tổng nhận xét, số chưa phản hồi.
 */
export function useTongQuanDanhGia() {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ data: null, error: null });

  useEffect(() => {
    let ignore = false;
    danhGiaKSService
      .getTongQuan()
      .then((data) => {
        if (!ignore) setState({ data, error: null });
      })
      .catch((error) => {
        if (!ignore) setState({ data: null, error: toApiError(error) });
      });
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  return { data: state.data, error: state.error, reload };
}
