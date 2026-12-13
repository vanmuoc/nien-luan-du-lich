// src/hooks/useDichVuKSChuaPhanLoai.js
import { useCallback, useEffect, useState } from 'react';
import { dichVuKSService } from '../services/khachsan/dichVuKSService';
import { toApiError } from '../config/http';

/**
 * Số dịch vụ "Chưa phân loại" (danh mục bị xóa ⇒ FK SET NULL).
 * Lấy kèm `meta.total` của danh sách nên không cần endpoint riêng.
 */
export function useDichVuKSChuaPhanLoai() {
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [token, setToken] = useState(0);

  /** Tăng token để effect nạp lại số đếm (gọi sau khi thêm/xóa/sửa). */
  const reload = useCallback(() => setToken((value) => value + 1), []);

  useEffect(() => {
    let ignore = false;
    dichVuKSService
      .getPage({ page: 1, pageSize: 1, chuaPhanLoai: 1 })
      .then((result) => {
        if (ignore) return;
        setTotal(result.meta.total);
        setError('');
      })
      .catch((err) => {
        if (!ignore) setError(toApiError(err).message);
      });
    return () => {
      ignore = true;
    };
  }, [token]);

  return { total, error, reload };
}
