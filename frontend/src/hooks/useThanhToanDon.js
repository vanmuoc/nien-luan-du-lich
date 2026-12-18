// src/hooks/useThanhToanDon.js
import { useCallback, useEffect, useState } from 'react';
import { thanhToanService } from '../services/khachhang/thanhToanService';
import { toApiError } from '../config/http';

/** Nhịp hỏi lại trạng thái tiền (ms) — đủ nhanh để khách thấy "đã thanh toán". */
const CHU_KY_HOI_LAI = 5000;

const TRANG_THAI_BAN_DAU = {
  key: null,
  thanhToan: null,
  trangThai: null,
  error: null,
  hetPhien: false,
};

/**
 * Tạo QR và theo dõi trạng thái thanh toán của một đơn (UC-KH-THANHTOAN-01).
 *
 * - `active = true` (mở hộp thoại) ⇒ gọi `POST .../payment` một lần; backend idempotent
 *   nên mở lại không sinh thêm mã, không đổi nội dung chuyển khoản.
 * - Sau đó hỏi `GET .../payment` mỗi 5 giây cho tới khi **đã thanh toán** hoặc đơn bị huỷ.
 * - **`404` = phiên giữ chỗ đã kết thúc** (đơn tạm bị xoá khi hết 2 phút hoặc khi khách
 *   huỷ): không phải lỗi hệ thống, nên hook gắn cờ `hetPhien` để hộp thoại đóng êm và
 *   form đặt phòng hiện lại dữ liệu đã nhập thay vì báo "không tạo được mã" (`TT-04`,
 *   `TT-05`).
 * - Cùng cơ chế `requestKey` như `useChiTietDonDatPhong`: gắn kết quả với đúng lần gọi
 *   nên không `setState` đồng bộ trong effect và không hiện dữ liệu của đơn trước.
 *
 * Page chỉ đọc `{ thanhToan, trangThai, loading, error, ... }`, không gọi axios (FE-HK-01).
 *
 * @param {string} hdksMa
 * @param {{active?: boolean}} [options]
 */
export function useThanhToanDon(hdksMa, { active = false } = {}) {
  const [lanThu, setLanThu] = useState(0);
  const [state, setState] = useState(TRANG_THAI_BAN_DAU);

  const requestKey = `${hdksMa}|${lanThu}`;

  useEffect(() => {
    if (!active || !hdksMa) return undefined;

    let ignore = false;

    thanhToanService
      .create(hdksMa)
      .then((data) => {
        if (ignore) return;
        setState({ key: requestKey, thanhToan: data, trangThai: null, error: null, hetPhien: false });
      })
      .catch((err) => {
        if (ignore) return;
        const apiError = toApiError(err);
        const hetPhien = apiError.status === 404;
        setState({
          key: requestKey,
          thanhToan: null,
          trangThai: null,
          error: hetPhien ? null : apiError,
          hetPhien,
        });
      });

    return () => {
      ignore = true;
    };
  }, [active, hdksMa, requestKey]);

  const loading = Boolean(active && hdksMa) && state.key !== requestKey;
  const thanhToan = loading ? null : state.thanhToan;
  const trangThai = loading ? null : state.trangThai;
  const hetPhien = loading ? false : state.hetPhien;

  const daThanhToan =
    trangThai?.trang_thai_tt === 'DA_THANH_TOAN' || thanhToan?.trang_thai === 'DA_THANH_TOAN';
  const daHuy = trangThai?.ttd_ma === 'TTD02' || hetPhien;
  const daKetThuc = daThanhToan || daHuy;

  const maThanhToan = thanhToan?.tt_ma;
  const trangThaiGiaoDich = thanhToan?.trang_thai;

  useEffect(() => {
    if (!active || !hdksMa || !maThanhToan || daKetThuc) return undefined;

    let ignore = false;

    const hoi = async () => {
      try {
        const data = await thanhToanService.getTrangThai(hdksMa);
        if (ignore) return;
        setState((prev) => ({
          ...prev,
          trangThai: data,
          thanhToan: data?.thanh_toan ?? prev.thanhToan,
        }));
      } catch (err) {
        if (ignore) return;
        const apiError = toApiError(err);
        // Đơn vừa bị xoá (hết hạn/huỷ ở tab khác) ⇒ kết thúc phiên, không báo lỗi.
        if (apiError.status === 404) {
          setState((prev) => ({ ...prev, error: null, hetPhien: true }));
          return;
        }
        setState((prev) => ({ ...prev, error: apiError }));
      }
    };

    const id = setInterval(hoi, CHU_KY_HOI_LAI);
    return () => {
      ignore = true;
      clearInterval(id);
    };
  }, [active, hdksMa, maThanhToan, trangThaiGiaoDich, daKetThuc]);

  const thuLai = useCallback(() => setLanThu((value) => value + 1), []);

  /**
   * Huỷ đơn chưa thanh toán (đóng mã QR ở bước đặt phòng).
   * Trả `{ ok, error }` để component hiện thông báo thay vì ném ra ngoài.
   */
  const huyDon = useCallback(async () => {
    try {
      await thanhToanService.huyDon(hdksMa);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: toApiError(error) };
    }
  }, [hdksMa]);

  return {
    thanhToan,
    trangThai,
    loading,
    error: loading ? null : state.error,
    daThanhToan,
    daHuy,
    hetPhien,
    thuLai,
    huyDon,
  };
}
