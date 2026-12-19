// src/hooks/usePhongBoLoc.js
import { useCallback, useEffect, useState } from 'react';
import { phongService } from '../services/khachsan/phongService';
import { toApiError } from '../config/http';

const EMPTY = { ksMa: '', data: null, error: '', done: false };

/**
 * Số liệu thanh lọc phòng của một khách sạn (UC-ADM-KHACHSAN-02).
 * Đổi khách sạn liên tục thì bỏ response cũ (FE-PAG-11).
 */
export function usePhongBoLoc(ksMa, enabled = true) {
  const [state, setState] = useState(EMPTY);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!enabled || !ksMa) return undefined;

    let ignore = false;
    phongService
      .getBoLoc(ksMa)
      .then((data) => {
        if (!ignore) setState({ ksMa, data, error: '', done: true });
      })
      .catch((err) => {
        if (!ignore) {
          setState({ ksMa, data: null, error: toApiError(err).message, done: true });
        }
      });

    return () => {
      ignore = true;
    };
  }, [ksMa, enabled, reloadToken]);

  const reload = useCallback(() => setReloadToken((value) => value + 1), []);
  const current = state.ksMa === ksMa;

  return {
    data: current ? state.data : null,
    loading: Boolean(enabled && ksMa) && (!current || !state.done),
    error: current ? state.error : '',
    reload,
  };
}
