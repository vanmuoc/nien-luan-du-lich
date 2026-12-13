// src/hooks/useKhachSanChon.js
import { useCallback, useEffect, useRef, useState } from 'react';
import { khachSanService } from '../services/san/khachSanService';
import { toApiError } from '../config/http';

const PAGE_SIZE = 20;
const EMPTY = { q: null, items: [], page: 1, total: 0, loading: false, error: '' };

/**
 * Danh sách khách sạn phân trang phía server để chọn người nhận.
 * Đổi từ khoá thì tải lại trang 1; `loadMore` nối thêm trang kế (FE-PAG-01).
 *
 * @param {string} q từ khoá đã debounce
 */
export function useKhachSanChon(q) {
  const [state, setState] = useState(EMPTY);
  const seq = useRef(0);
  // Đang tải = bộ lọc hiện tại chưa có dữ liệu (không set state đồng bộ trong effect).
  const loading = state.q !== q || state.loading;

  useEffect(() => {
    const ticket = ++seq.current;

    khachSanService
      .getPage({ page: 1, pageSize: PAGE_SIZE, q })
      .then(({ data, meta }) => {
        if (ticket !== seq.current) return;
        setState({ q, items: data, page: 1, total: meta.total, loading: false, error: '' });
      })
      .catch((err) => {
        if (ticket !== seq.current) return;
        setState({
          q,
          items: [],
          page: 1,
          total: 0,
          loading: false,
          error: toApiError(err).message,
        });
      });
  }, [q]);

  const loadMore = useCallback(() => {
    if (loading || state.items.length >= state.total) return;
    const ticket = seq.current;
    const nextPage = state.page + 1;

    setState((prev) => ({ ...prev, loading: true, error: '' }));
    khachSanService
      .getPage({ page: nextPage, pageSize: PAGE_SIZE, q })
      .then(({ data, meta }) => {
        if (ticket !== seq.current) return;
        setState((prev) => ({
          ...prev,
          items: [...prev.items, ...data],
          page: nextPage,
          total: meta.total,
          loading: false,
          error: '',
        }));
      })
      .catch((err) => {
        if (ticket !== seq.current) return;
        setState((prev) => ({ ...prev, loading: false, error: toApiError(err).message }));
      });
  }, [q, loading, state.items.length, state.page, state.total]);

  return { ...state, loading, hasMore: state.items.length < state.total, loadMore };
}
