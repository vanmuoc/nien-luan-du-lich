// src/hooks/useDanhMucDichVuKSDrawer.js
import { useCallback, useRef, useState } from 'react';
import { danhMucDichVuKSService } from '../services/khachsan/danhMucDichVuKSService';
import { toApiError } from '../config/http';

const EMPTY_FORM = { dmdvks_ten: '', dmdvks_mota: '' };

const CLOSED = {
  open: false,
  item: null,
  form: EMPTY_FORM,
  file: null,
  preview: '',
  error: '',
  submitting: false,
};

/**
 * State + thao tác drawer thêm/sửa danh mục dịch vụ (kèm 1 icon).
 * Danh mục gửi lên bằng `FormData` vì có thể kèm tệp `iconFile`.
 */
export function useDanhMucDichVuKSDrawer({ onSaved }) {
  const [state, setState] = useState(CLOSED);
  const previewUrl = useRef('');

  const revokePreview = useCallback(() => {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = '';
  }, []);

  const openAdd = useCallback(() => {
    revokePreview();
    setState({ ...CLOSED, open: true, form: { ...EMPTY_FORM } });
  }, [revokePreview]);

  const openEdit = useCallback(
    (item) => {
      revokePreview();
      setState({
        open: true,
        item,
        form: {
          dmdvks_ten: item.dmdvks_ten || '',
          dmdvks_mota: item.dmdvks_mota || '',
        },
        file: null,
        preview: item.dmdvks_icon || '',
        error: '',
        submitting: false,
      });
    },
    [revokePreview]
  );

  const close = useCallback(() => setState((prev) => ({ ...prev, open: false })), []);

  const setField = useCallback(
    (name, value) => setState((prev) => ({ ...prev, form: { ...prev.form, [name]: value } })),
    []
  );

  /** Chọn icon mới: giữ URL xem trước để thu hồi khi đổi/đóng. */
  const setFile = useCallback(
    (file) => {
      revokePreview();
      if (!file) {
        setState((prev) => ({ ...prev, file: null, preview: prev.item?.dmdvks_icon || '' }));
        return;
      }
      previewUrl.current = URL.createObjectURL(file);
      setState((prev) => ({ ...prev, file, preview: previewUrl.current }));
    },
    [revokePreview]
  );

  /** Trả bản ghi đã lưu (hoặc null) để trang cập nhật lựa chọn/thông báo. */
  const submit = async (event) => {
    event?.preventDefault?.();
    const ten = state.form.dmdvks_ten.trim();
    if (!ten) {
      setState((prev) => ({ ...prev, error: 'Vui lòng nhập tên danh mục.' }));
      return null;
    }

    const body = new FormData();
    body.append('dmdvks_ten', ten);
    body.append('dmdvks_mota', state.form.dmdvks_mota || '');
    if (state.file) body.append('iconFile', state.file);

    setState((prev) => ({ ...prev, submitting: true, error: '' }));
    try {
      const saved = state.item
        ? await danhMucDichVuKSService.update(state.item.dmdvks_ma, body)
        : await danhMucDichVuKSService.create(body);
      revokePreview();
      setState(CLOSED);
      onSaved?.({ isEdit: Boolean(state.item), item: saved });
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

  return { state, openAdd, openEdit, close, setField, setFile, submit };
}
