// src/components/common/TaiKhoanNhanTienSection.jsx
import { useEffect, useMemo, useState } from 'react';
import { useTaiKhoanNhanTien } from '../../hooks/useTaiKhoanNhanTien';
import { useConfirm } from '../../contexts/ConfirmContext';
import Pagination from './Pagination';
import ToastNotification from './Crud/ToastNotification';
import { copyText } from '../../utils/clipboard';
import { formatThoiDiem } from '../../utils/donDatPhong';
import { toApiError } from '../../config/http';

const EMPTY_TOAST = { show: false, message: '', type: 'success' };

const O_NHAP =
  'min-h-11 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary';

const O_CHI_DOC =
  'min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-low/60 px-3 font-mono text-xs text-on-surface';

/**
 * Khối "Tài khoản nhận tiền + SePay" — dùng chung cho khách sạn (UC-KS-TAIKHOAN-02)
 * và sàn thu phí (UC-ADM-PHISAN-01).
 *
 * - Tiền khách chuyển **vào tài khoản của chủ sở hữu**, không qua bên thứ ba.
 * - Danh sách phân trang **phía server** (`usePagedList`), đủ loading/rỗng/lỗi
 *   (FE-PAG-01..14).
 * - Mỗi tài khoản có 2 bước nối SePay đánh số: (1) URL webhook + Copy,
 *   (2) ô dán **Secret Key do SePay sinh** + nút Lưu secret (BE chỉ mã hoá và lưu,
 *   không trả lại secret — chỉ cờ `webhook_secret_set`).
 * - Component chỉ đọc hook, không gọi axios (FE-AR-01..03).
 *
 * @param {{useTaiKhoan?:Function, tieuDe?:string, moTa?:string, nhanMuc?:string,
 *   nhanMacDinh?:string, thongBaoThem?:string, thongBaoLuu?:string}} props
 */
