// src/hooks/useDichVuKSOptions.js
import { useCallback, useEffect, useState } from 'react';
import { khuService } from '../services/khachsan/khuService';
import { danhMucDichVuKSService } from '../services/khachsan/danhMucDichVuKSService';
import { nganhDichVuService } from '../services/san/nganhDichVuService';
import { loaiDichVuKSService } from '../services/san/loaiDichVuKSService';

const EMPTY = { khu: [], danhMuc: [], nganh: [], loai: [] };

/**
 * Nạp 4 danh mục dùng cho bộ lọc và form dịch vụ (khu, danh mục, ngành lá, loại).
 * Không chặn trang khi một danh mục lỗi: chỉ hiện cảnh báo + nút thử lại.
 */
export function useDichVuKSOptions() {
  const [options, setOptions] = useState(EMPTY);
  const [error, setError] = useState('');
  const [token, setToken] = useState(0);

  const reload = useCallback(() => setToken((value) => value + 1), []);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      khuService.getAllByKs(),
      danhMucDichVuKSService.getAllByKs(),
      nganhDichVuService.getLeafNodes(),
      loaiDichVuKSService.lookup(),
    ])
      .then(([khu, danhMuc, nganh, loai]) => {
        if (ignore) return;
        setOptions({
          khu: khu || [],
          danhMuc: danhMuc || [],
          nganh: nganh || [],
          loai: loai || [],
        });
        setError('');
      })
      .catch(() => {
        if (!ignore) setError('Không tải được danh mục chọn. Vui lòng thử lại.');
      });
    return () => {
      ignore = true;
    };
  }, [token]);

  return { options, error, reload };
}
