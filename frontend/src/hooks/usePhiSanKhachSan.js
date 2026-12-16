// src/hooks/usePhiSanKhachSan.js
import { useCallback, useEffect, useState } from 'react';
import { phiSanKhachSanService } from '../services/khachsan/phiSanKhachSanService';
import { toApiError } from '../config/http';
import { usePagedList } from './usePagedList';

/**
 * Phiếu thu phí sàn của khách sạn đang đăng nhập (UC-KS-PHISAN-01).
 *
 * Danh sách phân trang phía server; tổng hợp tải riêng (thẻ "còn phải trả" + khối đơn
 * chưa lập phiếu). Kết quả tổng hợp gắn với `requestKey` nên **không** `setState` đồng
 * bộ trong effect — `loading` suy ra bằng so sánh khoá (react-hooks/set-state-in-effect).
 *
 * `lapPhieu` ("Trả ngay") trả `{ ok, error, data }` để page tự điều hướng/toast.
 */
export function usePhiSanKhachSan({ trangThai = '', han = '' } = {}) {
  const list = usePagedList(phiSanKhachSanService.getPage, {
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

    phiSanKhachSanService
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

  const lapPhieu = useCallback(async () => {
    setDangLap(true);
    try {
      const data = await phiSanKhachSanService.lapPhieu();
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

export default usePhiSanKhachSan;