const TaiKhoanNhanTienSection = ({
  useTaiKhoan = useTaiKhoanNhanTien,
  tieuDe = 'Tài khoản nhận tiền',
  moTa = 'Khách chuyển khoản trực tiếp vào tài khoản ngân hàng của khách sạn. SePay báo về webhook và đơn tự chuyển sang “Đã thanh toán”. QR của khách dùng tài khoản mặc định.',
  nhanMuc = 'mỗi tài khoản',
  nhanTaiKhoan = 'tài khoản nhận tiền',
  nhanMacDinh = 'Dùng làm tài khoản nhận tiền mặc định',
  thongBaoThem = 'Đã thêm tài khoản nhận tiền',
  thongBaoLuu = 'Đã lưu tài khoản nhận tiền',
}) => {
  const confirm = useConfirm();
  const taiKhoan = useTaiKhoan();

  const {
    items,
    total,
    page,
    pageSize,
    totalPages,
    loading,
    error,
    reload,
    setPage,
    setPageSize,
    nganHang,
    nganHangDaDung,
    dangChay,
    them,
    sua,
    datMacDinh,
    luuSecret,
    xoa,
  } = taiKhoan;

  const [toast, setToast] = useState(EMPTY_TOAST);
  const [drawer, setDrawer] = useState({ open: false, editing: false, nhgMa: '', form: null });
  const [dangLuu, setDangLuu] = useState(false);
  const [loiForm, setLoiForm] = useState('');
  const [secretNhap, setSecretNhap] = useState({});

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

    const ketQua = editing
      ? await sua(nhgMa, payload)
      : await them({ ...payload, nhg_ma: form.nhg_ma });

    if (ketQua.ok) {
      setDrawer((prev) => ({ ...prev, open: false }));
      showToast(editing ? thongBaoLuu : thongBaoThem);
    } else {
      const apiError = toApiError(ketQua.error);
      const chiTiet = (apiError.errors || [])
        .map((item) => item.message)
        .filter(Boolean)
        .join('; ');
      setLoiForm(chiTiet ? `${apiError.message}: ${chiTiet}` : apiError.message);
    }

    setDangLuu(false);
  };

  const chayViec = async (ketQua, thongBao) => {
    if (ketQua.ok) showToast(thongBao);
    else showToast(toApiError(ketQua.error).message, 'error');
  };

  const datMacDinhTaiKhoan = async (item) => {
    const ketQua = await datMacDinh(item.nhg_ma);
    await chayViec(
      ketQua,
      `Đã đặt ${item.nhg_ten} làm tài khoản nhận tiền mặc định`
    );
  };

  const luuSecretCua = async (item) => {
    const giaTri = String(secretNhap[item.nhg_ma] || '').trim();
    if (!giaTri) return;
    const ketQua = await luuSecret(item.nhg_ma, giaTri);
    if (ketQua.ok) setSecretNhap((prev) => ({ ...prev, [item.nhg_ma]: '' }));
    await chayViec(ketQua, `Đã lưu webhook secret cho ${item.nhg_ten}`);
  };

  const xoaTaiKhoan = async (item) => {
    const dongY = await confirm(`Xoá ${nhanTaiKhoan} ${item.nhg_ten} — ${item.sotaikhoan}?`, {
      title: `Xoá ${nhanTaiKhoan}`,
      confirmText: 'Xoá',
      danger: true,
    });
    if (!dongY) return;
    const ketQua = await xoa(item.nhg_ma);
    await chayViec(ketQua, `Đã xoá tài khoản ${item.nhg_ten}`);
  };

  const saoChep = async (nhan, giaTri) => {
    const xong = await copyText(giaTri);
    if (xong) showToast(`Đã sao chép ${nhan}`);
    else showToast('Trình duyệt không cho phép sao chép — hãy chọn và chép tay', 'error');
  };

  const khongCoNganHang = !nganHang.loading && nganHang.items.length === 0;

  return (
    <section className="w-full space-y-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-on-surface">
            <span className="material-symbols-outlined text-primary">account_balance</span>
            {tieuDe}
          </h3>
          <p className="mt-1 max-w-reading text-sm text-on-surface-variant">{moTa}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="text-sm text-on-surface-variant">Tổng: {total}</span>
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
      <div className="rounded-lg border border-outline-variant/60 bg-surface-container-low/50 p-3">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-on-surface">
          <span className="material-symbols-outlined text-[18px] text-primary">info</span>
          Cấu hình tự động nhận tiền (SePay) — làm một lần cho {nhanMuc}
        </h4>
        <ol className="mt-2 list-inside list-decimal space-y-1 text-sm text-on-surface-variant">
          <li>Thêm tài khoản ngân hàng nhận tiền bên dưới và bật “mặc định”.</li>
          <li>
            Mở my.sepay.vn → Webhooks → dán <strong>đường link webhook (bước 1)</strong> của tài
            khoản đó vào ô “URL Webhook”.
          </li>
          <li>
            Ở bước “Bảo mật”, chọn <strong>HMAC-SHA256</strong>: SePay sinh một{' '}
            <strong>Secret Key</strong> — chép chuỗi đó dán vào{' '}
            <strong>ô mã bảo mật (bước 2)</strong> rồi bấm <strong>Lưu secret</strong>.
          </li>
        </ol>
      </div>

      {loading && items.length === 0 ? (
        <div className="space-y-3" aria-hidden="true">
          {[0, 1].map((item) => (
            <div key={item} className="h-48 animate-pulse rounded-xl bg-surface-container" />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-error-container p-4 text-on-error-container"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={reload}
            className="min-h-11 rounded-lg border border-on-error-container/40 px-3 font-semibold sm:min-h-9"
          >
            Thử lại
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest p-8 text-center text-outline">
          <span className="material-symbols-outlined text-4xl">account_balance</span>
          <p className="mt-2 text-sm">
            {khongCoNganHang
              ? 'Hệ thống chưa cấu hình ngân hàng nào để chọn.'
              : `Chưa có ${nhanTaiKhoan}. QR chỉ dựng được sau khi thêm tài khoản mặc định.`}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 xl:grid-cols-2 3xl:grid-cols-3">
          {items.map((item) => {
            const urlId = `webhook-url-${item.nhg_ma}`;
            const secretId = `webhook-secret-${item.nhg_ma}`;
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
                        onClick={() => datMacDinhTaiKhoan(item)}
                        disabled={dangChay === `mac-dinh-${item.nhg_ma}`}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-outline-variant px-2.5 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-container-low disabled:opacity-50"
                      >
                        <span className="material-symbols-outlined text-[16px]">star</span>
                        Mặc định
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => xoaTaiKhoan(item)}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-error/40 px-2.5 text-xs font-semibold text-error transition-colors hover:bg-error-container"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                      Xoá
                    </button>
                  </div>
                </div>

                <div className="space-y-3 rounded-lg border border-outline-variant/60 bg-surface-container-low/50 p-3">
                  <div className="min-w-0">
                    <label
                      htmlFor={urlId}
                      className="block text-sm font-semibold text-on-surface"
                    >
                      1. Đường link Webhook
                    </label>
                    <div className="mt-1 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        id={urlId}
                        readOnly
                        value={item.webhook_url || ''}
                        onFocus={(event) => event.target.select()}
                        className={O_CHI_DOC}
                      />
                      <button
                        type="button"
                        onClick={() => saoChep('URL webhook', item.webhook_url)}
                        disabled={!item.webhook_url}
                        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-outline-variant px-3 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-container-lowest disabled:opacity-40 sm:min-h-9"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          content_copy
                        </span>
                        Copy
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-on-surface-variant">
                      Dán vào ô “URL Webhook” khi tạo webhook trên my.sepay.vn.
                    </p>
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor={secretId}
                      className="block text-sm font-semibold text-on-surface"
                    >
                      2. Mã bảo mật (Webhook Secret)
                    </label>
                    <div className="mt-1 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        id={secretId}
                        type="password"
                        name={`sepay-webhook-secret-${item.nhg_ma}`}
                        value={secretNhap[item.nhg_ma] || ''}
                        onChange={(event) =>
                          setSecretNhap((prev) => ({
                            ...prev,
                            [item.nhg_ma]: event.target.value,
                          }))
                        }
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        maxLength={255}
                        data-1p-ignore="true"
                        data-lpignore="true"
                        data-bwignore="true"
                        placeholder={
                          item.webhook_secret_set
                            ? 'Đã lưu secret — để trống nếu không đổi'
                            : 'Dán Secret Key của webhook SePay vào đây…'
                        }
                        className={O_NHAP}
                      />
                      <button
                        type="button"
                        onClick={() => luuSecretCua(item)}
                        disabled={
                          !String(secretNhap[item.nhg_ma] || '').trim() ||
                          dangChay === `secret-${item.nhg_ma}`
                        }
                        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-on-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9"
                      >
                        <span className="material-symbols-outlined text-[16px]">save</span>
                        {dangChay === `secret-${item.nhg_ma}` ? 'Đang lưu…' : 'Lưu secret'}
                      </button>
                    </div>

                    {item.webhook_secret_set ? (
                      <p className="mt-1 flex items-start gap-1 text-xs text-emerald-700">
                        <span className="material-symbols-outlined text-[16px]">
                          verified_user
                        </span>
                        <span>
                          {item.webhook_secret_saved_at
                            ? `Đã lưu secret lúc ${formatThoiDiem(item.webhook_secret_saved_at) || '—'}.`
                            : 'Đã lưu secret trước đây.'}{' '}
                          Chỉ nhập khi muốn đổi secret mới.
                        </span>
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-on-surface-variant">
                        Chưa có secret — webhook sẽ bị từ chối cho tới khi bạn dán secret.
                      </p>
                    )}

                    <p className="mt-1 text-xs text-on-surface-variant">
                      Đây là <strong>Secret Key</strong> trong mục “Bảo mật” của webhook
                      SePay, <strong>không phải mật khẩu đăng nhập</strong> — nếu trình duyệt
                      gợi ý mật khẩu thì bỏ qua. Hệ thống không hiển thị lại mã đầy đủ.
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        totalPages={totalPages}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />

      {/* ===== Hộp thoại thêm/sửa ===== */}
      {drawer.open && drawer.form && (
        <div
          className="fixed inset-y-0 right-0 z-50 flex items-center justify-center bg-black/40 p-0 sm:p-4"
          style={{ left: "var(--sidebar-offset, 0px)" }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="tai-khoan-form-tieu-de"
            className="max-h-[80dvh] w-full max-w-[92vw] overflow-y-auto rounded-2xl bg-surface-container-lowest p-4 shadow-xl sm:max-w-[min(80%,32rem)] sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <h4 id="tai-khoan-form-tieu-de" className="text-lg font-bold text-on-surface">
                {drawer.editing ? `Sửa ${nhanTaiKhoan}` : `Thêm ${nhanTaiKhoan}`}
              </h4>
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

              {(!drawer.editing || !items.find((i) => i.nhg_ma === drawer.nhgMa)?.macdinh) && (
                <label className="flex items-center gap-2 rounded-lg border border-outline-variant/60 bg-surface-container-low/50 px-3 py-2 text-sm text-on-surface">
                  <input
                    type="checkbox"
                    name="macdinh"
                    checked={Boolean(drawer.form.macdinh)}
                    onChange={doiForm}
                    className="h-4 w-4"
                  />
                  {nhanMacDinh}
                </label>
              )}

              {loiForm && (
                <p
                  role="alert"
                  className="rounded-lg bg-error-container px-3 py-2 text-sm text-on-error-container"
                >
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
    </section>
  );
};

export default TaiKhoanNhanTienSection;
