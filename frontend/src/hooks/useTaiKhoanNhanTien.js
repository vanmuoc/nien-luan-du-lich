// src/hooks/useTaiKhoanNhanTien.js
import { useMemo, useState } from 'react';
import { taiKhoanNhanTienService } from '../services/khachsan/taiKhoanNhanTienService';
import { useNganHangOptions } from './useNganHangOptions';
import { usePagedList } from './usePagedList';

/**
 * Dữ liệu + thao tác cho khối "Tài khoản nhận tiền" nằm trong trang hồ sơ khách sạn
 * (UC-KS-TAIKHOAN-02).
 *
 * - Danh sách phân trang **phía server** qua `usePagedList` (FE-PAG-01..14).
 * - `nganHangDaDung` để form thêm chỉ hiện ngân hàng chưa có tài khoản.
 * - Các thao tác ghi trả `{ ok, error }` để component tự hiện toast; `dangChay` giữ
 *   đúng khoá nút trong lúc chờ (khoá `mac-dinh-…`, `secret-…`, `xoa-…`).
 *
 * Component chỉ đọc hook, không gọi axios (FE-HK-01).
 */
export function useTaiKhoanNhanTien(options = {}) {
  // Khoá query riêng để không đụng tham số `page` của danh sách khác trên cùng trang.
  const {
    paramKey = 'taiKhoanPage',
    pageSizeKey = 'taiKhoanPageSize',
  } = options;

  const list = usePagedList(taiKhoanNhanTienService.getPage, {
    removeItem: taiKhoanNhanTienService.remove,
    paramKey,
    pageSizeKey,
  });
  const nganHang = useNganHangOptions();
  const [dangChay, setDangChay] = useState('');

  const nganHangDaDung = useMemo(
    () => new Set(list.items.map((item) => item.nhg_ma)),
    [list.items]
  );

  /** Chạy một thao tác rồi tải lại danh sách; lỗi trả về cho component hiện toast. */
  const chayViec = async (khoa, viec) => {
    setDangChay(khoa);
    try {
      await viec();
      list.reload();
      return { ok: true };
    } catch (error) {
      return { ok: false, error };
    } finally {
      setDangChay('');
    }
  };

  const them = (payload) => chayViec('luu', () => taiKhoanNhanTienService.create(payload));

  const sua = (nhgMa, payload) =>
    chayViec('luu', () => taiKhoanNhanTienService.update(nhgMa, payload));

  const datMacDinh = (nhgMa) =>
    chayViec(`mac-dinh-${nhgMa}`, () => taiKhoanNhanTienService.datMacDinh(nhgMa));

  const luuSecret = (nhgMa, secret) =>
    chayViec(`secret-${nhgMa}`, () => taiKhoanNhanTienService.luuSecret(nhgMa, secret));

  /**
   * Xoá dòng: giao cho `usePagedList.remove` để xoá dòng cuối trang cuối thì lùi trang
   * (FE-PAG-06) — vì vậy không gọi thêm `reload` ở đây.
   */
  const xoa = async (nhgMa) => {
    setDangChay(`xoa-${nhgMa}`);
    try {
      await list.remove(nhgMa);
      return { ok: true };
    } catch (error) {
      return { ok: false, error };
    } finally {
      setDangChay('');
    }
  };

  return {
    items: list.items,
    total: list.total,
    page: list.page,
    pageSize: list.pageSize,
    totalPages: list.totalPages,
    loading: list.loading,
    error: list.error,
    reload: list.reload,
    setPage: list.setPage,
    setPageSize: list.setPageSize,
    nganHang: {
      items: nganHang.items,
      loading: nganHang.loading,
      error: nganHang.error,
    },
    nganHangDaDung,
    dangChay,
    them,
    sua,
    datMacDinh,
    luuSecret,
    xoa,
  };
}

export default useTaiKhoanNhanTien;
