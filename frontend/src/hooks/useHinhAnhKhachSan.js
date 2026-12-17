// src/hooks/useHinhAnhKhachSan.js
import { useEffect, useState } from "react";
import { hinhAnhKhachSanService } from "../services/khachsan/hinhAnhKhachSanService";

/**
 * Ảnh giới thiệu của khách sạn đang đăng nhập (UC-KS-HINHANHKS-01).
 *
 * Dùng state có `token` thay vì setState đồng bộ trong effect: `loading` suy ra từ
 * việc dữ liệu đã ứng với lần tải hiện tại chưa. Giữ dữ liệu cũ trong lúc tải lại
 * (thêm/xoá/đổi thứ tự ảnh) để lưới ảnh không nháy về skeleton.
 */
const useHinhAnhKhachSan = () => {
  const [token, setToken] = useState(0);
  const [state, setState] = useState({ key: null, data: [], error: "" });

  useEffect(() => {
    let active = true;
    const key = String(token);

    hinhAnhKhachSanService
      .getAll()
      .then((rows) => {
        if (!active) return;
        setState({ key, data: Array.isArray(rows) ? rows : [], error: "" });
      })
      .catch((error) => {
        if (!active) return;
        setState({
          key,
          data: [],
          error:
            error?.response?.data?.message || "Không thể tải ảnh khách sạn",
        });
      });

    return () => {
      active = false;
    };
  }, [token]);

  const key = String(token);
  const ready = state.key === key;

  return {
    data: state.data,
    loading: !ready,
    error: ready ? state.error : "",
    reload: () => setToken((value) => value + 1),
  };
};

export default useHinhAnhKhachSan;
