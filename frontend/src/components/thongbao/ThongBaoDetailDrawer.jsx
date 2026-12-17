// src/components/thongbao/ThongBaoDetailDrawer.jsx
import { useEffect } from 'react';
import { assetUrl } from '../../config/assets';
import ImageThumb from '../common/ImageThumb';
import { formatBytes } from '../../utils/fileSize';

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

const fileIcon = (mime) => {
  if (mime === 'application/pdf') return 'picture_as_pdf';
  if (mime === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
    return 'table_view';
  }
  return 'description';
};

/**
 * Xem chi tiết một thông báo: nội dung, nhiều hình, nhiều tệp, người nhận.
 *
 * @param {boolean} props.isOpen
 * @param {()=>void} props.onClose
 * @param {object|null} props.data
 * @param {boolean} props.loading
 * @param {string} props.error
 * @param {()=>void} [props.onRetry]
 * @param {boolean} [props.showRecipients] admin xem danh sách khách sạn đã nhận
 */
const ThongBaoDetailDrawer = ({
  isOpen,
  onClose,
  data,
  loading,
  error,
  onRetry,
  showRecipients = false,
}) => {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const hinhAnh = data?.hinh_anh || [];
  const tepDinhKem = data?.tep_dinh_kem || [];
  const khachSan = data?.khach_san || [];

  return (
    <div
      className={`fixed inset-y-0 right-0 z-40 flex items-center justify-center overflow-hidden ${
        isOpen ? '' : 'pointer-events-none'
      }`}
      style={{ left: 'var(--sidebar-offset, 0px)' }}
      inert={!isOpen}
    >
      <div
        className={`absolute inset-0 bg-[#0F172A]/40 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
      />

      <aside
        className={`relative flex max-h-[80dvh] w-full max-w-[min(92vw,720px)] flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-2xl transition-all duration-200 sm:max-w-[min(80%,720px)] ${
          isOpen ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Chi tiết thông báo"
      >
        <div className="flex items-center justify-between gap-3 border-b border-outline-variant/60 p-4 sm:p-6">
          <div className="min-w-0">
            <h2 className="truncate text-headline-md font-headline-md font-bold text-on-surface">
              Chi tiết thông báo
            </h2>
            <p className="mt-0.5 truncate text-body-sm text-outline">
              {data?.tba_ma ? `Mã ${data.tba_ma}` : 'Thông báo từ quản trị sàn'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-outline hover:bg-surface-container-low hover:text-on-surface"
            aria-label="Đóng"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="min-h-0 flex-auto overflow-y-auto p-4 sm:p-6">
          {loading ? (
            <div className="space-y-3" aria-live="polite">
              <div className="h-6 w-2/3 animate-pulse rounded bg-surface-container" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-surface-container" />
              <div className="h-24 animate-pulse rounded bg-surface-container" />
            </div>
          ) : error ? (
            <div className="space-y-3 rounded-lg bg-error-container p-4 text-on-error-container">
              <p>{error}</p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="min-h-11 rounded-lg border border-on-error-container/40 px-3 font-semibold sm:min-h-9"
                >
                  Thử lại
                </button>
              )}
            </div>
          ) : data ? (
            <div className="space-y-5">
              <div>
                <h3 className="break-words text-title-lg font-title-lg font-bold text-on-surface">
                  {data.tba_tieude}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm text-on-surface-variant">
                  <span className="inline-flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">schedule</span>
                    {formatDateTime(data.tba_thoidiem)}
                  </span>
                  {showRecipients ? (
                    <span className="inline-flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">hotel</span>
                      {data.so_khach_san ?? khachSan.length} khách sạn
                    </span>
                  ) : (
                    data.ten_san && <span>Gửi từ {data.ten_san}</span>
                  )}
                  {!showRecipients && data.tbaks_daxem && (
                    <span className="inline-flex items-center gap-1 text-tertiary">
                      <span className="material-symbols-outlined text-[16px]">done_all</span>
                      Đã đọc
                    </span>
                  )}
                </div>
              </div>

              <p className="whitespace-pre-line break-words text-body-md text-on-surface">
                {data.tba_noidung}
              </p>

              {hinhAnh.length > 0 && (
                <section className="space-y-2">
                  <h4 className="text-label-md font-label-md text-on-surface">
                    Hình ảnh ({hinhAnh.length})
                  </h4>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {hinhAnh.map((anh, index) => (
                      <a
                        key={anh.tbah_ma}
                        href={assetUrl(anh.tbah_link)}
                        target="_blank"
                        rel="noreferrer"
                        className="group relative block overflow-hidden rounded-lg border border-outline-variant/60"
                        title={anh.tbah_mota || `Hình ${index + 1}`}
                      >
                        <ImageThumb
                          src={anh.tbah_link}
                          name={anh.tbah_mota || data.tba_tieude}
                          className="h-28 w-full object-cover transition-transform group-hover:scale-105"
                          textClassName="text-lg"
                        />
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {tepDinhKem.length > 0 && (
                <section className="space-y-2">
                  <h4 className="text-label-md font-label-md text-on-surface">
                    Tệp đính kèm ({tepDinhKem.length})
                  </h4>
                  <ul className="space-y-1.5">
                    {tepDinhKem.map((tep) => (
                      <li key={tep.tbat_ma}>
                        <a
                          href={assetUrl(tep.tbat_link)}
                          target="_blank"
                          rel="noreferrer"
                          className="flex min-w-0 items-center gap-2 rounded-lg border border-outline-variant/60 px-2.5 py-2 hover:bg-surface-container-low"
                          title={`Mở ${tep.tbat_ten}`}
                        >
                          <span className="material-symbols-outlined shrink-0 text-[20px] text-primary">
                            {fileIcon(tep.tbat_mime)}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-body-sm text-on-surface">
                            {tep.tbat_ten}
                          </span>
                          <span className="shrink-0 text-label-sm text-outline">
                            {formatBytes(tep.tbat_kichthuoc)}
                          </span>
                          <span className="material-symbols-outlined shrink-0 text-[18px] text-outline">
                            download
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {hinhAnh.length === 0 && tepDinhKem.length === 0 && (
                <p className="text-body-sm text-outline">Thông báo không có tệp đính kèm.</p>
              )}

              {showRecipients && (
                <section className="space-y-2">
                  <h4 className="text-label-md font-label-md text-on-surface">
                    Khách sạn đã nhận ({khachSan.length})
                  </h4>
                  {khachSan.length === 0 ? (
                    <p className="text-body-sm text-outline">Chưa có khách sạn nào.</p>
                  ) : (
                    <ul className="divide-y divide-outline-variant/40 rounded-lg border border-outline-variant/60">
                      {khachSan.map((hotel) => (
                        <li
                          key={hotel.tbaks_ma}
                          className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-3 py-2"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-body-sm text-on-surface">
                              {hotel.ks_ten}
                            </span>
                            <span className="block truncate text-label-sm text-outline">
                              {hotel.ks_ma}
                              {hotel.ks_email ? ` · ${hotel.ks_email}` : ''}
                            </span>
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-label-sm font-semibold ${
                              hotel.tbaks_daxem
                                ? 'bg-tertiary-fixed/60 text-tertiary-container'
                                : 'bg-surface-container text-on-surface-variant'
                            }`}
                          >
                            {hotel.tbaks_daxem ? 'Đã đọc' : 'Chưa đọc'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}
            </div>
          ) : null}
        </div>

        <div className="flex justify-end border-t border-outline-variant/60 p-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-lg border border-outline-variant px-4 py-2 text-label-md font-label-md text-on-surface hover:bg-surface-container-low"
          >
            Đóng
          </button>
        </div>
      </aside>
    </div>
  );
};

export default ThongBaoDetailDrawer;
