// src/hooks/useNganHangOptions.js
import { useCallback, useEffect, useState } from 'react';
import { nganHangService } from '../services/san/nganHangService';
import { toApiError } from '../config/http';

/**
 * Danh mục ngân hàng cho dropdown (bảng tra cứu nhỏ, không phân trang).
 *
 * Cùng cơ chế `requestKey` như `useChiTietDonDatPhong`: **không** gọi `setState` đồng bộ
 * trong effect (react-hooks/set-state-in-effect) mà suy ra `loading` bằng cách so khoá,
 * nên gọi lại `reload()` là biết ngay "đang tải".
 *
 * Trả `{ items, loading, error, reload }` — page không gọi axios (FE-HK-01).
 */
export function useNganHangOptions() {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, items: [], error: null });

  useEffect(() => {
    let ignore = false;

    nganHangService
      .lookup()
      .then((items) => {
        if (ignore) return;
        setState({ key: reloadKey, items: items ?? [], error: null });
      })
      .catch((error) => {
        if (ignore) return;
        setState({ key: reloadKey, items: [], error: toApiError(error) });
      });

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const loading = state.key !== reloadKey;
  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  return {
    items: loading ? [] : state.items,
    loading,
    error: loading ? null : state.error,
    reload,
  };
}
