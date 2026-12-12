// src/hooks/useCatalogList.js
import { usePagedList } from './usePagedList';

/**
 * Danh sách danh mục phân trang phía server + thêm/sửa/xoá (FE-PAG-08).
 * `service` phải là object ổn định (import từ services/san), không tạo mới mỗi render.
 *
 * @param {{getPage:Function, create:Function, update:Function, remove:Function}} service
 * @param {{q?:string, params?:object}} options
 */
export function useCatalogList(service, { q = '', params } = {}) {
  const list = usePagedList(service.getPage, { q, params, removeItem: service.remove });

  /** Thêm mới (không có id) hoặc cập nhật, sau đó tải lại đúng trang hiện tại. */
  const save = async (id, payload) => {
    const result = id ? await service.update(id, payload) : await service.create(payload);
    list.reload();
    return result;
  };

  return { ...list, save };
}
