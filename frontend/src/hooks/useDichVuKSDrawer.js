// src/hooks/useDichVuKSDrawer.js
import { useCallback, useState } from 'react';
import { dichVuKSService } from '../services/khachsan/dichVuKSService';
import { toApiError } from '../config/http';

export const EMPTY_DICHVUKS_FORM = {
  dvks_ten: '',
  dvks_mota: '',
  dvks_khunggiobatdauphucvu: '',
  dvks_khunggiothoiphucvu: '',
  dvks_soluotphucphutoidatrongngay: '1',
  ndv_ma: '',
  dmdvks_ma: '',
  ldvdl_ma: '',
  khuMa: [],
  // Chỉ dùng khi tạo: mốc giá đầu tiên bắt buộc (UC-KS-DICHVUKS-01 §4).
  gdv_gia: '',
};

const CLOSED = { open: false, item: null, form: EMPTY_DICHVUKS_FORM, error: '', submitting: false };

const toForm = (item) => ({
  dvks_ten: item.dvks_ten || '',
  dvks_mota: item.dvks_mota || '',
  dvks_khunggiobatdauphucvu: (item.dvks_khunggiobatdauphucvu || '').slice(0, 5),
  dvks_khunggiothoiphucvu: (item.dvks_khunggiothoiphucvu || '').slice(0, 5),
  dvks_soluotphucphutoidatrongngay: String(item.dvks_soluotphucphutoidatrongngay ?? 1),
  ndv_ma: item.ndv_ma || '',
  dmdvks_ma: item.dmdvks_ma || '',
  ldvdl_ma: item.ldvdl_ma || '',
  khuMa: Array.isArray(item.khu_ma_list) ? item.khu_ma_list : [],
  // Giá của dịch vụ đã lưu quản lý ở panel Bảng giá, không sửa qua form này.
  gdv_gia: '',
});

/** 4 cột thống kê không gửi lên: backend tự cập nhật (UC-KS-DICHVUKS-01). */
const toPayload = (form) => ({
  dvks_ten: form.dvks_ten.trim(),
  dvks_mota: form.dvks_mota,
  dvks_khunggiobatdauphucvu: form.dvks_khunggiobatdauphucvu,
  dvks_khunggiothoiphucvu: form.dvks_khunggiothoiphucvu,
  dvks_soluotphucphutoidatrongngay: form.dvks_soluotphucphutoidatrongngay || '1',
  ndv_ma: form.ndv_ma,
  dmdvks_ma: form.dmdvks_ma,
  ldvdl_ma: form.ldvdl_ma,
  khuMa: form.khuMa,
  gdv_gia: form.gdv_gia,
});

const validate = (form, isEdit) => {
  if (!form.dvks_ten.trim()) return 'Vui lòng nhập tên dịch vụ.';
  if (!form.dmdvks_ma) return 'Vui lòng chọn danh mục dịch vụ.';
  if (!form.ndv_ma) return 'Vui lòng chọn ngành dịch vụ.';
  if (form.khuMa.length === 0) return 'Vui lòng chọn ít nhất một khu phục vụ.';
  if (!form.dvks_khunggiobatdauphucvu) return 'Vui lòng nhập giờ bắt đầu phục vụ.';
  if (!form.dvks_khunggiothoiphucvu) return 'Vui lòng nhập giờ kết thúc phục vụ.';
  if (
    form.dvks_khunggiothoiphucvu &&
    form.dvks_khunggiobatdauphucvu &&
    form.dvks_khunggiothoiphucvu <= form.dvks_khunggiobatdauphucvu
  ) {
    return 'Giờ kết thúc phải sau giờ bắt đầu.';
  }
  // Trần tồn mỗi ngày của dịch vụ (UC-KH-DATPHONG-02): bắt buộc, nguyên, >= 1.
  const soLuotRaw = String(form.dvks_soluotphucphutoidatrongngay ?? '').trim();
  if (!soLuotRaw) return 'Vui lòng nhập số lượt phục vụ tối đa mỗi ngày.';
  const soLuot = Number(soLuotRaw);
  if (!Number.isInteger(soLuot) || soLuot < 1) {
    return 'Số lượt phục vụ tối đa mỗi ngày phải là số nguyên từ 1 trở lên.';
  }
  if (!isEdit) {
    if (form.gdv_gia === '' || form.gdv_gia === null || form.gdv_gia === undefined) {
      return 'Vui lòng nhập giá dịch vụ.';
    }
    if (Number(form.gdv_gia) < 0 || !Number.isFinite(Number(form.gdv_gia))) {
      return 'Giá dịch vụ phải là số không âm.';
    }
  }
  return '';
};

/**
 * State + thao tác của drawer thêm/sửa dịch vụ.
 * `onSaved({ isEdit, name })` để trang hiện thông báo và tải lại danh sách.
 */
export function useDichVuKSDrawer({ onSaved }) {
  const [state, setState] = useState(CLOSED);

  /** Mở drawer Thêm; truyền `dmdvksMa` để điền sẵn danh mục đang chọn. */
  const openAdd = useCallback(
    (dmdvksMa = '') =>
      setState({
        ...CLOSED,
        open: true,
        form: { ...EMPTY_DICHVUKS_FORM, dmdvks_ma: dmdvksMa },
      }),
    []
  );

  const openEdit = useCallback(
    (item) => setState({ open: true, item, form: toForm(item), error: '', submitting: false }),
    []
  );

  const close = useCallback(() => setState((prev) => ({ ...prev, open: false })), []);

  const setField = useCallback(
    (name, value) =>
      setState((prev) => ({ ...prev, form: { ...prev.form, [name]: value } })),
    []
  );

  /** Trả về bản ghi đã lưu (hoặc null khi không hợp lệ/lỗi) để trang tải ảnh chờ lên. */
  const submit = async (event) => {
    event?.preventDefault?.();
    const { item, form } = state;
    const invalid = validate(form, Boolean(item));
    if (invalid) {
      setState((prev) => ({ ...prev, error: invalid }));
      return null;
    }

    setState((prev) => ({ ...prev, submitting: true, error: '' }));
    try {
      const saved = item
        ? await dichVuKSService.update(item.dvks_ma, toPayload(form))
        : await dichVuKSService.create(toPayload(form));
      setState(CLOSED);
      onSaved?.({ isEdit: Boolean(item), name: form.dvks_ten.trim(), item: saved });
      return saved;
    } catch (error) {
      const apiError = toApiError(error);
      const details = (apiError.errors || [])
        .map((row) => row.message)
        .filter(Boolean)
        .join('; ');
      setState((prev) => ({
        ...prev,
        submitting: false,
        error: details ? `${apiError.message}: ${details}` : apiError.message,
      }));
      return null;
    }
  };

  return { state, openAdd, openEdit, close, setField, submit };
}
