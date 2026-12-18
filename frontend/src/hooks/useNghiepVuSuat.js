// src/hooks/useNghiepVuSuat.js
import { useCallback, useRef, useState } from 'react';
import { checkinService } from '../services/khachsan/checkinService';

/**
 * Lấy **một suất** của đơn từ danh sách lễ tân để mở hộp thoại nhận/trả ngay trong
 * màn tra cứu phòng (UC-KS-CHECKIN-01, TON-21).
 *
 * - Chi tiết ô chỉ biết `hdks_ma` + `don_vi`; hộp thoại cần đủ suất (tên khách, sức
 *   chứa, giờ hẹn) nên hỏi lại đúng nguồn `GET /api/le-tan?q=<mã đơn>&ngay=<ngày>`
 *   của màn lễ tân — không tự dựng dữ liệu (NOFAB-02).
 * - `q` là mã đơn nên thường chỉ một đơn; vẫn đối chiếu `don_vi` trước khi dùng và
 *   chỉ nhận suy luận "một suất duy nhất" khi đơn thật sự có đúng một suất.
 * - Bấm liên tiếp: bỏ response cũ bằng `seq` (FE-PAG-11).
 *
 * @returns {{timSuat: (input:{hdks_ma:string, don_vi:string|number, ngay:string,
 *   pageSize?:number}) => Promise<object|null>, dangTai: boolean}}
 */
export function useNghiepVuSuat() {
  const [dangTai, setDangTai] = useState(false);
  const seq = useRef(0);

  const timSuat = useCallback(async ({ hdks_ma, don_vi, ngay, pageSize = 100 }) => {
    if (!hdks_ma) return null;

    const ticket = ++seq.current;
    setDangTai(true);
    try {
      const result = await checkinService.getPage({
        q: hdks_ma,
        ngay,
        page: 1,
        pageSize,
      });
      if (ticket !== seq.current) return null;

      const ds = Array.isArray(result.data) ? result.data : [];
      const cuaDon = ds.filter((item) => item.hdks_ma === hdks_ma);
      const dungSuat = cuaDon.find((item) => String(item.don_vi) === String(don_vi));
      if (dungSuat) return dungSuat;

      // Đơn chỉ có một suất mà `don_vi` lệch kiểu (số ↔ chuỗi) thì vẫn dùng được.
      return cuaDon.length === 1 ? cuaDon[0] : null;
    } finally {
      if (ticket === seq.current) setDangTai(false);
    }
  }, []);

  return { timSuat, dangTai };
}

export default useNghiepVuSuat;
