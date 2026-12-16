// src/pages/hotel/TaiKhoanNhanTien.jsx
import { useEffect, useMemo, useState } from 'react';
import { taiKhoanNhanTienService } from '../../services/khachsan/taiKhoanNhanTienService';
import { usePagedList } from '../../hooks/usePagedList';
import { useNganHangOptions } from '../../hooks/useNganHangOptions';
import { useConfirm } from '../../contexts/ConfirmContext';
import Pagination from '../../components/common/Pagination';
import ToastNotification from '../../components/common/Crud/ToastNotification';
import { formatThoiDiem } from '../../utils/donDatPhong';
import { toApiError } from '../../config/http';

const EMPTY_TOAST = { show: false, message: '', type: 'success' };

const O_NHAP =
  'min-h-11 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary';

/**
 * Khách sạn cấu hình tài khoản ngân hàng nhận tiền + webhook SePay
 * (UC-KS-TAIKHOAN-02).
 *
 * - Tiền khách chuyển **vào tài khoản của khách sạn**, không qua sàn.
 * - Danh sách phân trang **phía server** (`usePagedList`), đủ loading/rỗng/lỗi.
 * - Secret hiện ở dạng ẩn, có nút hiện/sao chép; tạo lại thì secret cũ mất hiệu lực.
 * - Trang chỉ gọi service/hook, không gọi axios (FE-AR-01..03).
 */
