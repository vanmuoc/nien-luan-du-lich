// src/components/kiennghi/KienNghiThreadDrawer.jsx
import { useEffect, useState } from 'react';
import { assetUrl } from '../../config/assets';
import { toApiError } from '../../config/http';
import ImageThumb from '../common/ImageThumb';
import AttachmentMultiInput from '../thongbao/AttachmentMultiInput';
import { formatBytes } from '../../utils/fileSize';
import {
  formatDateTime,
  nguoiGuiLabel,
  trangThaiClass,
  trangThaiLabel,
} from '../../utils/kienNghi';

const IMAGE_MAX = 5 * 1024 * 1024;
const DOCUMENT_MAX = 10 * 1024 * 1024;

const fileIcon = (mime) => {
  if (mime === 'application/pdf') return 'picture_as_pdf';
  if (mime === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
    return 'table_view';
  }
  return 'description';
};

/**
 * Drawer hội thoại kiến nghị: toàn bộ tin nhắn + ảnh/tệp, ô trả lời và các thao tác.
 * Chỉ nhận props, không gọi API (FE-AR-01..03).
 *
 * @param {boolean} props.isOpen
 * @param {()=>void} props.onClose
 * @param {object|null} props.data
 * @param {boolean} props.loading
 * @param {string} props.error
 * @param {()=>void} [props.onRetry]
 * @param {'khachsan'|'admin'} props.role
 * @param {(payload:{noidung:string,images:File[],documents:File[]})=>Promise<void>} props.onReply
 * @param {()=>void} [props.onEdit]
 * @param {()=>void} [props.onDelete]
 * @param {()=>void} [props.onCloseTicket]
 */
