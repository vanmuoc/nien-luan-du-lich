// src/hooks/useDichVuKSHinhAnh.js
import { useCallback, useEffect, useState } from 'react';
import { dichVuKSService } from '../services/khachsan/dichVuKSService';
import { toApiError } from '../config/http';

/**
 * Ảnh của một dịch vụ khách sạn. Chỉ tải khi `enabled` (dịch vụ đã lưu).
 * Hook giữ toàn bộ lời gọi API để component chỉ nhận props (FE-AR-01..03).
 *
 * @param {string} dvksMa
 * @param {boolean} enabled
 */
export function useDichVuKSHinhAnh(dvksMa, enabled) {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!dvksMa) {
      setImages([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const rows = await dichVuKSService.hinhAnh.list(dvksMa);
      setImages(rows || []);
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
    else setImages([]);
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

  const add = (formData) => run(() => dichVuKSService.hinhAnh.create(dvksMa, formData));

  const setMain = (image) =>
    run(() =>
      dichVuKSService.hinhAnh.update(dvksMa, image.dvksha_ma, {
        dvksha_link: image.dvksha_link,
        dvksha_mota: image.dvksha_mota || '',
        dvksha_sothutu: image.dvksha_sothutu ?? 0,
        dvksha_anhchinh: true,
      })
    );

  const remove = (image) => run(() => dichVuKSService.hinhAnh.remove(dvksMa, image.dvksha_ma));

  return { images, loading, error, reload: load, add, setMain, remove };
}