const TaiKhoanNhanTien = () => {
  const confirm = useConfirm();
  const list = usePagedList(taiKhoanNhanTienService.getPage, {
    removeItem: taiKhoanNhanTienService.remove,
  });
  const nganHang = useNganHangOptions();

  const [toast, setToast] = useState(EMPTY_TOAST);
  const [drawer, setDrawer] = useState({ open: false, editing: false, nhgMa: '', form: null });
  const [dangLuu, setDangLuu] = useState(false);
  const [loiForm, setLoiForm] = useState('');
  const [dangChay, setDangChay] = useState('');
  const [hienSecret, setHienSecret] = useState({});

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    window.setTimeout(() => setToast(EMPTY_TOAST), 3000);
  };

  // Đóng hộp thoại bằng Esc
  useEffect(() => {
    if (!drawer.open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setDrawer((prev) => ({ ...prev, open: false }));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer.open]);

  const nganHangDaDung = useMemo(
    () => new Set(list.items.map((item) => item.nhg_ma)),
    [list.items]
  );

  const nganHangChonDuoc = useMemo(() => {
    if (drawer.editing) return nganHang.items.filter((item) => item.nhg_ma === drawer.nhgMa);
    return nganHang.items.filter((item) => !nganHangDaDung.has(item.nhg_ma));
  }, [nganHang.items, nganHangDaDung, drawer.editing, drawer.nhgMa]);

  const moThem = () => {
    const conTrong = nganHang.items.find((item) => !nganHangDaDung.has(item.nhg_ma));
    setLoiForm('');
    setDrawer({
      open: true,
      editing: false,
      nhgMa: conTrong?.nhg_ma || '',
      form: { nhg_ma: conTrong?.nhg_ma || '', sotaikhoan: '', chutaikhoan: '', macdinh: false },
    });
  };

  const moSua = (item) => {
    setLoiForm('');
    setDrawer({
      open: true,
      editing: true,
      nhgMa: item.nhg_ma,
      form: {
        nhg_ma: item.nhg_ma,
        sotaikhoan: item.sotaikhoan || '',
        chutaikhoan: item.chutaikhoan || '',
        macdinh: Boolean(item.macdinh),
      },
    });
  };

  const doiForm = (event) => {
    const { name, value, type, checked } = event.target;
    setDrawer((prev) => ({
      ...prev,
      form: { ...prev.form, [name]: type === 'checkbox' ? checked : value },
    }));
  };

  const luu = async (event) => {
    event.preventDefault();
    const { editing, nhgMa, form } = drawer;
    setDangLuu(true);
    setLoiForm('');

    const payload = {
      sotaikhoan: form.sotaikhoan.trim(),
      chutaikhoan: form.chutaikhoan.trim(),
      macdinh: Boolean(form.macdinh),
    };

    try {
      if (editing) {
        await taiKhoanNhanTienService.update(nhgMa, payload);
        showToast('Đã lưu tài khoản nhận tiền');
      } else {
        await taiKhoanNhanTienService.create({ ...payload, nhg_ma: form.nhg_ma });
        showToast('Đã thêm tài khoản nhận tiền');
      }
      setDrawer((prev) => ({ ...prev, open: false }));
      list.reload();
    } catch (error) {
      const apiError = toApiError(error);
      const chiTiet = (apiError.errors || [])
        .map((item) => item.message)
        .filter(Boolean)
        .join('; ');
      setLoiForm(chiTiet ? `${apiError.message}: ${chiTiet}` : apiError.message);
    } finally {
      setDangLuu(false);
    }
  };

  const chayViec = async (khoa, viec, thongBao) => {
    setDangChay(khoa);
    try {
      await viec();
      showToast(thongBao);
      list.reload();
    } catch (error) {
      showToast(toApiError(error).message, 'error');
    } finally {
      setDangChay('');
    }
  };

  const datMacDinh = (item) =>
    chayViec(
      `mac-dinh-${item.nhg_ma}`,
      () => taiKhoanNhanTienService.datMacDinh(item.nhg_ma),
      `Đã đặt ${item.nhg_ten} làm tài khoản nhận tiền mặc định`
    );

  const taoLaiSecret = async (item) => {
    const dongY = await confirm(
      `Tạo lại webhook secret cho ${item.nhg_ten}? Secret cũ mất hiệu lực ngay — phải dán secret mới vào my.sepay.vn.`,
      { title: 'Tạo lại webhook secret', confirmText: 'Tạo lại', danger: true }
    );
    if (!dongY) return;
    await chayViec(
      `secret-${item.nhg_ma}`,
      () => taiKhoanNhanTienService.taoLaiSecret(item.nhg_ma),
      'Đã tạo secret mới — hãy dán vào my.sepay.vn'
    );
  };

  const xoa = async (item) => {
    const dongY = await confirm(`Xoá tài khoản nhận tiền ${item.nhg_ten} — ${item.sotaikhoan}?`, {
      title: 'Xoá tài khoản nhận tiền',
      confirmText: 'Xoá',
      danger: true,
    });
    if (!dongY) return;

    try {
      await list.remove(item.nhg_ma);
      showToast(`Đã xoá tài khoản ${item.nhg_ten}`);
    } catch (error) {
      showToast(toApiError(error).message, 'error');
    }
  };

  const saoChep = async (nhan, giaTri) => {
    try {
      await navigator.clipboard.writeText(giaTri);
      showToast(`Đã sao chép ${nhan}`);
    } catch {
      showToast('Trình duyệt không cho phép sao chép — hãy chọn và chép tay', 'error');
    }
  };

  const khongCoNganHang = !nganHang.loading && nganHang.items.length === 0;

  return (
    <div className="flex h-full flex-col space-y-5 overflow-y-auto bg-background p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-on-surface sm:text-3xl">Tài khoản nhận tiền</h1>
          <p className="mt-1 max-w-reading text-sm text-on-surface-variant">
            Khách chuyển khoản trực tiếp vào tài khoản ngân hàng của khách sạn. Giao dịch được
            SePay báo về webhook và đơn tự chuyển sang “Đã thanh toán”.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="text-sm text-on-surface-variant">Tổng: {list.total}</span>
          <button
            type="button"
            onClick={moThem}
            disabled={nganHang.loading || khongCoNganHang}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-10"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Thêm tài khoản
          </button>
        </div>
      </div>

      {/* Hướng dẫn nối SePay — nội dung nghiệp vụ, không phải dữ liệu giả */}
      <section className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-on-surface">
          <span className="material-symbols-outlined text-[18px] text-primary">info</span>
          Cách nối SePay (làm một lần cho mỗi tài khoản)
        </h2>
        <ol className="mt-2 list-inside list-decimal space-y-1 text-sm text-on-surface-variant">
          <li>Thêm tài khoản ngân hàng nhận tiền bên dưới và bật “mặc định”.</li>
          <li>Mở my.sepay.vn → Webhooks → dán đúng <strong>URL webhook</strong> của tài khoản đó.</li>
          <li>
            Chọn xác thực <strong>HMAC-SHA256</strong> và dán <strong>secret</strong> tương ứng.
          </li>
        </ol>
      </section>

      {list.loading && list.items.length === 0 ? (
        <div className="space-y-3" aria-hidden="true">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-40 animate-pulse rounded-xl bg-surface-container" />
          ))}
        </div>
      ) : list.error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-error-container p-4 text-on-error-container"
        >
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
          <span className="material-symbols-outlined text-4xl">account_balance</span>
          <p className="mt-2 text-sm">
            {khongCoNganHang
              ? 'Sàn chưa cấu hình ngân hàng nào để chọn.'
              : 'Chưa có tài khoản nhận tiền. Khách chỉ thanh toán được sau khi thêm tài khoản mặc định.'}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
          {list.items.map((item) => {
            const dangHien = Boolean(hienSecret[item.nhg_ma]);
            return (
              <li
                key={item.nhg_ma}
                className="flex min-w-0 flex-col gap-3 rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-on-surface">
                      {item.nhg_ten}
                      {item.macdinh && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                          Mặc định
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 break-all font-mono text-sm text-on-surface">
                      {item.sotaikhoan}
                    </p>
                    <p className="break-words text-xs text-on-surface-variant">
                      {item.chutaikhoan || 'Chưa ghi chủ tài khoản'}
                      {item.nhg_bin ? ` · BIN ${item.nhg_bin}` : ''}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => moSua(item)}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-outline-variant px-2.5 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-container-low"
                    >
                      <span className="material-symbols-outlined text-[16px]">edit</span>
                      Sửa
                    </button>
                    {!item.macdinh && (
                      <button
                        type="button"
                        onClick={() => datMacDinh(item)}
                        disabled={dangChay === `mac-dinh-${item.nhg_ma}`}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-outline-variant px-2.5 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-container-low disabled:opacity-50"
                      >
                        <span className="material-symbols-outlined text-[16px]">star</span>
                        Mặc định
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => xoa(item)}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-error/40 px-2.5 text-xs font-semibold text-error transition-colors hover:bg-error-container"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                      Xoá
                    </button>
                  </div>
                </div>

                <div className="space-y-2 rounded-lg border border-outline-variant/60 bg-surface-container-low/50 p-3">
                  <div className="min-w-0">
                    <p className="text-xs uppercase tracking-wide text-outline">URL webhook</p>
                    <div className="mt-1 flex min-w-0 items-center gap-2">
                      <code className="min-w-0 flex-1 break-all font-mono text-xs text-on-surface">
                        {item.webhook_url}
                      </code>
                      <button
                        type="button"
                        onClick={() => saoChep('URL webhook', item.webhook_url)}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition-colors hover:bg-surface-container-lowest"
                        aria-label="Sao chép URL webhook"
                      >
                        <span className="material-symbols-outlined text-[16px]">content_copy</span>
                      </button>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs uppercase tracking-wide text-outline">Webhook secret</p>
                    <div className="mt-1 flex min-w-0 items-center gap-2">
                      <code className="min-w-0 flex-1 break-all font-mono text-xs text-on-surface">
                        {item.webhook_secret
                          ? dangHien
                            ? item.webhook_secret
                            : '•'.repeat(Math.min(32, item.webhook_secret.length))
                          : '—'}
                      </code>
                      <button
                        type="button"
                        onClick={() => setHienSecret((prev) => ({ ...prev, [item.nhg_ma]: !dangHien }))}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition-colors hover:bg-surface-container-lowest"
                        aria-label={dangHien ? 'Ẩn secret' : 'Hiện secret'}
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {dangHien ? 'visibility_off' : 'visibility'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => saoChep('secret', item.webhook_secret)}
                        disabled={!item.webhook_secret}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition-colors hover:bg-surface-container-lowest disabled:opacity-40"
                        aria-label="Sao chép secret"
                      >
                        <span className="material-symbols-outlined text-[16px]">content_copy</span>
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-on-surface-variant">
                      {item.webhook_secret_saved_at
                        ? `Tạo lúc ${formatThoiDiem(item.webhook_secret_saved_at) || '—'}`
                        : 'Chưa có secret'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => taoLaiSecret(item)}
                    disabled={dangChay === `secret-${item.nhg_ma}`}
                    className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-outline-variant px-2.5 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-container-low disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[16px]">autorenew</span>
                    Tạo lại secret
                  </button>
                </div>
              </li>
            );
          })}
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

      {/* ===== Hộp thoại thêm/sửa ===== */}
      {drawer.open && drawer.form && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="tai-khoan-form-tieu-de"
            className="max-h-[90dvh] w-full max-w-[90vw] overflow-y-auto rounded-t-2xl bg-surface-container-lowest p-4 shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id="tai-khoan-form-tieu-de" className="text-lg font-bold text-on-surface">
                {drawer.editing ? 'Sửa tài khoản nhận tiền' : 'Thêm tài khoản nhận tiền'}
              </h2>
              <button
                type="button"
                onClick={() => setDrawer((prev) => ({ ...prev, open: false }))}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-low"
                aria-label="Đóng"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={luu} className="mt-4 space-y-3">
              <div>
                <label htmlFor="nhg_ma" className="mb-1 block text-sm font-medium text-on-surface">
                  Ngân hàng
                </label>
                <select
                  id="nhg_ma"
                  name="nhg_ma"
                  value={drawer.form.nhg_ma}
                  onChange={doiForm}
                  disabled={drawer.editing || nganHang.loading}
                  required
                  className={`${O_NHAP} disabled:opacity-60`}
                >
                  <option value="">
                    {nganHang.loading ? 'Đang tải ngân hàng…' : '— Chọn ngân hàng —'}
                  </option>
                  {nganHangChonDuoc.map((item) => (
                    <option key={item.nhg_ma} value={item.nhg_ma}>
                      {item.nhg_ten}
                      {item.nhg_bin ? ` · ${item.nhg_bin}` : ''}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-on-surface-variant">
                  {drawer.editing
                    ? 'Không đổi được ngân hàng — muốn đổi thì xoá và thêm lại.'
                    : 'Mỗi ngân hàng chỉ một tài khoản.'}
                </p>
              </div>

              <div>
                <label
                  htmlFor="sotaikhoan"
                  className="mb-1 block text-sm font-medium text-on-surface"
                >
                  Số tài khoản
                </label>
                <input
                  id="sotaikhoan"
                  name="sotaikhoan"
                  value={drawer.form.sotaikhoan}
                  onChange={doiForm}
                  required
                  maxLength={19}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="Ví dụ: 0123456789"
                  className={`${O_NHAP} font-mono`}
                />
                <p className="mt-1 text-xs text-on-surface-variant">
                  6–19 ký tự chữ/số, không dấu cách hay gạch nối.
                </p>
              </div>

              <div>
                <label
                  htmlFor="chutaikhoan"
                  className="mb-1 block text-sm font-medium text-on-surface"
                >
                  Chủ tài khoản
                </label>
                <input
                  id="chutaikhoan"
                  name="chutaikhoan"
                  value={drawer.form.chutaikhoan}
                  onChange={doiForm}
                  maxLength={80}
                  autoComplete="off"
                  placeholder="Ví dụ: NGUYEN VAN A"
                  className={O_NHAP}
                />
              </div>

              {(!drawer.editing || !list.items.find((i) => i.nhg_ma === drawer.nhgMa)?.macdinh) && (
                <label className="flex items-center gap-2 rounded-lg border border-outline-variant/60 bg-surface-container-low/50 px-3 py-2 text-sm text-on-surface">
                  <input
                    type="checkbox"
                    name="macdinh"
                    checked={Boolean(drawer.form.macdinh)}
                    onChange={doiForm}
                    className="h-4 w-4"
                  />
                  Dùng làm tài khoản nhận tiền mặc định
                </label>
              )}

              {loiForm && (
                <p role="alert" className="rounded-lg bg-error-container px-3 py-2 text-sm text-on-error-container">
                  {loiForm}
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDrawer((prev) => ({ ...prev, open: false }))}
                  className="min-h-11 rounded-lg border border-outline-variant px-4 text-sm font-medium text-on-surface transition-colors hover:bg-surface-container-low sm:min-h-10"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={dangLuu}
                  className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10"
                >
                  {dangLuu ? 'Đang lưu…' : 'Lưu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ToastNotification toast={toast} />
    </div>
  );
};

export default TaiKhoanNhanTien;
