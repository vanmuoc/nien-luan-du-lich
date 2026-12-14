import { useCallback, useRef, useState } from "react";
import { duyetPhongService } from "../services/san/duyetPhongService";
import { toApiError } from "../config/http";

const EMPTY = { phongMa: null, data: null, loading: false, error: "" };

/**
 * Tải chi tiết phòng cho màn duyệt (admin). Không dùng effect: trang gọi
 * `load(phongMa)` ngay khi mở drawer, `reload()` dùng cho nút Thử lại.
 */
const useDuyetPhongDetail = () => {
  const [state, setState] = useState(EMPTY);
  const requestRef = useRef(0);

  const fetchDetail = useCallback(async (phongMa) => {
    if (!phongMa) return;
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setState({ phongMa, data: null, loading: true, error: "" });
    try {
      const data = await duyetPhongService.getDetail(phongMa);
      if (requestRef.current !== requestId) return;
      setState({ phongMa, data, loading: false, error: "" });
    } catch (err) {
      if (requestRef.current !== requestId) return;
      setState({
        phongMa,
        data: null,
        loading: false,
        error: toApiError(err).message || "Không tải được chi tiết phòng",
      });
    }
  }, []);

  const reload = useCallback(
    () => fetchDetail(state.phongMa),
    [fetchDetail, state.phongMa],
  );

  return { ...state, load: fetchDetail, reload };
};

export default useDuyetPhongDetail;
