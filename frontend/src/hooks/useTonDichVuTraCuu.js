// src/hooks/useTonDichVuTraCuu.js
import { useCallback, useEffect, useRef, useState } from 'react';
import { tonPhongKSService } from '../services/khachsan/tonPhongKSService';
import { toApiError } from '../config/http';
import { useLamMoiTuDong } from './useLamMoiTuDong';
import { CHU_KY_LAM_MOI_GIAY } from '../utils/traCuuPhong';

/**
 * Bảng dịch vụ × N ngày của màn tra cứu (UC-KS-TRACUU-01 §5.3, TON-17).
 * Làm mới im lặng: giữ số cũ nếu lỗi, không nháy skeleton.
 *
 * @param {{tu_ngay?:string, so_ngay?:number}} params
 */
export function useTonDichVuTraCuu({ tu_ngay, so_ngay } = {}) {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [token, setToken] = useState(0);

  const seq = useRef(0);

  const tai = useCallback(async () => {
    const ticket = ++seq.current;
    setError('');

    try {
      const result = await tonPhongKSService.getTonDichVu({ tu_ngay, so_ngay });
      if (ticket !== seq.current) return;
      setItems(result.data);
      setMeta(result.meta);
    } catch (err) {
      if (ticket === seq.current) setError(toApiError(err).message);
    } finally {
      if (ticket === seq.current) setLoading(false);
    }
  }, [tu_ngay, so_ngay]);

  useEffect(() => {
    // Tải dữ liệu là việc của effect — cùng mẫu `useTonDichVuKS`.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    tai();
  }, [tai, token]);

  const refresh = useCallback(() => setToken((value) => value + 1), []);

  useLamMoiTuDong(refresh, CHU_KY_LAM_MOI_GIAY);

  return { items, meta, loading, error, refresh };
}

export default useTonDichVuTraCuu;
