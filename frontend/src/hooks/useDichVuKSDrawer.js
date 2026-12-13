// src/hooks/useDichVuKSDrawer.js
import { useCallback, useState } from 'react';
import { dichVuKSService } from '../services/khachsan/dichVuKSService';
import { toApiError } from '../config/http';

export const EMPTY_DICHVUKS_FORM = {
  dvks_ten: '',
  dvks_mota: '',
  dvks_khunggiobatdauphucvu: '',
  dvks_khunggiothoiphucvu: '',
  dvks_soluotphucphutoidatrongngay: '0',
  ndv_ma: '',
  dmdvks_ma: '',
  ldvdl_ma: '',
  khuMa: [],
};

const CLOSED = { open: false, item: null, form: EMPTY_DICHVUKS_FORM, error: '', submitting: false };

const toForm = (item) => ({
  dvks_ten: item.dvks_ten || '',
  dvks_mota: item.dvks_mota || '',
  dvks_khunggiobatdauphucvu: (item.dvks_khunggiobatdauphucvu || '').slice(0, 5),
  dvks_khunggiothoiphucvu: (item.dvks_khunggiothoiphucvu || '').slice(0, 5),
  dvks_soluotphucphutoidatrongngay: String(item.dvks_soluotphucphutoidatrongngay ?? 0),
  ndv_ma: item.ndv_ma || '',
  dmdvks_ma: item.dmdvks_ma || '',
  ldvdl_ma: item.ldvdl_ma || '',
  khuMa: Array.isArray(item.khu_ma_list) ? item.khu_ma_list : [],
});

/** 4 cột thống kê không gửi lên: backend tự cập nhật (UC-KS-DICHVUKS-01). */
const toPayload = (form) => ({
  dvks_ten: form.dvks_ten.trim(),
  dvks_mota: form.dvks_mota,
  dvks_khunggiobatdauphucvu: form.dvks_khunggiobatdauphucvu,
  dvks_khunggiothoiphucvu: form.dvks_khunggiothoiphucvu,
  dvks_soluotphucphutoidatrongngay: form.dvks_soluotphucphutoidatrongngay || '0',
  ndv_ma: form.ndv_ma,
  dmdvks_ma: form.dmdvks_ma,
  ldvdl_ma: form.ldvdl_ma,
  khuMa: form.khuMa,
});

const validate = (form) => {
  if (!form.dvks_ten.trim()) return 'Vui lòng nhập tên dịch vụ.';
  if (!form.dmdvks_ma) return 'Vui lòng chọn danh mục dịch vụ.';
  if (!form.ndv_ma) return 'Vui lòng chọn ngành dịch vụ.';
  if (form.khuMa.length === 0) return 'Vui lòng chọn ít nhất một khu phục vụ.';
  if (
    form.dvks_khunggiobatdauphucvu &&
    form.dvks_khunggiothoiphucvu &&
    form.dvks_khunggiothoiphucvu <= form.dvks_khunggiobatdauphucvu
  ) {
    return 'Giờ kết thúc phải sau giờ bắt đầu.';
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
    const invalid = validate(form);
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
