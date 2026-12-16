// src/hooks/useChiTietPhieuThu.js
import { useCallback, useEffect, useState } from 'react';
import { phiSanThuService } from '../services/san/phiSanThuService';
import { toApiError } from '../config/http';
import { usePagedList } from './usePagedList';

/**
 * Chi tiết một phiếu thu phí sàn + danh sách đơn trong phiếu (UC-ADM-PHISAN-01).
 *
 * Cùng cơ chế `requestKey` như `useChiTietDonDatPhong`: kết quả gắn với đúng tham số đã
 * hỏi nên **không** `setState` đồng bộ trong effect (react-hooks/set-state-in-effect) mà
 * suy ra `loading` bằng so sánh khoá.
 *
 * Đơn phân trang **phía server** với khoá query riêng (`donPage`) để không đụng tham số
 * của danh sách khác (FE-PAG-08).
 */
export function useChiTietPhieuThu(ttpsMa) {
  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = `${ttpsMa || ''}|${reloadKey}`;

  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    // Route đã bảo đảm có `:ttpsMa`; chỉ gọi API khi tham số tồn tại.
    if (!ttpsMa) return undefined;

    let ignore = false;

    phiSanThuService
      .getChiTiet(ttpsMa)
      .then((data) => {
        if (ignore) return;
        setState({ key: requestKey, data, error: null });
      })
      .catch((error) => {
        if (ignore) return;
        setState({ key: requestKey, data: null, error: toApiError(error) });
      });

    return () => {
      ignore = true;
    };
  }, [ttpsMa, requestKey]);

  const loading = Boolean(ttpsMa) && state.key !== requestKey;

  const fetchDon = useCallback(
    (query) => phiSanThuService.getDon(ttpsMa, query),
    [ttpsMa]
  );

  const don = usePagedList(fetchDon, {
    paramKey: 'donPage',
    pageSizeKey: 'donPageSize',
    pageSize: 10,
  });

  return {
    data: loading ? null : state.data,
    loading,
    error: loading ? null : state.error,
    reload: useCallback(() => setReloadKey((value) => value + 1), []),
    don,
  };
}

export default useChiTietPhieuThu;
