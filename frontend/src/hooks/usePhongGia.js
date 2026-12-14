import { useState, useEffect, useCallback } from "react";
import { khungGioService } from "../services/san/khungGioService";
import { giaPhongService } from "../services/khachsan/giaPhongService";

const usePhongGia = (phongMa, ksMa) => {
  const [khungGios, setKhungGios] = useState([]);
  const [giaMacDinh, setGiaMacDinh] = useState({});
  const [cacDotGia, setCacDotGia] = useState([]);
  const [lichSuGia, setLichSuGia] = useState([]);
  const [chiecKhauPhanTram, setChiecKhauPhanTram] = useState(0); // ✅ Thêm state này
  
  const [loadingKg, setLoadingKg] = useState(false);
  const [loadingGia, setLoadingGia] = useState(false);
  const [error, setError] = useState("");

  const fetchKhungGios = useCallback(() => {
    if (!ksMa) return;
    setLoadingKg(true);
    khungGioService.getAll()
      .then((rows) => setKhungGios(rows || []))
      .catch(() => setError("Lỗi tải khung giờ"))
      .finally(() => setLoadingKg(false));
  }, [ksMa]);

  useEffect(() => {
    fetchKhungGios();
  }, [fetchKhungGios]);

  const refreshGiaMacDinh = useCallback(async () => {
    if (!phongMa) return;
    setLoadingGia(true);
    try {
      const cauHinh = await giaPhongService.getCauHinhGia(phongMa);
      
      const obj = {};
      (cauHinh?.giaMacDinh || []).forEach((item) => {
        obj[item.kg_ma] = {
          gp_giathue: item.gp_giathue,
          so_luong: item.so_luong || 1,
          gp_ngaybatdau: item.gp_ngaybatdau || null,
        };
      });
      setGiaMacDinh(obj);
      
      const history = cauHinh?.lichSuGia || [];
      setLichSuGia(history);
      
      const dots = history.filter(h => h.gp_ten_dot !== 'MẶC ĐỊNH');
      setCacDotGia(dots);

      // ✅ Lưu % chiết khấu
      setChiecKhauPhanTram(Number(cauHinh?.chiecKhauPhanTram) || 0);

    } catch {
      setError("Lỗi tải cấu hình giá");
    } finally {
      setLoadingGia(false);
    }
  }, [phongMa]);

  useEffect(() => {
    refreshGiaMacDinh();
  }, [refreshGiaMacDinh]);

  return {
    khungGios,
    giaMacDinh,
    setGiaMacDinh,
    cacDotGia,
    setCacDotGia,
    lichSuGia,
    chiecKhauPhanTram, // ✅ Export ra ngoài
    loading: loadingKg || loadingGia,
    error,
    refreshDotGia: refreshGiaMacDinh,
    refreshKhungGio: fetchKhungGios,
    refreshGiaMacDinh,
  };
};

export default usePhongGia;