// src/hooks/useXaList.js
import { useCallback } from 'react';
import { xaService } from '../services/san/xaService';
import { usePagedList } from './usePagedList';

const removeItem = (id) => xaService.remove(id);

/** Danh sách xã của một tỉnh, phân trang phía server (FE-PAG-01). */
export function useXaList(thMa, { q = '' } = {}) {
  const fetchPage = useCallback(
    (query) => xaService.getPage({ ...query, th_ma: thMa }),
    [thMa]
  );

  const list = usePagedList(fetchPage, {
    q,
    enabled: Boolean(thMa),
    removeItem,
    paramKey: 'xaPage',
    pageSizeKey: 'xaPageSize',
  });

  const save = async (id, payload) => {
    const result = id ? await xaService.update(id, payload) : await xaService.create(payload);
    list.reload();
    return result;
  };

  return { ...list, save };
}
