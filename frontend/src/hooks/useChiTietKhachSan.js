// src/hooks/useChiTietKhachSan.js
import { useEffect, useState } from "react";
import { phongCongKhaiService } from "../services/khachhang/congKhaiService";
import { toApiError } from "../config/http";

/**
 * Trang khách sạn công khai (UC-KH-KHACHSAN-01): thông tin khách sạn + phòng theo danh mục phòng.
 *
 * Cùng cơ chế `requestKey` như `useChiTietPhongCongKhai`: đổi khách sạn là biết ngay "đang tải",
 * và response của khách sạn cũ không ghi đè (cờ `ignore`).
 */
const useChiTietKhachSan = (ksMa) => {
  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = `${ksMa}|${reloadKey}`;

  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let ignore = false;

    if (ksMa) {
      phongCongKhaiService
        .getKhachSan(ksMa)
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
  }, [ksMa, requestKey]);

  const loading = state.key !== requestKey;

  return {
    data: loading ? null : state.data,
    loading,
    error: loading ? null : state.error,
    reload: () => setReloadKey((value) => value + 1),
  };
};

export default useChiTietKhachSan;
