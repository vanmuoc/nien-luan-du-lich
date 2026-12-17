// src/hooks/useDanhGiaDon.js
import { useCallback, useEffect, useState } from 'react';
import { danhGiaService } from '../services/khachhang/danhGiaService';
import { toApiError } from '../config/http';

/**
 * Trạng thái đánh giá của một đơn của khách (UC-KH-DANHGIA-01, UC-KH-DANHGIA-02).
 *
 * Cùng cơ chế `requestKey` như `useChiTietDonDatPhong`: gắn kết quả với đúng tham số đã hỏi
 * nên không gọi `setState` đồng bộ trong effect, `loading` suy ra bằng so sánh khoá.
 *
 * @param {string} hdksMa
 */
export function useDanhGiaDon(hdksMa) {
  const [reloadKey, setReloadKey] = useState(0);
  const [dangGui, setDangGui] = useState(false);
  const requestKey = `${hdksMa}|${reloadKey}`;

  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    if (!hdksMa) return undefined;

    let ignore = false;
    danhGiaService
      .getCuaDon(hdksMa)
      .then((data) => {
        if (ignore) return;
        setState({ key: requestKey, data, error: null });
      })
      .catch((error) => {
        if (ignore) return;
        setState({ key: requestKey, data: null, error: toApiError(error) });
      });

    return () => {
      ignore = true;
    };
  }, [hdksMa, requestKey]);

  const loading = Boolean(hdksMa) && state.key !== requestKey;
  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  /** Gửi nhận xét phòng/dịch vụ; lỗi ném ra để page hiện message của BE. */
  const gui = useCallback(
    async (payload) => {
      setDangGui(true);
      try {
        const data = await danhGiaService.gui(hdksMa, payload);
        setState({ key: requestKey, data, error: null });
        return data;
      } finally {
        setDangGui(false);
      }
    },
    [hdksMa, requestKey]
  );

  /**
   * Gửi **một** tiêu chí (vệ sinh/phục vụ). BE trả đúng mục vừa ghi ⇒ thay mục đó trong
   * `data.tieuChi` thay vì tải lại cả đơn.
   */
  const guiTieuChi = useCallback(
    async (payload) => {
      setDangGui(true);
      try {
        const muc = await danhGiaService.guiTieuChi(hdksMa, payload);
        setState((truoc) => {
          if (!truoc.data) return truoc;
          const tieuChi = (truoc.data.tieuChi || []).map((item) =>
            item.loai === muc.loai ? muc : item
          );
          return { ...truoc, data: { ...truoc.data, tieuChi } };
        });
        return muc;
      } finally {
        setDangGui(false);
      }
    },
    [hdksMa]
  );

  /** Gắn ảnh cho nhận xét đã gửi — BE trả mục đó kèm `hinh_anh[]`; page gọi `reload()`. */
  const guiAnhPhong = useCallback(
    (phongMa, files, mota) => danhGiaService.guiAnhPhong(hdksMa, phongMa, files, mota),
    [hdksMa]
  );
  const guiAnhDichVu = useCallback(
    (dvksMa, files, mota) => danhGiaService.guiAnhDichVu(hdksMa, dvksMa, files, mota),
    [hdksMa]
  );
  const guiAnhTieuChi = useCallback(
    (loai, files, mota) => danhGiaService.guiAnhTieuChi(hdksMa, loai, files, mota),
    [hdksMa]
  );

  return {
    data: loading ? null : state.data,
    loading,
    error: loading ? null : state.error,
    reload,
    gui,
    guiTieuChi,
    guiAnhPhong,
    guiAnhDichVu,
    guiAnhTieuChi,
    dangGui,
  };
}
