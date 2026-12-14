// src/pages/hotel/KienNghi.jsx
import { useEffect, useRef, useState } from 'react';
import { kienNghiKSService } from '../../services/khachsan/kienNghiKSService';
import { usePagedList } from '../../hooks/usePagedList';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useConfirm } from '../../contexts/ConfirmContext';
import Pagination from '../../components/common/Pagination';
import ToastNotification from '../../components/common/Crud/ToastNotification';
import KienNghiFormModal from '../../components/kiennghi/KienNghiFormModal';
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

const KienNghiKS = () => {
  const confirm = useConfirm();
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search);
  const [trangThai, setTrangThai] = useState('all');

  const list = usePagedList(kienNghiKSService.getPage, {
    q,
    params: { trangThai },
    removeItem: kienNghiKSService.remove,
  });

  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState(EMPTY_TOAST);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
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
      const data = await kienNghiKSService.getUnreadCount();
      setUnread(Number(data?.so_chua_doc) || 0);
    } catch {
      // Không chặn trang khi chỉ số chưa đọc lỗi.
    }
  };

  useEffect(() => {
    let ignore = false;
    kienNghiKSService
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

  const handleSearch = (value) => {
    setSearch(value);
    if (list.page !== 1) list.setPage(1);
  };

  const handleFilter = (value) => {
    setTrangThai(value);
    if (list.page !== 1) list.setPage(1);
  };

  const loadDetail = async (id, { silent = false } = {}) => {
    const ticket = ++detailSeq.current;
    if (!silent) {
      setDetailLoading(true);
      setDetailError('');
    }

    try {
      const data = await kienNghiKSService.getById(id);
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

  const openCompose = () => {
    setEditing(null);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = () => {
    if (!detail) return;
    setEditing({
      kn_tieude: detail.kn_tieude,
      noidung: detail.thread?.[0]?.kntd_noidung || '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleCreate = async (payload) => {
    setSubmitting(true);
    setFormError('');
    try {
      await kienNghiKSService.create(buildKienNghiFormData(payload));
      setFormOpen(false);
      showToast('Gửi kiến nghị thành công.');
      list.reload();
      refreshUnread();
    } catch (error) {
      setFormError(toApiError(error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (payload) => {
    setSubmitting(true);
    setFormError('');
    try {
      await kienNghiKSService.update(
        detailId,
        buildKienNghiFormData(payload)
      );
      setFormOpen(false);
      setEditing(null);
      showToast('Cập nhật kiến nghị thành công.');
      loadDetail(detailId, { silent: true });
    } catch (error) {
      setFormError(toApiError(error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (payload) => {
    await kienNghiKSService.reply(detailId, buildKienNghiFormData(payload));
    await loadDetail(detailId, { silent: true });
  };

  const handleDelete = async () => {
    if (!detail) return;
    const accepted = await confirm(
      `Xóa kiến nghị "${detail.kn_tieude}" (${detail.kn_ma})? Hành động này không thể hoàn tác.`,
      { title: 'Xóa kiến nghị', confirmText: 'Xóa' }
    );
    if (!accepted) return;

    try {
      await list.remove(detailId);
      setDetailOpen(false);
      setDetail(null);
      showToast(`Đã xóa kiến nghị ${detailId}.`);
      refreshUnread();
    } catch (error) {
      showToast(toApiError(error).message, 'error');
    }
  };

  return (
    <div className="flex h-full flex-col space-y-5 overflow-y-auto bg-background p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-headline-md font-headline-md font-bold text-on-surface">
            Kiến nghị của khách sạn
          </h1>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            Gửi kiến nghị tới quản trị sàn và theo dõi phản hồi trong từng phiếu.
          </p>
        </div>
        <button
          type="button"
          onClick={openCompose}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary-container px-4 text-label-md font-label-md font-semibold text-on-primary hover:bg-primary sm:w-auto"
        >
          <span className="material-symbols-outlined text-[20px]">add_comment</span>
          Gửi kiến nghị
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {unread > 0 && (
          <span className="rounded-full bg-primary-container/15 px-3 py-1 text-label-sm font-semibold text-primary">
            {unread} kiến nghị có tin mới
          </span>
        )}
        <span className="text-body-sm text-on-surface-variant">Tổng: {list.total} kiến nghị</span>
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <input
          type="search"
          value={search}
          onChange={(event) => handleSearch(event.target.value)}
          placeholder="Tìm theo mã, tiêu đề hoặc nội dung..."
          className="min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container md:flex-1"
        />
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
          <span className="material-symbols-outlined text-4xl">forum</span>
          <p className="mt-2 text-body-md">
            {q || trangThai !== 'all'
              ? 'Không có kiến nghị phù hợp với bộ lọc.'
              : 'Chưa có kiến nghị nào. Bấm "Gửi kiến nghị" để bắt đầu.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {list.items.map((item) => (
            <li key={item.kn_ma}>
              <button
                type="button"
                onClick={() => openDetail(item)}
                className={`flex w-full min-w-0 gap-3 rounded-xl border bg-surface-container-lowest p-3 text-left shadow-sm transition-colors hover:bg-surface-container-low/60 sm:p-4 ${
                  item.co_tin_moi
                    ? 'border-primary/50 ring-1 ring-primary/10'
                    : 'border-outline-variant/60'
                }`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-container/15 text-primary">
                  <span className="material-symbols-outlined text-[22px]">forum</span>
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-title-sm font-title-sm font-semibold text-on-surface">
                      {item.kn_tieude}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-label-sm font-semibold ${trangThaiClass(
                        item.ttkn_ma
                      )}`}
                    >
                      {trangThaiLabel(item.ttkn_ma)}
                    </span>
                    {item.co_tin_moi && (
                      <span className="shrink-0 rounded-full bg-primary-container/15 px-2 py-0.5 text-label-sm font-semibold text-primary">
                        Tin mới
                      </span>
                    )}
                  </span>

                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-label-sm text-outline">
                    <span>{item.kn_ma}</span>
                    <span>·</span>
                    <span>{formatDateTime(item.kn_capnhat)}</span>
                    <span>·</span>
                    <span>{item.so_tin} tin nhắn</span>
                  </span>

                  <span className="mt-1 line-clamp-2 break-words text-body-sm text-on-surface-variant">
                    {item.tin_cuoi_noidung || 'Chưa có nội dung.'}
                  </span>

                  {(item.so_hinh > 0 || item.so_tep > 0) && (
                    <span className="mt-2 flex flex-wrap gap-2 text-label-sm text-outline">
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
                  )}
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

      <KienNghiFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={editing ? handleUpdate : handleCreate}
        initial={editing}
        mode={editing ? 'edit' : 'create'}
        submitting={submitting}
        error={formError}
      />

      <KienNghiThreadDrawer
        isOpen={detailOpen}
        onClose={() => setDetailOpen(false)}
        data={detail}
        loading={detailLoading}
        error={detailError}
        onRetry={() => loadDetail(detailId)}
        role="khachsan"
        onReply={handleReply}
        onEdit={openEdit}
        onDelete={handleDelete}
      />

      <ToastNotification toast={toast} />
    </div>
  );
};

export default KienNghiKS;
