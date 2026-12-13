// src/pages/admin/ThongBaoAdmin.jsx
import { useRef, useState } from 'react';
import { thongBaoAdminService } from '../../services/san/thongBaoAdminService';
import { usePagedList } from '../../hooks/usePagedList';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useConfirm } from '../../contexts/ConfirmContext';
import Pagination from '../../components/common/Pagination';
import CrudDrawer from '../../components/common/Crud/CrudDrawer';
import ToastNotification from '../../components/common/Crud/ToastNotification';
import ImageThumb from '../../components/common/ImageThumb';
import AttachmentMultiInput from '../../components/thongbao/AttachmentMultiInput';
import KhachSanChonNhieu from '../../components/thongbao/KhachSanChonNhieu';
import ThongBaoDetailDrawer from '../../components/thongbao/ThongBaoDetailDrawer';
import { toApiError } from '../../config/http';

const EMPTY_TOAST = { show: false, message: '', type: 'success' };
const EMPTY_FORM = { tba_tieude: '', tba_noidung: '' };
const IMAGE_MAX = 5 * 1024 * 1024;
const DOCUMENT_MAX = 10 * 1024 * 1024;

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

const ThongBaoAdmin = () => {
  const confirm = useConfirm();
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search);
  const list = usePagedList(thongBaoAdminService.getPage, {
    q,
    removeItem: thongBaoAdminService.remove,
  });

  const [toast, setToast] = useState(EMPTY_TOAST);
  const [composeOpen, setComposeOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [hotels, setHotels] = useState([]);
  const [images, setImages] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

  const handleSearch = (value) => {
    setSearch(value);
    if (list.page !== 1) list.setPage(1);
  };

  const openCompose = () => {
    setForm(EMPTY_FORM);
    setHotels([]);
    setImages([]);
    setDocuments([]);
    setFormError('');
    setComposeOpen(true);
  };

  const handleInput = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event?.preventDefault?.();
    if (!form.tba_tieude.trim()) {
      setFormError('Vui lòng nhập tiêu đề thông báo.');
      return;
    }
    if (!form.tba_noidung.trim()) {
      setFormError('Vui lòng nhập nội dung thông báo.');
      return;
    }
    if (hotels.length === 0) {
      setFormError('Vui lòng chọn ít nhất một khách sạn nhận thông báo.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const body = new FormData();
      body.append('tba_tieude', form.tba_tieude.trim());
      body.append('tba_noidung', form.tba_noidung.trim());
      body.append('ksMas', JSON.stringify(hotels.map((hotel) => hotel.ks_ma)));
      images.forEach((file) => body.append('hinhAnh', file));
      documents.forEach((file) => body.append('tepDinhKem', file));

      await thongBaoAdminService.create(body);
      setComposeOpen(false);
      showToast('Đã gửi thông báo tới khách sạn.');
      if (list.page !== 1) list.setPage(1);
      else list.reload();
    } catch (error) {
      const apiError = toApiError(error);
      const details = (apiError.errors || [])
        .map((item) => item.message)
        .filter(Boolean)
        .join('; ');
      setFormError(details ? `${apiError.message}: ${details}` : apiError.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, title) => {
    if (!id) return;
    const accepted = await confirm(`Bạn có chắc chắn muốn xóa thông báo "${title}" (${id})?`, {
      title: 'Xóa thông báo',
      confirmText: 'Xóa',
    });
    if (!accepted) return;

    try {
      await list.remove(id);
      showToast(`Đã xóa thông báo ${id}.`);
    } catch (error) {
      showToast(toApiError(error).message, 'error');
    }
  };

  const loadDetail = async (id) => {
    const ticket = ++detailSeq.current;
    setDetailLoading(true);
    setDetailError('');
    try {
      const data = await thongBaoAdminService.getById(id);
      if (ticket === detailSeq.current) setDetail(data);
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

  return (
    <div className="flex h-full flex-col space-y-5 overflow-y-auto bg-background p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-headline-md font-headline-md font-bold text-on-surface">
            Thông báo khách sạn
          </h1>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            Soạn thông báo kèm nhiều hình và nhiều tệp, gửi tới một hoặc nhiều khách sạn.
          </p>
        </div>
        <button
          type="button"
          onClick={openCompose}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary-container px-4 text-label-md font-label-md font-semibold text-on-primary hover:bg-primary sm:w-auto"
        >
          <span className="material-symbols-outlined text-[20px]">campaign</span>
          Soạn thông báo
        </button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="search"
          value={search}
          onChange={(event) => handleSearch(event.target.value)}
          placeholder="Tìm theo tiêu đề, nội dung hoặc mã thông báo..."
          className="min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container sm:flex-1"
        />
        <span className="text-body-sm text-on-surface-variant">Tổng: {list.total} thông báo</span>
      </div>

      {list.loading && list.items.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 3xl:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-44 animate-pulse rounded-xl bg-surface-container" />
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
          <span className="material-symbols-outlined text-4xl">notifications_off</span>
          <p className="mt-2 text-body-md">
            {q ? 'Không có thông báo phù hợp với từ khoá.' : 'Chưa gửi thông báo nào.'}
          </p>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2 3xl:grid-cols-3">
          {list.items.map((item) => (
            <article
              key={item.tba_ma}
              className="flex min-w-0 flex-col rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-4 shadow-sm"
            >
              <div className="flex min-w-0 gap-3">
                <ImageThumb
                  src={item.anh_dai_dien}
                  name={item.tba_tieude}
                  className="h-14 w-14 shrink-0 object-cover"
                  textClassName="text-base"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="line-clamp-2 break-words text-title-md font-title-md font-semibold text-on-surface">
                    {item.tba_tieude}
                  </h2>
                  <p className="mt-0.5 text-label-sm text-outline">
                    {formatDateTime(item.tba_thoidiem)} · {item.tba_ma}
                  </p>
                </div>
              </div>

              <p className="mt-2 line-clamp-3 break-words text-body-sm text-on-surface-variant">
                {item.tba_noidung}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5 text-label-sm">
                <span className="rounded-full bg-surface-container px-2 py-0.5 text-on-surface-variant">
                  {item.so_khach_san} khách sạn
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 ${
                    Number(item.so_da_xem) === Number(item.so_khach_san) && item.so_khach_san > 0
                      ? 'bg-tertiary-fixed/60 text-tertiary-container'
                      : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  Đã xem {item.so_da_xem}/{item.so_khach_san}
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
              </div>

              <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-outline-variant/40 pt-3">
                <button
                  type="button"
                  onClick={() => openDetail(item)}
                  className="min-h-11 rounded-lg border border-outline-variant px-3 text-label-md font-semibold text-on-surface hover:bg-surface-container-low sm:min-h-9"
                >
                  Xem chi tiết
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.tba_ma, item.tba_tieude)}
                  className="min-h-11 rounded-lg px-3 text-label-md font-semibold text-error hover:bg-error-container/40 sm:min-h-9"
                >
                  Xóa
                </button>
              </div>
            </article>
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

      <CrudDrawer
        isOpen={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Soạn thông báo"
        description="Gửi tới khách sạn đã chọn; mỗi khách sạn theo dõi trạng thái đọc riêng."
        onSubmit={handleSubmit}
        error={formError}
        submitting={submitting}
        submitLabel="Gửi thông báo"
        wide
      >
        <div className="w-full min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <label htmlFor="tba_tieude" className="text-label-md font-label-md text-on-surface">
              Tiêu đề <span className="text-error">*</span>
            </label>
            <span className="text-label-sm text-outline">{form.tba_tieude.length}/200</span>
          </div>
          <input
            id="tba_tieude"
            name="tba_tieude"
            type="text"
            value={form.tba_tieude}
            onChange={handleInput}
            maxLength={200}
            placeholder="Ví dụ: Cập nhật quy định duyệt phòng tháng 12"
            className="min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md focus:outline-none focus:ring-2 focus:ring-primary-container"
          />
        </div>

        <div className="w-full min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <label htmlFor="tba_noidung" className="text-label-md font-label-md text-on-surface">
              Nội dung <span className="text-error">*</span>
            </label>
            <span className="text-label-sm text-outline">{form.tba_noidung.length}/5000</span>
          </div>
          <textarea
            id="tba_noidung"
            name="tba_noidung"
            rows={6}
            value={form.tba_noidung}
            onChange={handleInput}
            maxLength={5000}
            placeholder="Nhập nội dung thông báo..."
            className="w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md focus:outline-none focus:ring-2 focus:ring-primary-container"
          />
        </div>

        <KhachSanChonNhieu selected={hotels} onChange={setHotels} />

        <AttachmentMultiInput
          label="Hình ảnh"
          hint="JPG, PNG hoặc WEBP; tối đa 5 ảnh, mỗi ảnh không quá 5MB."
          accept="image/jpeg,image/png,image/webp"
          files={images}
          onChange={setImages}
          max={5}
          maxSize={IMAGE_MAX}
        />

        <AttachmentMultiInput
          label="Tệp đính kèm"
          hint="PDF, DOCX hoặc XLSX; tối đa 5 tệp, mỗi tệp không quá 10MB."
          accept=".pdf,.docx,.xlsx"
          files={documents}
          onChange={setDocuments}
          max={5}
          maxSize={DOCUMENT_MAX}
          allowedExt={/^\.(pdf|docx|xlsx)$/i}
        />
      </CrudDrawer>

      <ThongBaoDetailDrawer
        isOpen={detailOpen}
        onClose={() => setDetailOpen(false)}
        data={detail}
        loading={detailLoading}
        error={detailError}
        onRetry={() => loadDetail(detailId)}
        showRecipients
      />

      <ToastNotification toast={toast} />
    </div>
  );
};

export default ThongBaoAdmin;
