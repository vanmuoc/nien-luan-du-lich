// src/hooks/usePhiSanThu.js
import { useCallback, useEffect, useState } from 'react';
import { phiSanThuService } from '../services/san/phiSanThuService';
import { toApiError } from '../config/http';
import { usePagedList } from './usePagedList';

/**
 * Sổ thu phí sàn của sàn đang đăng nhập (UC-ADM-PHISAN-01).
 *
 * - Danh sách phân trang **phía server** qua `usePagedList` (FE-PAG-01..14).
 * - Lọc theo trạng thái + **hạn trả** (`QUA_HAN` | `SAP_DEN_HAN`), không còn kỳ tháng.
 * - `tongHop` tải riêng (thẻ công nợ + cảnh báo "chưa cấu hình tài khoản"); kết quả gắn
 *   với `requestKey` nên **không** `setState` đồng bộ trong effect, `loading` suy ra bằng
 *   so sánh khoá (react-hooks/set-state-in-effect).
 * - `lapPhieu` trả `{ ok, error, data }` để page tự hiện toast.
 */
export function usePhiSanThu({ trangThai = '', han = '' } = {}) {
  const list = usePagedList(phiSanThuService.getPage, {
    params: {
      ...(trangThai ? { trangThai } : {}),
      ...(han ? { han } : {}),
    },
  });
  const { reload: reloadList } = list;

  const [reloadKey, setReloadKey] = useState(0);
  const tongHopKey = `tong-hop|${reloadKey}`;
  const [tongHopState, setTongHopState] = useState({ key: null, data: null, error: '' });
  const [dangLap, setDangLap] = useState(false);

  useEffect(() => {
    let ignore = false;

    phiSanThuService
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

  /** Tải lại cả danh sách và thẻ tổng hợp (nút "Thử lại" + sau khi lập phiếu). */
  const reload = useCallback(() => {
    reloadList();
    setReloadKey((value) => value + 1);
  }, [reloadList]);

  /** Lập phiếu cho mọi khách sạn đang có đơn đến hạn. */
  const lapPhieu = useCallback(async () => {
    setDangLap(true);
    try {
      const data = await phiSanThuService.lapPhieu();
      reload();
      return { ok: true, data };
    } catch (error) {
      return { ok: false, error };
    } finally {
      setDangLap(false);
    }
  }, [reload]);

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
    dangLap,
    lapPhieu,
  };
}

export default usePhiSanThu;
