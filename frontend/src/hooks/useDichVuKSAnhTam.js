// src/hooks/useDichVuKSAnhTam.js
import { useCallback, useEffect, useRef, useState } from 'react';
import { dichVuKSService } from '../services/khachsan/dichVuKSService';
import { toApiError } from '../config/http';

// BE-UP-02: cùng giới hạn với backend để báo lỗi sớm ở client.
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Ảnh chọn trước khi dịch vụ được lưu.
 * Ảnh buộc có `dvks_ma` (FK), nên chỉ tải lên ngay sau khi tạo dịch vụ thành công.
 * Hook giữ toàn bộ lời gọi API để component chỉ nhận props (FE-AR-01..03).
 */
export function useDichVuKSAnhTam() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Thu hồi URL xem trước khi rời trang để không rò rỉ bộ nhớ.
  useEffect(
    () => () => itemsRef.current.forEach((item) => URL.revokeObjectURL(item.url)),
    []
  );

  const addFiles = useCallback((fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const invalid = files.filter(
      (file) => !ALLOWED.includes(file.type) || file.size > MAX_BYTES
    );
    const accepted = files.filter((file) => !invalid.includes(file));

    setError(
      invalid.length
        ? `Bỏ qua ${invalid.length} tệp: chỉ nhận JPG/PNG/WEBP tối đa 5MB.`
        : ''
    );
    setItems((prev) => [
      ...prev,
      ...accepted.map((file) => ({
        key: `${file.name}-${file.size}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2)}`,
        file,
        url: URL.createObjectURL(file),
      })),
    ]);
  }, []);

  const removeItem = useCallback((key) => {
    setItems((prev) => {
      const target = prev.find((item) => item.key === key);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((item) => item.key !== key);
    });
  }, []);

  const clear = useCallback(() => {
    setItems((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.url));
      return [];
    });
    setError('');
  }, []);

  /** Tải lên lần lượt; ảnh đầu tiên trở thành ảnh chính (backend cũng tự đặt). */
  const uploadTo = useCallback(
    async (dvksMa) => {
      if (!dvksMa || items.length === 0) return { uploaded: 0, failed: [] };

      const failed = [];
      let uploaded = 0;
      for (let index = 0; index < items.length; index += 1) {
        const body = new FormData();
        body.append('hinhAnhFile', items[index].file);
        body.append('dvksha_sothutu', String(index));
        body.append('dvksha_anhchinh', index === 0 ? 'true' : 'false');
        try {
          await dichVuKSService.hinhAnh.create(dvksMa, body);
          uploaded += 1;
        } catch (err) {
          failed.push(toApiError(err).message);
        }
      }

      if (failed.length) setError(failed[0]);
      else clear();
      return { uploaded, failed };
    },
    [items, clear]
  );

  return { items, error, addFiles, removeItem, clear, uploadTo };
}
