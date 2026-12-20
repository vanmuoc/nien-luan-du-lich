// src/pages/hotel/PhiSan.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { usePhiSanKhachSan } from '../../hooks/usePhiSanKhachSan';
import { useConfirm } from '../../contexts/ConfirmContext';
import Pagination from '../../components/common/Pagination';
import ToastNotification from '../../components/common/Crud/ToastNotification';
import { toApiError } from '../../config/http';
import {
  formatNgay,
  formatThoiDiem,
  formatTien,
  lopTrangThaiTien,
  soNgayToiHan,
} from '../../utils/donDatPhong';

const EMPTY_TOAST = { show: false, message: '', type: 'success' };

const O_LOC =
  'min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary';

/**
 * Danh sách phiếu thu **phí sàn** của khách sạn (UC-KS-PHISAN-01).
 *
 * - Mở trang là BE lập phiếu cho các đơn **đã đến hạn** (15 ngày kể từ lúc khách trả tiền).
 * - Có đơn chưa lập phiếu ⇒ hiện khối "sắp đến hạn" + nút **Trả ngay** (trả sớm).
 * - Bấm một phiếu ⇒ trang chi tiết có QR VietQR trả vào tài khoản của sàn.
 */
const PhiSanKS = () => {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [trangThai, setTrangThai] = useState('');
  const [han, setHan] = useState('');
  const [toast, setToast] = useState(EMPTY_TOAST);

  const {
    items,
    total,
    page,
    pageSize,
    totalPages,
    loading,
    error,
    setPage,
    setPageSize,
    reload,
    tongHop,
    loadingTongHop,
    errorTongHop,
    dangLap,
    lapPhieu,
  } = usePhiSanKhachSan({ trangThai, han });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    window.setTimeout(() => setToast(EMPTY_TOAST), 3200);
  };

  const donCho = tongHop?.don_cho;
  const conLai = soNgayToiHan(donCho?.han_gan_nhat);

  // Ô "Còn phải trả" đã gộp cả đơn chưa lập phiếu (BE cộng sẵn) ⇒ chú thích nêu rõ
  // phần nào đang có để khách sạn hiểu vì sao tiền ≠ tổng các phiếu trong danh sách.
  const chuThichConPhaiTra =
    [
      tongHop?.so_phieu_chua_tra > 0
        ? `${tongHop.so_phieu_chua_tra} phiếu chưa thanh toán`
        : null,
      donCho?.so_don > 0 ? `${donCho.so_don} đơn chưa lập phiếu` : null,
    ]
      .filter(Boolean)
      .join(' · ') || 'Chưa có khoản phí sàn nào';

  const traNgay = async () => {
    const dongY = await confirm(
      'Lập phiếu phí sàn cho mọi đơn khách đã thanh toán mà bạn chưa trả? Bạn có thể trả trước hạn; phiếu đang mở sẽ được dùng lại.',
      { title: 'Trả phí sàn ngay', confirmText: 'Lập phiếu' }
    );
    if (!dongY) return;

    const ketQua = await lapPhieu();
    if (!ketQua.ok) {
      showToast(toApiError(ketQua.error).message, 'error');
      return;
    }

    const maPhieu = ketQua.data?.phieu?.[0]?.ttps_ma;
    if (maPhieu) {
      navigate(`/hotel/phi-san/${encodeURIComponent(maPhieu)}`);
      return;
    }
    showToast('Chưa có đơn nào cần lập phiếu phí sàn');
  };

  return (
    <div className="flex h-full flex-col space-y-4 overflow-y-auto bg-background p-4 sm:p-6">
      <div className="min-w-0">
        <h1 className="text-xl font-bold text-on-surface sm:text-2xl">Phí sàn phải trả</h1>
        <p className="mt-1 max-w-reading text-sm text-on-surface-variant">
          Bạn có 15 ngày kể từ khi khách thanh toán xong một đơn để trả phí sàn của đơn đó. Khi
          có đơn đến hạn, sàn lập phiếu gom các đơn chưa trả; quét VietQR trong phiếu để trả —
          SePay báo về là phiếu tự chuyển “Đã trả”.
        </p>
      </div>

      {errorTongHop ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-error-container p-4 text-on-error-container"
        >
          <span>{errorTongHop}</span>
          <button
            type="button"
            onClick={reload}
            className="min-h-11 rounded-lg border border-on-error-container/40 px-3 font-semibold sm:min-h-9"
          >
            Thử lại
          </button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
              Còn phải trả
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700">
              {loadingTongHop ? '—' : formatTien(tongHop?.chua_tra || 0)}
            </p>
            <p className="mt-1 text-xs text-on-surface-variant">
              {loadingTongHop ? '' : chuThichConPhaiTra}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
              Đã trả
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {loadingTongHop ? '—' : formatTien(tongHop?.da_tra || 0)}
            </p>
            {!loadingTongHop && tongHop?.tai_khoan_san && (
              <p className="mt-1 truncate text-xs text-on-surface-variant">
                Nhận phí: {tongHop.tai_khoan_san.nhg_ten} · {tongHop.tai_khoan_san.sotaikhoan}
              </p>
            )}
          </div>
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 shadow-sm sm:col-span-2 lg:col-span-1">
            <p className="text-xs font-medium uppercase tracking-wide text-amber-700">Quá hạn</p>
            <p className="mt-1 text-2xl font-bold text-amber-700">
              {loadingTongHop ? '—' : formatTien(tongHop?.qua_tra || 0)}
            </p>
            <p className="mt-1 text-xs text-amber-700">
              {loadingTongHop ? '' : `${tongHop?.so_phieu_qua_tra || 0} phiếu quá hạn`}
            </p>
          </div>
        </div>
      )}

      {!loadingTongHop && tongHop && !tongHop.tai_khoan_san && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-on-surface">
          <p className="font-semibold">Sàn chưa cấu hình tài khoản nhận phí</p>
          <p className="mt-1 text-on-surface-variant">
            Phiếu vẫn được lập nhưng chưa có QR để chuyển khoản. Vui lòng chờ sàn cấu hình tài
            khoản nhận phí, sau đó tải lại trang.
          </p>
        </div>
      )}

      {!loadingTongHop && donCho?.so_don > 0 && (
        <section className="rounded-xl border border-primary/30 bg-primary-container/10 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-on-surface">
                {donCho.so_don} đơn chưa lập phiếu · {formatTien(donCho.tong_tien)}
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                {conLai === null
                  ? 'Chưa xác định hạn trả'
                  : conLai >= 0
                    ? `Hạn sớm nhất ${formatNgay(donCho.han_gan_nhat)} — còn ${conLai} ngày`
                    : `Hạn ${formatNgay(donCho.han_gan_nhat)} — đã trễ ${-conLai} ngày`}
                {donCho.so_don_tre > 0 ? ` · ${donCho.so_don_tre} đơn quá hạn` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={traNgay}
              disabled={dangLap}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">payments</span>
              {dangLap ? 'Đang lập…' : 'Trả ngay'}
            </button>
          </div>
        </section>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <label htmlFor="loc-trang-thai-ks" className="mb-1 block text-xs font-medium text-on-surface-variant">
            Trạng thái
          </label>
          <select
            id="loc-trang-thai-ks"
            value={trangThai}
            onChange={(event) => {
              setTrangThai(event.target.value);
              setPage(1);
            }}
            className={O_LOC}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="CHUA_THANH_TOAN">Chưa thanh toán</option>
            <option value="DA_THANH_TOAN">Đã thanh toán</option>
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="loc-han-ks" className="mb-1 block text-xs font-medium text-on-surface-variant">
            Hạn trả
          </label>
          <select
            id="loc-han-ks"
            value={han}
            onChange={(event) => {
              setHan(event.target.value);
              setPage(1);
            }}
            className={O_LOC}
          >
            <option value="">Tất cả hạn</option>
            <option value="QUA_HAN">Quá hạn</option>
            <option value="SAP_DEN_HAN">Sắp đến hạn (≤3 ngày)</option>
          </select>
        </div>
        <div className="flex items-end">
          <span className="text-sm text-on-surface-variant">
            {loading ? 'Đang tải…' : `${total} phiếu`}
          </span>
        </div>
      </div>

      {loading && items.length === 0 ? (
        <div className="space-y-3" aria-hidden="true">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-xl bg-surface-container" />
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
          <span className="material-symbols-outlined text-4xl">request_quote</span>
          <p className="mt-2 text-sm">
            {trangThai || han
              ? 'Không có phiếu phù hợp với bộ lọc.'
              : 'Chưa có phiếu phí sàn. Phiếu được lập khi có đơn đến hạn trả (15 ngày sau khi khách thanh toán) — hoặc bấm “Trả ngay” khi có đơn chưa lập phiếu.'}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 xl:grid-cols-2 3xl:grid-cols-3">
          {items.map((phieu) => (
            <li key={phieu.ttps_ma}>
              <Link
                to={`/hotel/phi-san/${encodeURIComponent(phieu.ttps_ma)}`}
                className="flex h-full min-w-0 flex-col gap-2 rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-4 shadow-sm transition-colors hover:bg-surface-container-low/60"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-on-surface">
                      Hạn trả {formatNgay(phieu.ttps_han)}
                    </p>
                    <p className="font-mono text-xs text-on-surface-variant">{phieu.ttps_ma}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${lopTrangThaiTien(
                      phieu.ttps_trangthai
                    )}`}
                  >
                    {phieu.ttps_trangthai === 'DA_THANH_TOAN' ? 'Đã trả' : 'Chưa trả'}
                  </span>
                </div>

                <p className="text-xs text-on-surface-variant">
                  {phieu.so_don} đơn · từ {formatNgay(phieu.ttps_tungay)} →{' '}
                  {formatNgay(phieu.ttps_denngay)}
                </p>

                {phieu.tre && (
                  <p className="w-fit rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700">
                    {phieu.ttps_trangthai === 'DA_THANH_TOAN' ? 'Đã trả trễ' : 'Quá hạn'}{' '}
                    {phieu.so_ngay_tre} ngày
                  </p>
                )}

                <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-1">
                  <p className="text-lg font-bold text-on-surface">{formatTien(phieu.ttps_sotien)}</p>
                  <p className="text-xs text-on-surface-variant">
                    {phieu.ttps_thoidiemtt
                      ? `Trả lúc ${formatThoiDiem(phieu.ttps_thoidiemtt)}`
                      : 'Chưa thanh toán'}
                  </p>
                </div>
              </Link>
            </li>
          ))}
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

      <ToastNotification toast={toast} />
    </div>
  );
};

export default PhiSanKS;
