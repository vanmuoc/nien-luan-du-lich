// src/hooks/useTinhList.js
import { tinhService } from '../services/san/tinhService';
import { usePagedList } from './usePagedList';

const fetchPage = (query) => tinhService.getPage(query);
const removeItem = (id) => tinhService.remove(id);

/** Danh sách tỉnh có phân trang + thêm/sửa/xoá (FE-PAG-08). */
export function useTinhList({ q = '' } = {}) {
  const list = usePagedList(fetchPage, {
    q,
    removeItem,
    paramKey: 'page',
    pageSizeKey: 'pageSize',
  });

  /** Thêm mới (không có id) hoặc cập nhật, sau đó tải lại đúng trang hiện tại. */
  const save = async (id, payload) => {
    const result = id ? await tinhService.update(id, payload) : await tinhService.create(payload);
    list.reload();
    return result;
  };

  return { ...list, save };
}
