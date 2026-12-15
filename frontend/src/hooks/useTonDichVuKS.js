// src/hooks/useTonDichVuKS.js
import { useCallback, useEffect, useState } from 'react';
import { dichVuKSService } from '../services/khachsan/dichVuKSService';
import { toApiError } from '../config/http';

const RONG = {
  dvks_ma: '',
  dvks_ten: '',
  toi_da: 0,
  tu_ngay: '',
  den_ngay: '',
  ton_theo_ngay: [],
};

/**
 * Tồn theo ngày của một dịch vụ khách sạn (UC-KH-DATPHONG-02) — **chỉ đọc**.
 * Cùng shape `ton_theo_ngay` với trang khách, để khách sạn thấy trần đang bị trừ thế nào.
 *
 * @param {string} dvksMa
 * @param {number} soNgay 1..30 (mặc định 7)
 * @param {boolean} enabled chỉ tải khi drawer đang mở ở chế độ Sửa
 */
export function useTonDichVuKS(dvksMa, soNgay = 7, enabled = true) {
  const [ton, setTon] = useState(RONG);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!dvksMa) {
      setTon(RONG);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await dichVuKSService.getTon(dvksMa, soNgay);
      setTon(data || RONG);
    } catch (err) {
      setError(toApiError(err).message);
      setTon(RONG);
    } finally {
      setLoading(false);
    }
  }, [dvksMa, soNgay]);

  useEffect(() => {
    // Cùng cơ chế `useDichVuKSGia`: tải theo khoá khi mở drawer, đóng thì xoá dữ liệu.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (enabled) load();
    else setTon(RONG);
  }, [enabled, load]);

  return { ton, loading, error, reload: load };
}
