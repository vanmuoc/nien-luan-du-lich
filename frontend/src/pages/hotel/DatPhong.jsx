// src/pages/hotel/DatPhong.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { datPhongKSService } from '../../services/khachsan/datPhongService';
import { trangThaiDonService } from '../../services/san/trangThaiDonService';
import { usePagedList } from '../../hooks/usePagedList';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import Pagination from '../../components/common/Pagination';
import {
  formatThoiDiem,
  formatTien,
  lopTrangThai,
  moTaKhoangNgay,
  nhanTrangThai,
} from '../../utils/donDatPhong';

/**
 * Danh sách đơn khách đặt phòng của khách sạn đang đăng nhập (UC-KS-DONHANG-01).
 *
 * - Chỉ đọc; `ks_ma` lấy từ token ở backend (SEC-10) nên trang không gửi mã khách sạn.
 * - Phân trang **phía server** + lọc trạng thái + tìm mã đơn/tên khách/SĐT (`usePagedList`).
 * - Nút lọc trạng thái lấy từ API tra cứu `trangthaidon` (trạng thái là dữ liệu, không hard-code).
 */
const DatPhongKS = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search);
  const [trangThai, setTrangThai] = useState('all');
  const [trangThaiList, setTrangThaiList] = useState([]);

  const list = usePagedList(datPhongKSService.getPage, {
    q,
    params: { ttd: trangThai === 'all' ? '' : trangThai },
  });

  // Bộ lọc trạng thái: đọc một lần; lỗi không chặn danh sách (vẫn còn nút "Tất cả").
  useEffect(() => {
    let ignore = false;
    trangThaiDonService
      .lookup()
      .then((data) => {
        if (!ignore) setTrangThaiList(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!ignore) setTrangThaiList([]);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const handleSearch = (value) => {
    setSearch(value);
    if (list.page !== 1) list.setPage(1);
  };

  const handleFilter = (value) => {
    setTrangThai(value);
    if (list.page !== 1) list.setPage(1);
  };

  const boLoc = [
    { value: 'all', label: 'Tất cả' },
    ...trangThaiList.map((item) => ({ value: item.ttd_ma, label: item.ttd_ten })),
  ];

  return (
    <div className="flex h-full flex-col space-y-5 overflow-y-auto bg-background p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-on-surface sm:text-3xl">Đơn đặt phòng</h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Đơn khách đặt trực tuyến cho phòng của khách sạn, mới nhất trước.
          </p>
        </div>
        <span className="text-sm text-on-surface-variant">Tổng: {list.total} đơn</span>
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <input
          type="search"
          value={search}
          onChange={(event) => handleSearch(event.target.value)}
          placeholder="Tìm theo mã đơn, tên khách hoặc số điện thoại..."
          className="min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary md:flex-1"
        />
        <div className="flex flex-wrap gap-1.5">
          {boLoc.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => handleFilter(item.value)}
              className={`min-h-11 rounded-lg border px-3 text-xs font-semibold transition-colors sm:min-h-9 ${
                trangThai === item.value
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {list.loading && list.items.length === 0 ? (
        <div className="space-y-3" aria-hidden="true">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-28 animate-pulse rounded-xl bg-surface-container" />
          ))}
        </div>
      ) : list.error ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-error-container p-4 text-on-error-container">
          <span>{list.error}</span>
          <button
            type="button"
            onClick={list.reload}
            className="min-h-11 rounded-lg border border-on-error-container/40 px-3 font-semibold sm:min-h-9"
          >
            Thử lại
          </button>
        </div>
      ) : list.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest p-8 text-center text-outline">
          <span className="material-symbols-outlined text-4xl">receipt_long</span>
          <p className="mt-2 text-sm">
            {q || trangThai !== 'all'
              ? 'Không có đơn phù hợp với bộ lọc.'
              : 'Chưa có đơn đặt phòng nào.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {list.items.map((don) => (
            <li key={don.hdks_ma}>
              <button
                type="button"
                onClick={() => navigate(`/hotel/dat-phong/${encodeURIComponent(don.hdks_ma)}`)}
                className="flex w-full min-w-0 flex-col gap-3 rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-3 text-left shadow-sm transition-colors hover:bg-surface-container-low/60 sm:flex-row sm:items-center sm:p-4"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-container/15 text-primary">
                  <span className="material-symbols-outlined text-[22px]">calendar_month</span>
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-on-surface">{don.hdks_ma}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${lopTrangThai(
                        don.ttd_ma
                      )}`}
                    >
                      {nhanTrangThai(don)}
                    </span>
                  </span>

                  <span className="mt-0.5 block truncate text-sm font-medium text-on-surface">
                    {don.hdks_tenkhach}
                    {don.hdks_sdt ? ` · ${don.hdks_sdt}` : ''}
                  </span>

                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-on-surface-variant">
                    <span>{moTaKhoangNgay(don) || 'Chưa có ngày'}</span>
                    <span>·</span>
                    <span>{don.so_phong} phòng</span>
                    <span>·</span>
                    <span>Đặt lúc {formatThoiDiem(don.hdks_thoidiemlaphd) || '—'}</span>
                  </span>
                </span>

                <span className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                  <span className="text-base font-bold text-primary">
                    {formatTien(don.tong_tien_thanhtoan)}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-xs font-medium text-on-surface-variant">
                    Chi tiết
                    <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Pagination
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        totalPages={list.totalPages}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
    </div>
  );
};

export default DatPhongKS;
