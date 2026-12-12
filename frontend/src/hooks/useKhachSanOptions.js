// src/hooks/useKhachSanOptions.js
import { useCallback, useEffect, useState } from 'react';
import { khachSanService } from '../services/san/khachSanService';
import { toApiError } from '../config/http';

const EMPTY = { xaMa: '', items: [], error: '', done: false };

/**
 * Danh sách khách sạn của một xã cho dropdown.
 * Không truyền xã thì trả rỗng; response cũ bị bỏ qua khi đổi xã liên tục.
 */
export function useKhachSanOptions(xaMa) {
  const [state, setState] = useState(EMPTY);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!xaMa) return undefined;

    let ignore = false;
    khachSanService
      .getLookup(xaMa)
      .then((rows) => {
        if (!ignore) setState({ xaMa, items: rows ?? [], error: '', done: true });
      })
      .catch((err) => {
        if (!ignore) {
          setState({ xaMa, items: [], error: toApiError(err).message, done: true });
        }
      });

    return () => {
      ignore = true;
    };
  }, [xaMa, reloadToken]);

  const reload = useCallback(() => setReloadToken((value) => value + 1), []);

  const current = state.xaMa === xaMa;
  return {
    items: current ? state.items : [],
    loading: Boolean(xaMa) && (!current || !state.done),
    error: current ? state.error : '',
    reload,
  };
}
