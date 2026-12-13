// src/pages/hotel/ThongBao.jsx
import { useCallback, useEffect, useRef, useState } from 'react';
import { thongBaoKSService } from '../../services/khachsan/thongBaoKSService';
import { usePagedList } from '../../hooks/usePagedList';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import Pagination from '../../components/common/Pagination';
import ToastNotification from '../../components/common/Crud/ToastNotification';
import ImageThumb from '../../components/common/ImageThumb';
import ThongBaoDetailDrawer from '../../components/thongbao/ThongBaoDetailDrawer';
import { toApiError } from '../../config/http';

const EMPTY_TOAST = { show: false, message: '', type: 'success' };
const FILTERS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'unread', label: 'Chưa đọc' },
  { value: 'read', label: 'Đã đọc' },
];

const formatDateTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const ThongBaoKS = () => {
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search);
  const [trangThai, setTrangThai] = useState('all');

  const list = usePagedList(thongBaoKSService.getPage, {
    q,
    params: { trangThai },
  });

  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState(EMPTY_TOAST);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailId, setDetailId] = useState('');
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [markingAll, setMarkingAll] = useState(false);
  const detailSeq = useRef(0);

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(EMPTY_TOAST), 3000);
  };

  const refreshUnread = useCallback(async () => {
    try {
      const data = await thongBaoKSService.getUnreadCount();
      setUnread(Number(data?.so_chua_doc) || 0);
    } catch {
      // Không chặn trang khi chỉ số chưa đọc lỗi; danh sách vẫn dùng được.
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    thongBaoKSService
      .getUnreadCount()
      .then((data) => {
        if (!ignore) setUnread(Number(data?.so_chua_doc) || 0);
      })
      .catch(() => {
        // Không chặn trang khi chỉ số chưa đọc lỗi; danh sách vẫn dùng được.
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

  const loadDetail = async (id) => {
    const ticket = ++detailSeq.current;
    setDetailLoading(true);
    setDetailError('');
    try {
      const data = await thongBaoKSService.getById(id);
      if (ticket !== detailSeq.current) return;
      setDetail(data);

      if (!data.tbaks_daxem) {
        await thongBaoKSService.markRead(id);
        if (ticket !== detailSeq.current) return;
        setDetail((prev) => (prev ? { ...prev, tbaks_daxem: true } : prev));
        refreshUnread();
        list.reload();
      }
    } catch (error) {
      if (ticket === detailSeq.current) setDetailError(toApiError(error).message);
    } finally {
      if (ticket === detailSeq.current) setDetailLoading(false);
    }
  };

  const openDetail = (item) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailId(item.tba_ma);
    loadDetail(item.tba_ma);
  };

  const handleMarkAll = async () => {
    setMarkingAll(true);
    try {
      const data = await thongBaoKSService.markAllRead();
      showToast(`Đã đánh dấu ${data?.so_da_cap_nhat ?? 0} thông báo là đã đọc.`);
      setUnread(0);
      list.reload();
    } catch (error) {
      showToast(toApiError(error).message, 'error');
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="flex h-full flex-col space-y-5 overflow-y-auto bg-background p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-headline-md font-headline-md font-bold text-on-surface">
            Thông báo và kiến nghị
          </h1>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            Thông báo từ quản trị sàn, kèm hình ảnh và tệp đính kèm.
          </p>
        </div>
        <button
          type="button"
          onClick={handleMarkAll}
          disabled={markingAll || unread === 0}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-outline-variant px-4 text-label-md font-label-md font-semibold text-on-surface hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <span className="material-symbols-outlined text-[20px]">done_all</span>
          {markingAll ? 'Đang cập nhật...' : 'Đánh dấu tất cả đã đọc'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {unread > 0 && (
          <span className="rounded-full bg-primary-container/15 px-3 py-1 text-label-sm font-semibold text-primary">
            {unread} thông báo chưa đọc
          </span>
        )}
        <span className="text-body-sm text-on-surface-variant">Tổng: {list.total} thông báo</span>
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <input
          type="search"
          value={search}
          onChange={(event) => handleSearch(event.target.value)}
          placeholder="Tìm theo tiêu đề hoặc nội dung..."
          className="min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container md:flex-1"
        />
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => handleFilter(filter.value)}
              className={`min-h-11 rounded-lg border px-3 text-label-sm font-semibold transition-colors sm:min-h-9 ${
                trangThai === filter.value
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {list.loading && list.items.length === 0 ? (
        <div className="space-y-3">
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
          <span className="material-symbols-outlined text-4xl">mark_email_read</span>
          <p className="mt-2 text-body-md">
            {q || trangThai !== 'all'
              ? 'Không có thông báo phù hợp với bộ lọc.'
              : 'Chưa có thông báo nào từ quản trị sàn.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {list.items.map((item) => (
            <li key={item.tbaks_ma}>
              <button
                type="button"
                onClick={() => openDetail(item)}
                className={`flex w-full min-w-0 gap-3 rounded-xl border bg-surface-container-lowest p-3 text-left shadow-sm transition-colors hover:bg-surface-container-low/60 sm:p-4 ${
                  item.tbaks_daxem
                    ? 'border-outline-variant/60'
                    : 'border-primary/50 ring-1 ring-primary/10'
                }`}
              >
                <ImageThumb
                  src={item.anh_dai_dien}
                  name={item.tba_tieude}
                  className="h-12 w-12 shrink-0 object-cover"
                  textClassName="text-sm"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-title-sm font-title-sm font-semibold text-on-surface">
                      {item.tba_tieude}
                    </span>
                    {!item.tbaks_daxem && (
                      <span className="shrink-0 rounded-full bg-primary-container/15 px-2 py-0.5 text-label-sm font-semibold text-primary">
                        Chưa đọc
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-label-sm text-outline">
                    {formatDateTime(item.tba_thoidiem)}
                    {item.ten_san ? ` · ${item.ten_san}` : ''}
                  </span>
                  <span className="mt-1 line-clamp-2 break-words text-body-sm text-on-surface-variant">
                    {item.tba_noidung}
                  </span>
                  <span className="mt-2 flex flex-wrap gap-1.5 text-label-sm text-outline">
                    {item.so_hinh > 0 && (
                      <span className="inline-flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[15px]">image</span>
                        {item.so_hinh}
                      </span>
                    )}
                    {item.so_tep > 0 && (
                      <span className="inline-flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[15px]">attach_file</span>
                        {item.so_tep}
                      </span>
                    )}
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

      <ThongBaoDetailDrawer
        isOpen={detailOpen}
        onClose={() => setDetailOpen(false)}
        data={detail}
        loading={detailLoading}
        error={detailError}
        onRetry={() => loadDetail(detailId)}
      />

      <ToastNotification toast={toast} />
    </div>
  );
};

export default ThongBaoKS;
