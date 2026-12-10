// src/hooks/usePagedList.js
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toApiError } from '../config/http';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '../config/pagination';

/** Đọc số nguyên dương từ query string; thiếu/sai thì dùng mặc định. */
function readPositive(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : fallback;
}

const emptyMeta = (pageSize) => ({ page: 1, pageSize, total: 0, totalPages: 0 });

/**
 * Danh sách phân trang phía server (FE-PAG-01..14).
 * `fetchPage` phải ổn định (khai báo ngoài hook hoặc `useCallback`).
 *
 * @param {(query:{page:number,pageSize:number,q:string}) => Promise<{data:object[],meta:object}>} fetchPage
 * @param {{q?:string, pageSize?:number, paramKey?:string, pageSizeKey?:string,
 *          enabled?:boolean, removeItem?:(id:string)=>Promise<unknown>}} options
 */
export function usePagedList(fetchPage, options = {}) {
  const {
    q = '',
    pageSize: defaultPageSize = DEFAULT_PAGE_SIZE,
    paramKey = 'page',
    pageSizeKey = 'pageSize',
    enabled = true,
    removeItem,
    params,
  } = options;

  // Tham số lọc thêm (vd. status) do trang truyền; so sánh bằng chuỗi để tránh
  // tải lại vô hạn vì object đổi tham chiếu mỗi lần render.
  const paramsKey = JSON.stringify(params || {});

  const [searchParams, setSearchParams] = useSearchParams();
  const page = readPositive(searchParams.get(paramKey), 1);
  const rawPageSize = readPositive(searchParams.get(pageSizeKey), defaultPageSize);
  const pageSize = PAGE_SIZES.includes(rawPageSize) ? rawPageSize : defaultPageSize;

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(() => emptyMeta(defaultPageSize));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  // Cờ chống response cũ ghi đè khi đổi trang/tìm kiếm liên tục (FE-PAG-11)
  const seq = useRef(0);

  const writeParams = useCallback(
    (nextPage, nextPageSize) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          params.set(paramKey, String(nextPage));
          params.set(pageSizeKey, String(nextPageSize));
          return params;
        },
        { replace: true }
      );
    },
    [setSearchParams, paramKey, pageSizeKey]
  );

  useEffect(() => {
    if (!enabled) {
      setItems([]);
      setMeta(emptyMeta(defaultPageSize));
      setLoading(false);
      return;
    }

    const ticket = ++seq.current;
    setLoading(true);
    setError('');

    fetchPage({ page, pageSize, q, ...(paramsKey ? JSON.parse(paramsKey) : {}) })
      .then((result) => {
        if (ticket !== seq.current) return;
        setItems(result.data);
        setMeta(result.meta);
      })
      .catch((err) => {
        if (ticket === seq.current) setError(toApiError(err).message);
      })
      .finally(() => {
        if (ticket === seq.current) setLoading(false);
      });
  }, [enabled, fetchPage, page, pageSize, q, reloadToken, defaultPageSize, paramsKey]);

  const setPage = useCallback(
    (next) => writeParams(Math.max(1, Number(next) || 1), pageSize),
    [writeParams, pageSize]
  );

  const setPageSize = useCallback(
    (next) => {
      const size = Number(next);
      writeParams(1, PAGE_SIZES.includes(size) ? size : defaultPageSize);
    },
    [writeParams, defaultPageSize]
  );

  const reload = useCallback(() => setReloadToken((value) => value + 1), []);

  const remove = useCallback(
    async (id) => {
      if (!removeItem) throw new Error('usePagedList: chưa truyền removeItem');
      await removeItem(id);
      // Xoá dòng cuối của trang cuối ⇒ lùi 1 trang (FE-PAG-06)
      if (items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    },
    [removeItem, items.length, page, setPage, reload]
  );

  return {
    items,
    page,
    pageSize,
    total: meta.total,
    totalPages: meta.totalPages,
    loading,
    error,
    setPage,
    setPageSize,
    reload,
    remove,
  };
}
