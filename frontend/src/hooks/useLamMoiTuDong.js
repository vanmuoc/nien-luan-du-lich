// src/hooks/useLamMoiTuDong.js
import { useEffect, useRef } from 'react';

/**
 * Gọi `onTick` mỗi `giay` giây **chỉ khi tab đang hiện** (TON-18, UC-KS-TRACUU-01 §6.7).
 *
 * - Tab ẩn ⇒ bỏ qua nhịp, không phát request.
 * - Tab hiện lại ⇒ gọi ngay một lần rồi tiếp tục nhịp cũ.
 *
 * Luôn dùng phiên bản `onTick` mới nhất qua `ref` để không phải khởi tạo lại
 * `setInterval` mỗi lần render.
 *
 * @param {() => void} onTick
 * @param {number} giay chu kỳ, `<= 0` ⇒ tắt tự làm mới
 */
export function useLamMoiTuDong(onTick, giay = 20) {
  const moiNhat = useRef(onTick);

  useEffect(() => {
    moiNhat.current = onTick;
  }, [onTick]);

  useEffect(() => {
    if (!giay || giay <= 0) return undefined;

    const chay = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      moiNhat.current?.();
    };

    const id = setInterval(chay, giay * 1000);
    const khiHienLai = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        moiNhat.current?.();
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', khiHienLai);
    }

    return () => {
      clearInterval(id);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', khiHienLai);
      }
    };
  }, [giay]);
}

export default useLamMoiTuDong;
