// src/hooks/useTaiKhoanNhanTienSan.js
import { useMemo, useState } from 'react';
import { taiKhoanNhanTienSanService } from '../services/san/taiKhoanNhanTienSanService';
import { useNganHangOptions } from './useNganHangOptions';
import { usePagedList } from './usePagedList';

/**
 * Dữ liệu + thao tác cho trang "Tài khoản nhận phí sàn" (UC-ADM-PHISAN-01).
 *
 * Cùng khuôn với hook của khách sạn (`useTaiKhoanNhanTien`) nhưng gọi endpoint
 * `/tai-khoan-nhan-tien-san`; `stmdtl_ma` do backend lấy từ token.
 */
export function useTaiKhoanNhanTienSan(options = {}) {
  const { paramKey = 'taiKhoanSanPage', pageSizeKey = 'taiKhoanSanPageSize' } = options;

  const list = usePagedList(taiKhoanNhanTienSanService.getPage, {
    removeItem: taiKhoanNhanTienSanService.remove,
    paramKey,
    pageSizeKey,
  });
  const nganHang = useNganHangOptions();
  const [dangChay, setDangChay] = useState('');

  const nganHangDaDung = useMemo(
    () => new Set(list.items.map((item) => item.nhg_ma)),
    [list.items]
  );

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

  const them = (payload) => chayViec('luu', () => taiKhoanNhanTienSanService.create(payload));
  const sua = (nhgMa, payload) =>
    chayViec('luu', () => taiKhoanNhanTienSanService.update(nhgMa, payload));
  const datMacDinh = (nhgMa) =>
    chayViec(`mac-dinh-${nhgMa}`, () => taiKhoanNhanTienSanService.datMacDinh(nhgMa));
  const luuSecret = (nhgMa, secret) =>
    chayViec(`secret-${nhgMa}`, () => taiKhoanNhanTienSanService.luuSecret(nhgMa, secret));

  /** Xoá dòng: để `usePagedList.remove` lùi trang khi xoá dòng cuối (FE-PAG-06). */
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

export default useTaiKhoanNhanTienSan;
