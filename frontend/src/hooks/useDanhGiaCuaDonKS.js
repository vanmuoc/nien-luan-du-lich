// src/hooks/useDanhGiaCuaDonKS.js
import { useCallback, useEffect, useState } from 'react';
import { danhGiaKSService } from '../services/khachsan/danhGiaKSService';
import { toApiError } from '../config/http';

/**
 * Số nhận xét tải cho **một đơn**. Một đơn chỉ có tối đa vài mục (mỗi phòng, mỗi dịch vụ
 * một nhận xét + 2 tiêu chí khách sạn), 50 là dư; nếu nhiều hơn thì khối nhận xét ghi
 * "đang hiện x/y" và dẫn sang `/hotel/danh-gia`.
 */
const SO_NHAN_XET_MOT_DON = 50;

/**
 * Nhận xét khách để lại cho **một đơn** của khách sạn đang đăng nhập
 * (UC-KS-DONHANG-01, UC-KS-DANHGIA-02).
 *
 * Dùng `GET /api/danh-gia-ks?hdksMa=…` — `ks_ma` BE lấy từ token (`SEC-10`), FE chỉ gửi
 * mã đơn. Cùng cơ chế `requestKey` như `useChiTietDonDatPhong`: kết quả gắn với đúng
 * tham số đã hỏi nên không `setState` đồng bộ trong effect.
 *
 * Page chỉ đọc `{ items, total, loading, error, reload }` (FE-HK-01).
 *
 * @param {string} hdksMa
 */
export function useDanhGiaCuaDonKS(hdksMa) {
  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = `${hdksMa || ''}|${reloadKey}`;
  const [state, setState] = useState({ key: null, items: [], total: 0, error: null });

  useEffect(() => {
    if (!hdksMa) return undefined;

    let ignore = false;

    danhGiaKSService
      .getPage({ hdksMa, page: 1, pageSize: SO_NHAN_XET_MOT_DON })
      .then(({ data, meta }) => {
        if (ignore) return;
        setState({ key: requestKey, items: data, total: meta.total, error: null });
      })
      .catch((error) => {
        if (ignore) return;
        setState({ key: requestKey, items: [], total: 0, error: toApiError(error) });
      });

    return () => {
      ignore = true;
    };
  }, [hdksMa, requestKey]);

  const loading = Boolean(hdksMa) && state.key !== requestKey;
  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  return {
    items: loading ? [] : state.items,
    total: loading ? 0 : state.total,
    loading,
    error: loading ? null : state.error,
    reload,
  };
}
