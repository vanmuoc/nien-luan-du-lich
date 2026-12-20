// src/hooks/useDanhGiaCongKhai.js
import { useCallback, useEffect, useState } from 'react';
import { danhGiaService } from '../services/khachhang/danhGiaService';
import { toApiError } from '../config/http';

const PAGE_SIZE_MAC_DINH = 20;

const EMPTY_META = {
  page: 1,
  pageSize: PAGE_SIZE_MAC_DINH,
  total: 0,
  totalPages: 0,
};
const EMPTY_TOM_TAT = {
  diem_trung_binh: null,
  diem_dichvu: null,
  diem_vesinh: null,
  diem_phucvu: null,
  so_danh_gia: 0,
  so_danh_gia_phong: 0,
  so_danh_gia_dichvu: 0,
  so_danh_gia_vesinh: 0,
  so_danh_gia_phucvu: 0,
};

/**
 * Danh sách nhận xét công khai của một phòng (`loai = 'phong'`) hoặc một khách sạn
 * (`loai = 'khachsan'`) — phân trang phía server (FE-PAG-01..05, FE-PAG-11).
 *
 * Trang + cỡ trang gắn với `loai|ma|tiêu chí`: đổi phòng/khách sạn hoặc đổi tiêu chí lọc
 * thì tự về trang 1 **không** phát sinh thêm một lần gọi API cho trang cũ.
 *
 * @param {'phong'|'khachsan'} loai
 * @param {string} ma `phong_ma` hoặc `ks_ma`
 * @param {string} [loaiNhanXet] tiêu chí lọc của danh sách khách sạn
 *   (`phong`/`dichvu`/`vesinh`/`phucvu`; rỗng = cả 4 loại)
 */
export function useDanhGiaCongKhai(loai, ma, loaiNhanXet = '') {
  // Chỉ endpoint khách sạn có bộ lọc tiêu chí; danh sách phòng luôn là toàn bộ phòng đó.
  const loc = loai === 'khachsan' ? loaiNhanXet || '' : '';
  const khoaDoiTuong = `${loai}|${ma || ''}|${loc}`;
  const [dieuKhien, setDieuKhien] = useState({
    khoa: khoaDoiTuong,
    page: 1,
    pageSize: PAGE_SIZE_MAC_DINH,
  });
  const [reloadKey, setReloadKey] = useState(0);

  // Đổi đối tượng ⇒ luôn đọc trang 1 với cỡ trang mặc định.
  const page = dieuKhien.khoa === khoaDoiTuong ? dieuKhien.page : 1;
  const pageSize = dieuKhien.khoa === khoaDoiTuong ? dieuKhien.pageSize : PAGE_SIZE_MAC_DINH;
  const requestKey = `${khoaDoiTuong}|${page}|${pageSize}|${reloadKey}`;

  const [state, setState] = useState({
    key: null,
    data: [],
    meta: EMPTY_META,
    tomTat: EMPTY_TOM_TAT,
    error: null,
  });

  useEffect(() => {
    if (!ma) return undefined;

    let ignore = false;
    const goi =
      loai === 'khachsan'
        ? danhGiaService.getKhachSanCongKhai
        : danhGiaService.getPhongCongKhai;

    goi(ma, { page, pageSize, ...(loc ? { loai: loc } : {}) })
      .then((result) => {
        if (ignore) return;
        setState({
          key: requestKey,
          data: result.data,
          meta: result.meta,
          tomTat: result.tomTat,
          error: null,
        });
      })
      .catch((error) => {
        if (ignore) return;
        setState({
          key: requestKey,
          data: [],
          meta: { ...EMPTY_META, pageSize },
          tomTat: EMPTY_TOM_TAT,
          error: toApiError(error),
        });
      });

    return () => {
      ignore = true;
    };
  }, [loai, ma, loc, page, pageSize, requestKey]);

  const loading = Boolean(ma) && state.key !== requestKey;

  const setPage = useCallback(
    (next) =>
      setDieuKhien((truoc) => ({
        khoa: khoaDoiTuong,
        page: Math.max(1, Number(next) || 1),
        pageSize: truoc.khoa === khoaDoiTuong ? truoc.pageSize : PAGE_SIZE_MAC_DINH,
      })),
    [khoaDoiTuong]
  );

  const setPageSize = useCallback(
    (next) => {
      const size = Number(next);
      setDieuKhien({
        khoa: khoaDoiTuong,
        page: 1,
        pageSize: size > 0 ? size : PAGE_SIZE_MAC_DINH,
      });
    },
    [khoaDoiTuong]
  );

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  return {
    duLieu: loading ? [] : state.data,
    meta: state.meta,
    tomTat: state.tomTat,
    loading,
    error: loading ? null : state.error,
    page,
    pageSize,
    setPage,
    setPageSize,
    reload,
  };
}
