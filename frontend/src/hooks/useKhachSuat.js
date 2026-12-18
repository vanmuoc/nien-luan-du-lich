// src/hooks/useKhachSuat.js
import { useCallback, useRef, useState } from 'react';
import { datPhongKSService } from '../services/khachsan/datPhongService';
import { toApiError } from '../config/http';

/**
 * Khách lưu trú của **một suất** mở từ bảng lễ tân (`CI-29`).
 *
 * - Danh sách lễ tân **không** trả khách đầy đủ (`CI-25`), nên khi mở hộp thoại hook
 *   gọi `GET /api/dat-phong-ks/:hdksMa` rồi lấy đúng `phongVatLy[].khach` của `don_vi`
 *   — không thêm endpoint, không đổi hợp đồng API.
 * - `suat` = **ảnh chụp dòng** lúc bấm (giữ giờ hẹn/giờ trả dự kiến) hợp nhất với suất
 *   trong chi tiết đơn (giờ nhận/trả mới nhất).
 * - Bấm dòng khác khi request cũ chưa xong thì bỏ response cũ (`seq`), không ghi đè.
 * - Trả `{ dangMo, suat, khach, loading, error, mo, dong, thuLai }` cho component
 *   `HopThoaiKhachSuat` (component chỉ nhận props — FE-CP-01).
 */
export function useKhachSuat() {
  const [suat, setSuat] = useState(null);
  const [khach, setKhach] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const seq = useRef(0);

  const tai = useCallback(async (anhChup) => {
    const ticket = ++seq.current;
    setLoading(true);
    setError('');

    try {
      const don = await datPhongKSService.getById(anhChup.hdks_ma);
      if (ticket !== seq.current) return;

      const dsSuat = Array.isArray(don?.phongVatLy) ? don.phongVatLy : [];
      const chiTiet =
        dsSuat.find((item) => Number(item?.don_vi) === Number(anhChup.don_vi)) || null;

      if (!chiTiet) {
        setKhach([]);
        setError('Suất này không còn trong đơn — đóng hộp thoại và tải lại danh sách.');
        return;
      }

      setSuat({ ...anhChup, ...chiTiet });
      setKhach(Array.isArray(chiTiet.khach) ? chiTiet.khach : []);
    } catch (err) {
      if (ticket !== seq.current) return;
      setKhach([]);
      setError(toApiError(err).message);
    } finally {
      if (ticket === seq.current) setLoading(false);
    }
  }, []);

  const mo = useCallback(
    (dong) => {
      if (!dong) return;
      setSuat(dong);
      setKhach([]);
      setError('');
      setLoading(true);
      tai(dong);
    },
    [tai]
  );

  const dong = useCallback(() => {
    seq.current += 1;
    setSuat(null);
    setKhach([]);
    setError('');
    setLoading(false);
  }, []);

  const thuLai = useCallback(() => {
    if (suat) tai(suat);
  }, [suat, tai]);

  return { dangMo: Boolean(suat), suat, khach, loading, error, mo, dong, thuLai };
}
