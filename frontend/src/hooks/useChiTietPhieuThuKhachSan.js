// src/hooks/useChiTietPhieuThuKhachSan.js
import { useCallback, useEffect, useRef, useState } from 'react';
import { phiSanKhachSanService } from '../services/khachsan/phiSanKhachSanService';
import { toApiError } from '../config/http';
import { usePagedList } from './usePagedList';

/** Nhịp hỏi lại trạng thái phiếu khi khách sạn đang mở QR (ms). */
const NHIP_HOI = 15000;

/**
 * Chi tiết phiếu thu phí sàn của khách sạn + tự cập nhật khi tiền về
 * (UC-KS-PHISAN-01).
 *
 * - QR do BE dựng; FE chỉ hiển thị (`qr_url`).
 * - Đang còn nợ ⇒ hỏi lại mỗi 15 giây để webhook SePay xác nhận là trang tự đổi trạng
 *   thái, không cần tải lại.
 * - Đơn trong phiếu phân trang **phía server** với khoá query riêng (`donPage`) để
 *   không đụng tham số của danh sách khác (FE-PAG-08).
 */
export function useChiTietPhieuThuKhachSan(ttpsMa) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);
  const conNo = useRef(true);

  useEffect(() => {
    let ignore = false;

    const tai = async (hienLoading) => {
      if (hienLoading) setLoading(true);
      try {
        const result = await phiSanKhachSanService.getChiTiet(ttpsMa);
        if (ignore) return;
        conNo.current = Boolean(result.con_no);
        setData(result);
        setError(null);
      } catch (err) {
        if (!ignore) setError(toApiError(err));
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    tai(true);

    const dongHo = window.setInterval(() => {
      if (conNo.current) tai(false);
    }, NHIP_HOI);

    return () => {
      ignore = true;
      window.clearInterval(dongHo);
    };
  }, [ttpsMa, reloadToken]);

  const fetchDon = useCallback(
    (query) => phiSanKhachSanService.getDon(ttpsMa, query),
    [ttpsMa]
  );

  const don = usePagedList(fetchDon, {
    paramKey: 'donPage',
    pageSizeKey: 'donPageSize',
    pageSize: 10,
  });

  return {
    data,
    loading,
    error,
    reload: () => setReloadToken((value) => value + 1),
    don,
  };
}

export default useChiTietPhieuThuKhachSan;
