// src/hooks/useDichVuKSGia.js
import { useCallback, useEffect, useState } from 'react';
import { dichVuKSService } from '../services/khachsan/dichVuKSService';
import { toApiError } from '../config/http';

/**
 * Bảng giá theo thời điểm của một dịch vụ khách sạn.
 * Mốc do backend sắp xếp mới nhất trước (UC-KS-DICHVUKS-01).
 *
 * @param {string} dvksMa
 * @param {boolean} enabled
 */
export function useDichVuKSGia(dvksMa, enabled) {
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!dvksMa) {
      setPrices([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const rows = await dichVuKSService.gia.list(dvksMa);
      setPrices(rows || []);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [dvksMa]);

  useEffect(() => {
    // Tải khi mở drawer/sửa dịch vụ; cùng cơ chế với usePagedList (tải dữ liệu theo khoá).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (enabled) load();
    else setPrices([]);
  }, [enabled, load]);

  const run = async (action) => {
    try {
      await action();
      await load();
    } catch (err) {
      setError(toApiError(err).message);
      throw err;
    }
  };

  const add = (payload) => run(() => dichVuKSService.gia.create(dvksMa, payload));
  const remove = (price) => run(() => dichVuKSService.gia.remove(dvksMa, price.gdv_ma));

  return { prices, loading, error, reload: load, add, remove };
}
