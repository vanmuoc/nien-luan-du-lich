// src/hooks/useChiTietDonDatPhong.js
import { useCallback, useEffect, useState } from 'react';
import { datPhongService } from '../services/khachhang/datPhongService';
import { datPhongKSService } from '../services/khachsan/datPhongService';
import { toApiError } from '../config/http';

/**
 * Chi tiết một đơn đặt phòng theo `hdksMa`.
 *
 * `cuaKhachSan = true` ⇒ gọi endpoint của khách sạn (trả đủ tên/số phòng và giá khách sạn
 * nhận); mặc định gọi endpoint của khách (BE ẩn tên/số phòng vật lý).
 *
 * Cùng cơ chế `requestKey` như `useChiTietPhongCongKhai`: gắn kết quả với đúng tham số đã
 * hỏi nên **không** gọi `setState` đồng bộ trong effect (react-hooks/set-state-in-effect),
 * mà suy ra `loading` bằng so sánh khoá — đổi đơn là biết ngay "đang tải".
 *
 * Page chỉ đọc `{ data, loading, error, reload }`, không gọi axios (FE-HK-01).
 *
 * @param {string} hdksMa
 * @param {{cuaKhachSan?: boolean}} [options]
 */
export function useChiTietDonDatPhong(hdksMa, { cuaKhachSan = false } = {}) {
  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = `${cuaKhachSan ? 'ks' : 'kh'}|${hdksMa}|${reloadKey}`;

  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    // Route đã bảo đảm có `:hdksMa`; chỉ gọi API khi tham số tồn tại.
    if (!hdksMa) return undefined;

    let ignore = false;
    const service = cuaKhachSan ? datPhongKSService : datPhongService;

    service
      .getById(hdksMa)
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
  }, [hdksMa, cuaKhachSan, requestKey]);

  const loading = Boolean(hdksMa) && state.key !== requestKey;
  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  return {
    data: loading ? null : state.data,
    loading,
    error: loading ? null : state.error,
    reload,
  };
}
