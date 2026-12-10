import { useState, useEffect, useCallback } from "react";
import { tienNghiPhongService } from "../services/khachsan/tienNghiPhongService";

const usePhongTienNghi = (phongMa) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTienNghi = useCallback(async () => {
    if (!phongMa) {
      setData([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const rows = await tienNghiPhongService.getByPhong(phongMa);
      setData(rows || []);
    } catch (err) {
      console.error("Lỗi tải tiện nghi phòng:", err);
      setError(err.response?.data?.message || "Không thể tải tiện nghi phòng");
    } finally {
      setLoading(false);
    }
  }, [phongMa]);

  useEffect(() => {
    fetchTienNghi();
  }, [fetchTienNghi]);

  return { data, loading, error, reload: fetchTienNghi };
};

export default usePhongTienNghi;