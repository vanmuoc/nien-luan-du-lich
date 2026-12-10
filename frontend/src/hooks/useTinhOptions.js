// src/hooks/useTinhOptions.js
import { useCallback, useEffect, useState } from 'react';
import { tinhService } from '../services/san/tinhService';
import { toApiError } from '../config/http';

/** Danh mục tỉnh cho dropdown (bảng tra cứu nhỏ, không phân trang). */
export function useTinhOptions() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setItems((await tinhService.getAll()) ?? []);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { items, loading, error, reload };
}