const KienNghiThreadDrawer = ({
  isOpen,
  onClose,
  data,
  loading,
  error,
  onRetry,
  role,
  onReply,
  onEdit,
  onDelete,
  onCloseTicket,
}) => {
  const [reply, setReply] = useState('');
  const [images, setImages] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [wasOpen, setWasOpen] = useState(false);

  // A11Y-04: đóng hội thoại bằng `Esc`.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Mỗi lần mở hội thoại là một phiếu mới ⇒ xoá bản nháp trả lời cũ.
  // Điều chỉnh state khi props đổi thay vì dùng effect (tránh render lặp).
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setReply('');
      setImages([]);
      setDocuments([]);
      setFormError('');
    }
  }

  const thread = data?.thread || [];
  const daDong = data?.ttkn_ma === 'TTKN04';

  const handleSubmit = async (event) => {
    event.preventDefault();
    const noiDung = reply.trim();

    if (!noiDung) {
      setFormError('Nhập nội dung trả lời.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await onReply({ noidung: noiDung, images, documents });
      setReply('');
      setImages([]);
      setDocuments([]);
    } catch (err) {
      setFormError(toApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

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
        className={`relative flex h-[80dvh] max-h-[80dvh] w-full max-w-[min(92vw,760px)] flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-2xl transition-all duration-200 sm:max-w-[min(80%,760px)] ${
          isOpen ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Chi tiết kiến nghị"
      >
        <div className="flex items-start justify-between gap-3 border-b border-outline-variant/60 p-4 sm:p-6">
          <div className="min-w-0">
            <h2 className="break-words text-title-lg font-title-lg font-bold text-on-surface">
              {data?.kn_tieude || 'Chi tiết kiến nghị'}
            </h2>
            <p className="mt-0.5 truncate text-body-sm text-outline">
              {data?.kn_ma ? `Mã ${data.kn_ma}` : 'Kiến nghị của khách sạn'}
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

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {loading ? (
            <div className="space-y-3" aria-live="polite">
              <div className="h-6 w-2/3 animate-pulse rounded bg-surface-container" />
              <div className="h-20 animate-pulse rounded bg-surface-container" />
              <div className="ml-auto h-20 w-2/3 animate-pulse rounded bg-surface-container" />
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
            <>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-body-sm text-on-surface-variant">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-label-sm font-semibold ${trangThaiClass(
                    data.ttkn_ma
                  )}`}
                >
                  {trangThaiLabel(data.ttkn_ma)}
                </span>
                {role === 'admin' && data.ks_ten && (
                  <span className="inline-flex min-w-0 items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">hotel</span>
                    <span className="truncate">{data.ks_ten}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">schedule</span>
                  {formatDateTime(data.kn_thoidiem)}
                </span>
                <span>{thread.length} tin nhắn</span>
              </div>

              {(data.co_the_sua || (role === 'admin' && !daDong)) && (
                <div className="flex flex-wrap gap-2">
                  {role === 'khachsan' && data.co_the_sua && (
                    <>
                      <button
                        type="button"
                        onClick={onEdit}
                        className="min-h-11 rounded-lg border border-outline-variant px-3 text-label-md font-semibold text-on-surface hover:bg-surface-container-low sm:min-h-9"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={onDelete}
                        className="min-h-11 rounded-lg px-3 text-label-md font-semibold text-error hover:bg-error-container/40 sm:min-h-9"
                      >
                        Xóa
                      </button>
                    </>
                  )}
                  {role === 'admin' && !daDong && (
                    <button
                      type="button"
                      onClick={onCloseTicket}
                      className="min-h-11 rounded-lg border border-error/40 px-3 text-label-md font-semibold text-error hover:bg-error-container/30 sm:min-h-9"
                    >
                      Đóng kiến nghị
                    </button>
                  )}
                </div>
              )}

              <ul className="space-y-3">
                {thread.map((message) => {
                  const mine = message.kntd_nguoigui === role;
                  const hinhAnh = message.hinh_anh || [];
                  const tepDinhKem = message.tep_dinh_kem || [];

                  return (
                    <li
                      key={message.kntd_ma}
                      className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`w-full max-w-[92%] min-w-0 rounded-xl border p-3 sm:max-w-[85%] ${
                          mine
                            ? 'border-primary/30 bg-primary-container/10'
                            : 'border-outline-variant/60 bg-surface-container-lowest'
                        }`}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                          <span className="min-w-0 truncate text-label-md font-semibold text-on-surface">
                            {nguoiGuiLabel(message, role)}
                          </span>
                          <span className="shrink-0 text-label-sm text-outline">
                            {formatDateTime(message.kntd_thoidiem)}
                          </span>
                        </div>

                        <p className="mt-1 whitespace-pre-line break-words text-body-sm text-on-surface">
                          {message.kntd_noidung}
                        </p>

                        {hinhAnh.length > 0 && (
                          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {hinhAnh.map((anh, index) => (
                              <a
                                key={anh.knh_ma}
                                href={assetUrl(anh.knh_link)}
                                target="_blank"
                                rel="noreferrer"
                                className="block overflow-hidden rounded-lg border border-outline-variant/60"
                                title={anh.knh_mota || `Hình ${index + 1}`}
                              >
                                <ImageThumb
                                  src={anh.knh_link}
                                  name={anh.knh_mota || data.kn_tieude}
                                  className="h-24 w-full object-cover"
                                  textClassName="text-base"
                                />
                              </a>
                            ))}
                          </div>
                        )}

                        {tepDinhKem.length > 0 && (
                          <ul className="mt-2 space-y-1.5">
                            {tepDinhKem.map((tep) => (
                              <li key={tep.knt_ma}>
                                <a
                                  href={assetUrl(tep.knt_link)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex min-w-0 items-center gap-2 rounded-lg border border-outline-variant/60 px-2.5 py-1.5 hover:bg-surface-container-low"
                                  title={`Mở ${tep.knt_ten}`}
                                >
                                  <span className="material-symbols-outlined shrink-0 text-[18px] text-primary">
                                    {fileIcon(tep.knt_mime)}
                                  </span>
                                  <span className="min-w-0 flex-1 truncate text-body-sm text-on-surface">
                                    {tep.knt_ten}
                                  </span>
                                  <span className="shrink-0 text-label-sm text-outline">
                                    {formatBytes(tep.knt_kichthuoc)}
                                  </span>
                                </a>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>

              {daDong && (
                <div className="rounded-lg bg-surface-container p-4 text-body-sm text-on-surface-variant">
                  Kiến nghị đã đóng. Muốn trao đổi thêm, vui lòng tạo kiến nghị mới.
                </div>
              )}
            </>
          ) : null}
        </div>

        {data && !loading && !error && !daDong && (
          <form
            onSubmit={handleSubmit}
            className="max-h-[52dvh] space-y-3 overflow-y-auto border-t border-outline-variant/60 p-4 sm:p-6"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="kn_tra_loi"
                className="text-label-md font-label-md text-on-surface"
              >
                Trả lời
              </label>
              <textarea
                id="kn_tra_loi"
                rows={3}
                value={reply}
                onChange={(event) => setReply(event.target.value)}
                maxLength={5000}
                placeholder="Nhập nội dung trả lời..."
                className="w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md focus:outline-none focus:ring-2 focus:ring-primary-container"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <AttachmentMultiInput
                label="Hình ảnh"
                hint="Tối đa 5 ảnh JPG/PNG/WEBP, mỗi ảnh ≤ 5MB."
                accept="image/jpeg,image/png,image/webp"
                files={images}
                onChange={setImages}
                max={5}
                maxSize={IMAGE_MAX}
              />
              <AttachmentMultiInput
                label="Tệp đính kèm"
                hint="Tối đa 5 tệp PDF/DOCX/XLSX, mỗi tệp ≤ 10MB."
                accept=".pdf,.docx,.xlsx"
                files={documents}
                onChange={setDocuments}
                max={5}
                maxSize={DOCUMENT_MAX}
                allowedExt={/^\.(pdf|docx|xlsx)$/i}
              />
            </div>

            {formError && (
              <p className="text-label-sm font-label-sm text-error" role="alert">
                {formError}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary-container px-4 text-label-md font-label-md font-semibold text-on-primary hover:bg-primary disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                <span className="material-symbols-outlined text-[20px]">send</span>
                {submitting ? 'Đang gửi...' : 'Gửi trả lời'}
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
};

export default KienNghiThreadDrawer;
