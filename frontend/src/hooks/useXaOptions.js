// src/hooks/useXaOptions.js
import { useCallback, useEffect, useState } from 'react';
import { xaService } from '../services/san/xaService';
import { toApiError } from '../config/http';

/** Danh mục xã của một tỉnh cho dropdown; không truyền tỉnh thì trả rỗng. */
export function useXaOptions(thMa) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!thMa) {
      setItems([]);
      setError('');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      setItems((await xaService.getAll(thMa)) ?? []);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [thMa]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { items, loading, error, reload };
}
