// src/hooks/useChiTietPhongCongKhai.js
import { useEffect, useState } from "react";
import { phongCongKhaiService } from "../services/khachhang/congKhaiService";
import { toApiError } from "../config/http";

/**
 * Chi tiết phòng công khai + lịch giá `soNgay` ngày (UC-KH-PHONG-01).
 * Cùng cơ chế `requestKey` như danh sách: đổi số ngày xem là biết ngay "đang tải".
 */
const useChiTietPhongCongKhai = (phongMa, soNgay = 14) => {
  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = `${phongMa}|${soNgay}|${reloadKey}`;

  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let ignore = false;

    // Route đã bảo đảm có `:phongMa`; chỉ gọi API khi tham số tồn tại.
    if (phongMa) {
      phongCongKhaiService
        .getChiTiet(phongMa, { soNgay })
        .then((data) => {
          if (ignore) return;
          setState({ key: requestKey, data, error: null });
        })
        .catch((error) => {
          if (ignore) return;
          setState({ key: requestKey, data: null, error: toApiError(error) });
        });
    }

    return () => {
      ignore = true;
    };
  }, [phongMa, soNgay, requestKey]);

  const loading = state.key !== requestKey;

  return {
    data: loading ? null : state.data,
    loading,
    error: loading ? null : state.error,
    reload: () => setReloadKey((value) => value + 1),
  };
};

export default useChiTietPhongCongKhai;
