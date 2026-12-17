// src/hooks/useDiemDenGoiY.js
import { useEffect, useState } from 'react';
import { toApiError } from '../config/http';
import { useDebouncedValue } from './useDebouncedValue';
import { phongCongKhaiService } from '../services/khachhang/congKhaiService';

/**
 * Gợi ý điểm đến cho ô “Điểm đến” (UC-KH-TIMKIEM-01).
 *
 * Gõ tới đâu gọi tới đó nhưng **debounce 300ms** (FE-PF-06). Cờ `ignore` bỏ phản hồi cũ
 * khi khách gõ tiếp, để kết quả của từ khoá trước không đè lên từ khoá mới (FE-PAG-11).
 *
 * `dangTai` suy ra từ việc từ khoá hiện tại đã có kết quả hay chưa — không `setState`
 * đồng bộ trong effect (tránh render nối tiếp thừa và lỗi `react-hooks/set-state-in-effect`).
 *
 * @param {string} tuKhoa nội dung ô điểm đến
 * @returns {{items:Array<object>, loading:boolean, error:string}}
 */
export function useDiemDenGoiY(tuKhoa = '') {
  const q = useDebouncedValue(String(tuKhoa || '').trim(), 300);
  const [ketQua, setKetQua] = useState({ q: null, items: [], error: '' });

  useEffect(() => {
    let ignore = false;

    phongCongKhaiService
      .getDiemDen({ q })
      .then((data) => {
        if (ignore) return;
        setKetQua({
          q,
          items: Array.isArray(data?.items) ? data.items : [],
          error: '',
        });
      })
      .catch((err) => {
        if (ignore) return;
        setKetQua({ q, items: [], error: toApiError(err).message });
      });

    return () => {
      ignore = true;
    };
  }, [q]);

  const dangTai = ketQua.q !== q;

  return {
    items: dangTai ? [] : ketQua.items,
    loading: dangTai,
    error: dangTai ? '' : ketQua.error,
  };
}
