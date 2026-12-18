// src/hooks/useSuaKhach.js
import { useCallback, useMemo, useState } from 'react';
import { checkinService } from '../services/khachsan/checkinService';
import { toApiError } from '../config/http';
import {
  khachGuiLen,
  khachTuDuLieu,
  loiDinhDangKhach,
  moTaLoiKhach,
  soKhachToiDaSuat,
  taoKhachTrong,
  truongKhachThieu,
} from '../utils/leTan';

/**
 * Hộp thoại **sửa khách lưu trú** của một suất đang ở (UC-KS-CHECKIN-01 §4.4, `CI-24`).
 *
 * - Hook giữ dữ liệu biểu mẫu + gọi service; page chỉ mở/đóng và tải lại đơn.
 * - Gửi **toàn bộ** danh sách khách một lần (`PUT .../checkin/:donVi/khach`); `cki_so_khach`
 *   do server đặt lại theo số khách mới.
 * - Thêm khách dừng ở **sức chứa phòng** (`CI-26`); lỗi định dạng tại ô (`CI-27`), lỗi
 *   `422` hiện đủ `errors[]` kèm vị trí khách (`CI-28`).
 * - Suất đã trả phòng thì server trả `409` — FE chỉ mở nút khi suất đang ở.
 *
 * @param {string} hdksMa mã đơn trên URL
 * @param {{onSaved?: (ketQua: object) => void}} options
 */
export function useSuaKhach(hdksMa, { onSaved } = {}) {
  const [suat, setSuat] = useState(null);
  const [khach, setKhach] = useState([]);
  const [dangGui, setDangGui] = useState(false);
  const [loi, setLoi] = useState('');
  // Đã bấm **Lưu khách** ít nhất một lần ⇒ bắt đầu hiện lỗi định dạng tại ô (CI-27).
  const [daThuGui, setDaThuGui] = useState(false);

  /** Mở hộp thoại: nạp khách đã khai, chưa khai thì một biểu mẫu trống (dữ liệu trước `038`). */
  const mo = useCallback((item) => {
    const ds =
      Array.isArray(item?.khach) && item.khach.length
        ? item.khach.map(khachTuDuLieu)
        : [taoKhachTrong()];
    setSuat(item || null);
    setKhach(ds);
    setLoi('');
    setDaThuGui(false);
  }, []);

  const dong = useCallback(() => {
    if (dangGui) return;
    setSuat(null);
    setKhach([]);
    setLoi('');
    setDaThuGui(false);
  }, [dangGui]);

  /** Thêm biểu mẫu khách — dừng ở sức chứa phòng (`CI-26`). */
  const them = useCallback(() => {
    setKhach((prev) =>
      prev.length >= soKhachToiDaSuat(suat) ? prev : [...prev, taoKhachTrong()]
    );
  }, [suat]);

  const xoa = useCallback((index) => {
    setKhach((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  }, []);

  const doi = useCallback((index, field, value) => {
    setKhach((prev) =>
      prev.map((nguoi, i) => (i === index ? { ...nguoi, [field]: value } : nguoi))
    );
  }, []);

  /** Lỗi định dạng theo từng khách, chỉ dựng sau lần **Lưu khách** đầu tiên (`CI-27`). */
  const dsLoi = useMemo(() => {
    if (!daThuGui) return [];
    return khach.map((nguoi) => {
      const loiKhach = loiDinhDangKhach(nguoi);
      return Object.keys(loiKhach).length ? loiKhach : null;
    });
  }, [daThuGui, khach]);

  const luu = useCallback(async () => {
    if (!suat || dangGui) return false;

    // Kiểm nhanh phía FE; server vẫn kiểm lại toàn bộ (định dạng giấy tờ, trùng số…).
    const thieu = [];
    const toiDa = soKhachToiDaSuat(suat);
    if (khach.length > toiDa) {
      thieu.push(`Tối đa ${toiDa} khách theo sức chứa phòng`);
    }
    khach.forEach((nguoi, index) => {
      const ds = truongKhachThieu(nguoi);
      if (ds.length) thieu.push(`Khách ${index + 1}: thiếu ${ds.join(', ')}`);
      for (const message of Object.values(loiDinhDangKhach(nguoi))) {
        thieu.push(`Khách ${index + 1}: ${message}`);
      }
    });
    const soGiayTo = khach.map((nguoi) => String(nguoi.soGiayTo ?? '').trim());
    const trung = soGiayTo.findIndex(
      (so, index) => so && soGiayTo.indexOf(so) !== index
    );
    if (trung >= 0) thieu.push(`Số giấy tờ bị trùng trong suất (khách ${trung + 1})`);

    if (thieu.length) {
      setDaThuGui(true);
      setLoi(thieu.join(' · '));
      return false;
    }

    setDangGui(true);
    setLoi('');
    try {
      const ketQua = await checkinService.thayKhach(
        hdksMa,
        suat.don_vi,
        khach.map(khachGuiLen)
      );
      setSuat(null);
      setKhach([]);
      setDaThuGui(false);
      onSaved?.(ketQua);
      return true;
    } catch (error) {
      // Hiện đủ `errors[]` kèm vị trí khách, không chỉ `message` chung (CI-28).
      setDaThuGui(true);
      setLoi(moTaLoiKhach(toApiError(error)));
      return false;
    } finally {
      setDangGui(false);
    }
  }, [suat, dangGui, khach, hdksMa, onSaved]);

  return {
    dangMo: Boolean(suat),
    suat,
    khach,
    dsLoi,
    dangGui,
    loi,
    mo,
    dong,
    them,
    xoa,
    doi,
    luu,
  };
}

export default useSuaKhach;
