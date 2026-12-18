// src/hooks/useChuyenTienTre.js
import { useCallback, useEffect, useState } from 'react';
import { chuyenTienTreService } from '../services/khachsan/chuyenTienTreService';
import { toApiError } from '../config/http';
import { usePagedList } from './usePagedList';

/**
 * Tab **Chuyển tiền trễ** của khách sạn đang đăng nhập (UC-KS-CHUYENTIENTRE-01).
 *
 * - Danh sách phân trang **phía server** (`FE-PAG-01..14`); đổi bộ lọc/tìm kiếm thì
 *   `usePagedList` tự ghi URL và trang về 1.
 * - Tổng hợp tải riêng và gắn `requestKey`: `loading` suy ra bằng so sánh khoá nên
 *   **không** `setState` đồng bộ trong effect (react-hooks/set-state-in-effect).
 * - `xuLy` trả `{ ok, error, data }` để page tự đóng hộp thoại, toast và tải lại.
 *
 * @param {{trangThai?: string, q?: string}} [options]
 */
export function useChuyenTienTre({ trangThai = 'TRA_TRE', q = '' } = {}) {
  const list = usePagedList(chuyenTienTreService.getPage, {
    q,
    params: { trangThai },
  });
  const { reload: reloadList } = list;

  const [reloadKey, setReloadKey] = useState(0);
  const tongHopKey = `tong-hop|${reloadKey}`;
  const [tongHopState, setTongHopState] = useState({ key: null, data: null, error: '' });

  useEffect(() => {
    let ignore = false;

    chuyenTienTreService
      .getTongHop()
      .then((data) => {
        if (!ignore) setTongHopState({ key: tongHopKey, data, error: '' });
      })
      .catch((error) => {
        if (!ignore) {
          setTongHopState({ key: tongHopKey, data: null, error: toApiError(error).message });
        }
      });

    return () => {
      ignore = true;
    };
  }, [tongHopKey]);

  const loadingTongHop = tongHopState.key !== tongHopKey;

  const reload = useCallback(() => {
    reloadList();
    setReloadKey((value) => value + 1);
  }, [reloadList]);

  /** Xử lý một dòng: `{ ok, error, data }` — không ném ra ngoài để page hiện lỗi tại chỗ. */
  const xuLy = useCallback(
    async (lttMa, body) => {
      try {
        const data = await chuyenTienTreService.xuLy(lttMa, body);
        reload();
        return { ok: true, data };
      } catch (error) {
        return { ok: false, error: toApiError(error) };
      }
    },
    [reload]
  );

  return {
    items: list.items,
    total: list.total,
    page: list.page,
    pageSize: list.pageSize,
    totalPages: list.totalPages,
    loading: list.loading,
    error: list.error,
    setPage: list.setPage,
    setPageSize: list.setPageSize,
    reload,
    tongHop: loadingTongHop ? null : tongHopState.data,
    loadingTongHop,
    errorTongHop: loadingTongHop ? '' : tongHopState.error,
    xuLy,
  };
}

export default useChuyenTienTre;
