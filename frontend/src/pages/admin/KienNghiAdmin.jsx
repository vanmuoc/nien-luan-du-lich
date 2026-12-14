// src/pages/admin/KienNghiAdmin.jsx
import { useEffect, useRef, useState } from 'react';
import { kienNghiAdminService } from '../../services/san/kienNghiAdminService';
import { usePagedList } from '../../hooks/usePagedList';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useConfirm } from '../../contexts/ConfirmContext';
import Pagination from '../../components/common/Pagination';
import ToastNotification from '../../components/common/Crud/ToastNotification';
import KhachSanLoc from '../../components/kiennghi/KhachSanLoc';
import KienNghiThreadDrawer from '../../components/kiennghi/KienNghiThreadDrawer';
import { toApiError } from '../../config/http';
import { buildKienNghiFormData } from '../../utils/kienNghiFormData';
import {
  KIEN_NGHI_FILTERS,
  formatDateTime,
  trangThaiClass,
  trangThaiLabel,
} from '../../utils/kienNghi';

const EMPTY_TOAST = { show: false, message: '', type: 'success' };

const KienNghiAdmin = () => {
  const confirm = useConfirm();
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search);
  const [trangThai, setTrangThai] = useState('all');
  const [khachSan, setKhachSan] = useState(null);

  const list = usePagedList(kienNghiAdminService.getPage, {
    q,
    params: { trangThai, ksMa: khachSan?.ks_ma || '' },
  });

  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState(EMPTY_TOAST);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailId, setDetailId] = useState('');
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const detailSeq = useRef(0);

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(EMPTY_TOAST), 3000);
  };

  const refreshUnread = async () => {
    try {
      const data = await kienNghiAdminService.getUnreadCount();
      setUnread(Number(data?.so_chua_doc) || 0);
    } catch {
      // Không chặn trang khi chỉ số chưa đọc lỗi.
    }
  };

  useEffect(() => {
    let ignore = false;
    kienNghiAdminService
      .getUnreadCount()
      .then((data) => {
        if (!ignore) setUnread(Number(data?.so_chua_doc) || 0);
      })
      .catch(() => {
        // Không chặn trang khi chỉ số chưa đọc lỗi.
      });
    return () => {
      ignore = true;
    };
  }, []);

  const resetPage = () => {
    if (list.page !== 1) list.setPage(1);
  };

  const handleSearch = (value) => {
    setSearch(value);
    resetPage();
  };

  const handleFilter = (value) => {
    setTrangThai(value);
    resetPage();
  };

  const handleHotel = (value) => {
    setKhachSan(value);
    resetPage();
  };

  const loadDetail = async (id, { silent = false } = {}) => {
    const ticket = ++detailSeq.current;
    if (!silent) {
      setDetailLoading(true);
      setDetailError('');
    }

    try {
      const data = await kienNghiAdminService.getById(id);
      if (ticket !== detailSeq.current) return;
      setDetail(data);
      refreshUnread();
      list.reload();
    } catch (error) {
      if (ticket !== detailSeq.current) return;
      if (silent) showToast(toApiError(error).message, 'error');
      else setDetailError(toApiError(error).message);
    } finally {
      if (!silent && ticket === detailSeq.current) setDetailLoading(false);
    }
  };

  const openDetail = (item) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailId(item.kn_ma);
    loadDetail(item.kn_ma);
  };

  const handleReply = async (payload) => {
    await kienNghiAdminService.reply(detailId, buildKienNghiFormData(payload));
    await loadDetail(detailId, { silent: true });
  };

  const handleCloseTicket = async () => {
    if (!detail) return;
    const accepted = await confirm(
      `Đóng kiến nghị "${detail.kn_tieude}" (${detail.kn_ma})? Sau khi đóng, cả hai bên không thể trả lời nữa.`,
      { title: 'Đóng kiến nghị', confirmText: 'Đóng', danger: true }
    );
    if (!accepted) return;

    try {
      await kienNghiAdminService.close(detailId);
      showToast(`Đã đóng kiến nghị ${detailId}.`);
      await loadDetail(detailId, { silent: true });
      refreshUnread();
    } catch (error) {
      showToast(toApiError(error).message, 'error');
    }
  };

  return (
    <div className="flex h-full flex-col space-y-5 overflow-y-auto bg-background p-4 sm:p-6">
      <div className="min-w-0">
        <h1 className="text-headline-md font-headline-md font-bold text-on-surface">
          Kiến nghị khách sạn
        </h1>
        <p className="mt-1 text-body-sm text-on-surface-variant">
          Theo dõi, trả lời và đóng kiến nghị do các khách sạn gửi lên.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {unread > 0 && (
          <span className="rounded-full bg-primary-container/15 px-3 py-1 text-label-sm font-semibold text-primary">
            {unread} kiến nghị có tin mới
          </span>
        )}
        <span className="text-body-sm text-on-surface-variant">Tổng: {list.total} kiến nghị</span>
      </div>

      <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
        <input
          type="search"
          value={search}
          onChange={(event) => handleSearch(event.target.value)}
          placeholder="Tìm theo mã, tiêu đề, nội dung hoặc khách sạn..."
          className="min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container xl:flex-1"
        />
        <KhachSanLoc value={khachSan} onChange={handleHotel} />
        <div className="flex flex-wrap gap-1.5">
          {KIEN_NGHI_FILTERS.map((filter) => (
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
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 3xl:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-40 animate-pulse rounded-xl bg-surface-container" />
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
          <span className="material-symbols-outlined text-4xl">forum</span>
          <p className="mt-2 text-body-md">
            {q || trangThai !== 'all' || khachSan
              ? 'Không có kiến nghị phù hợp với bộ lọc.'
              : 'Chưa có khách sạn nào gửi kiến nghị.'}
          </p>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2 3xl:grid-cols-3">
          {list.items.map((item) => (
            <button
              key={item.kn_ma}
              type="button"
              onClick={() => openDetail(item)}
              className={`flex min-w-0 flex-col rounded-xl border bg-surface-container-lowest p-4 text-left shadow-sm transition-colors hover:bg-surface-container-low/60 ${
                item.co_tin_moi
                  ? 'border-primary/50 ring-1 ring-primary/10'
                  : 'border-outline-variant/60'
              }`}
            >
              <div className="flex min-w-0 items-start gap-2">
                <h2 className="min-w-0 flex-1 break-words text-title-md font-title-md font-semibold text-on-surface">
                  {item.kn_tieude}
                </h2>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-label-sm font-semibold ${trangThaiClass(
                    item.ttkn_ma
                  )}`}
                >
                  {trangThaiLabel(item.ttkn_ma)}
                </span>
              </div>

              <p className="mt-0.5 truncate text-label-sm text-outline">
                {item.kn_ma} · {item.ks_ten || item.ks_ma}
              </p>

              <p className="mt-2 line-clamp-3 break-words text-body-sm text-on-surface-variant">
                {item.tin_cuoi_noidung || 'Chưa có nội dung.'}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5 text-label-sm">
                <span className="rounded-full bg-surface-container px-2 py-0.5 text-on-surface-variant">
                  {item.so_tin} tin nhắn
                </span>
                {item.so_hinh > 0 && (
                  <span className="rounded-full bg-surface-container px-2 py-0.5 text-on-surface-variant">
                    {item.so_hinh} hình
                  </span>
                )}
                {item.so_tep > 0 && (
                  <span className="rounded-full bg-surface-container px-2 py-0.5 text-on-surface-variant">
                    {item.so_tep} tệp
                  </span>
                )}
                {item.co_tin_moi && (
                  <span className="rounded-full bg-primary-container/15 px-2 py-0.5 font-semibold text-primary">
                    Tin mới
                  </span>
                )}
              </div>

              <p className="mt-2 text-label-sm text-outline">
                Cập nhật {formatDateTime(item.kn_capnhat)}
              </p>
            </button>
          ))}
        </section>
      )}

      <Pagination
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        totalPages={list.totalPages}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />

      <KienNghiThreadDrawer
        isOpen={detailOpen}
        onClose={() => setDetailOpen(false)}
        data={detail}
        loading={detailLoading}
        error={detailError}
        onRetry={() => loadDetail(detailId)}
        role="admin"
        onReply={handleReply}
        onCloseTicket={handleCloseTicket}
      />

      <ToastNotification toast={toast} />
    </div>
  );
};

export default KienNghiAdmin;
