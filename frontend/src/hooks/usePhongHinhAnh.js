import { useState, useEffect } from "react";
import { hinhAnhPhongService } from "../services/khachsan/hinhAnhPhongService";

/**
 * Ảnh phòng hiệu lực của phòng đang chọn (UC-KS-PHONG-04).
 *
 * Dùng state có `key` (mã phòng + lần tải) thay vì setState đồng bộ trong
 * effect: `loading` suy ra từ việc dữ liệu đã ứng với khoá hiện tại chưa.
 */
const usePhongHinhAnh = (phongMa) => {
  const [token, setToken] = useState(0);
  const [state, setState] = useState({ key: null, data: [], error: "" });

  useEffect(() => {
    if (!phongMa) return undefined;

    let active = true;
    const key = `${phongMa}:${token}`;

    hinhAnhPhongService
      .getByPhong(phongMa)
      .then((rows) => {
        if (!active) return;
        setState({ key, data: rows || [], error: "" });
      })
      .catch((err) => {
        if (!active) return;
        setState({
          key,
          data: [],
          error: err.response?.data?.message || "Không thể tải ảnh phòng",
        });
      });

    return () => {
      active = false;
    };
  }, [phongMa, token]);

  const key = phongMa ? `${phongMa}:${token}` : null;
  // Giữ dữ liệu của phòng đang xem trong lúc tải lại (đổi thứ tự ảnh, thêm/xoá
  // ảnh) để lưới ảnh không nháy về skeleton; chỉ hiện skeleton khi đổi phòng.
  const sameRoom = !!key && !!state.key && state.key.split(":")[0] === phongMa;
  const ready = !!key && state.key === key;

  return {
    data: sameRoom ? state.data : [],
    loading: !!phongMa && !sameRoom,
    error: ready ? state.error : "",
    reload: () => setToken((value) => value + 1),
  };
};

export default usePhongHinhAnh;
