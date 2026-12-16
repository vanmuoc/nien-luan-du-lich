// src/pages/admin/PhiSanThu.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePhiSanThu } from '../../hooks/usePhiSanThu';
import { useConfirm } from '../../contexts/ConfirmContext';
import Pagination from '../../components/common/Pagination';
import ToastNotification from '../../components/common/Crud/ToastNotification';
import { formatNgay, formatThoiDiem, formatTien, lopTrangThaiTien } from '../../utils/donDatPhong';
import { toApiError } from '../../config/http';

const EMPTY_TOAST = { show: false, message: '', type: 'success' };

const O_LOC =
  'min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary';

/**
 * Sổ thu **phí sàn** theo hạn trả của từng đơn (UC-ADM-PHISAN-01).
 *
 * - Danh sách phân trang phía server, lọc theo trạng thái + hạn (`usePhiSanThu`).
 * - Nút "Lập phiếu đến hạn" lập phiếu cho khách sạn có ít nhất một đơn đã tới hạn trả;
 *   các đơn đến hạn cũng được BE tự lập khi mở trang.
 * - Sàn khác sàn gốc nhận `duoc_thu: false` ⇒ hiện thông báo thay vì bảng rỗng khó hiểu.
 */
const PhiSanThu = () => {
  const confirm = useConfirm();
  const [trangThai, setTrangThai] = useState('');
  const [han, setHan] = useState('');
  const [toast, setToast] = useState(EMPTY_TOAST);

  const so = usePhiSanThu({ trangThai, han });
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
  } = so;

  const duocThu = tongHop?.duoc_thu !== false;

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    window.setTimeout(() => setToast(EMPTY_TOAST), 3200);
  };

  const lapPhieuDenHan = async () => {
    const dongY = await confirm(
      'Lập phiếu cho mọi khách sạn đang có đơn đã đến hạn trả phí sàn (15 ngày kể từ lúc khách thanh toán)? Mỗi khách sạn tối đa một phiếu mở.',
      { title: 'Lập phiếu đến hạn', confirmText: 'Lập phiếu' }
    );
    if (!dongY) return;

    const ketQua = await lapPhieu();
    if (ketQua.ok) {
      showToast(
        ketQua.data?.tao_moi
          ? `Đã lập ${ketQua.data.tao_moi} phiếu thu phí sàn`
          : 'Chưa có khách sạn nào có đơn đến hạn'
      );
    } else {
      showToast(toApiError(ketQua.error).message, 'error');
    }
  };

  const doiTrangThai = (event) => {
    setTrangThai(event.target.value);
    setPage(1);
  };

  const doiHan = (event) => {
    setHan(event.target.value);
    setPage(1);
  };

  return (
    <div className="flex h-full flex-col space-y-4 overflow-y-auto bg-background p-4 sm:p-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-on-surface sm:text-2xl">Sổ thu phí sàn</h1>
          <p className="mt-1 max-w-reading text-sm text-on-surface-variant">
            Khách sạn có 15 ngày kể từ lúc khách thanh toán xong đơn để trả phí sàn. Hệ thống lập
            phiếu khi có đơn đến hạn; khách sạn quét VietQR trả vào tài khoản của sàn, SePay báo
            về là phiếu tự chuyển “Đã thu”.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-end lg:w-auto">
          <div className="min-w-0 flex-1 text-sm text-on-surface-variant sm:w-56 sm:flex-none">
            Đơn đến hạn được tự lập phiếu khi mở trang.
          </div>
          <button
            type="button"
            onClick={lapPhieuDenHan}
            disabled={!duocThu || dangLap}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]">receipt_long</span>
            {dangLap ? 'Đang lập…' : 'Lập phiếu đến hạn'}
          </button>
        </div>
      </div>

      {!loadingTongHop && duocThu === false && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-on-surface">
          <p className="font-semibold">Tài khoản này không phải sàn gốc</p>
          <p className="mt-1 text-on-surface-variant">
            Phí sàn được tính theo cấu hình của sàn gốc nên chỉ sàn gốc được lập phiếu thu. Bạn
            vẫn xem được cấu hình phí ở mục “Phí chiết khấu sàn”.
          </p>
        </div>
      )}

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
        <div className="grid gap-3 sm:grid-cols-2 3xl:grid-cols-4">
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
              Còn phải thu
            </p>
            <p className="mt-1 text-2xl font-bold text-on-surface">
              {loadingTongHop ? '—' : formatTien(tongHop?.chua_thu || 0)}
            </p>
            <p className="mt-1 text-xs text-on-surface-variant">
              {loadingTongHop ? '' : `${tongHop?.so_phieu_chua_thu || 0} phiếu chưa thu`}
            </p>
          </div>
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-amber-700">
              Quá hạn
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700">
              {loadingTongHop ? '—' : formatTien(tongHop?.qua_han || 0)}
            </p>
            <p className="mt-1 text-xs text-amber-700">
              {loadingTongHop ? '' : `${tongHop?.so_phieu_qua_han || 0} phiếu quá hạn`}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
              Đã thu
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {loadingTongHop ? '—' : formatTien(tongHop?.da_thu || 0)}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
              Tài khoản nhận phí
            </p>
            {loadingTongHop ? (
              <p className="mt-2 text-sm text-on-surface-variant">Đang tải…</p>
            ) : tongHop?.tai_khoan ? (
              <>
                <p className="mt-1 truncate text-sm font-semibold text-on-surface">
                  {tongHop.tai_khoan.nhg_ten} · {tongHop.tai_khoan.sotaikhoan}
                </p>
                <p className="truncate text-xs text-on-surface-variant">
                  {tongHop.tai_khoan.chutaikhoan || 'Chưa ghi chủ tài khoản'}
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm text-amber-700">
                Chưa cấu hình —{' '}
                <Link to="/admin/tai-khoan-nhan-tien-san" className="underline">
                  thêm tài khoản nhận phí
                </Link>
              </p>
            )}
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <label htmlFor="loc-trang-thai" className="mb-1 block text-xs font-medium text-on-surface-variant">
            Trạng thái
          </label>
          <select
            id="loc-trang-thai"
            value={trangThai}
            onChange={doiTrangThai}
            className={O_LOC}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="CHUA_THANH_TOAN">Chưa thu</option>
            <option value="DA_THANH_TOAN">Đã thu</option>
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="loc-han" className="mb-1 block text-xs font-medium text-on-surface-variant">
            Hạn trả
          </label>
          <select id="loc-han" value={han} onChange={doiHan} className={O_LOC}>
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
            <div key={item} className="h-28 animate-pulse rounded-xl bg-surface-container" />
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
              : 'Chưa có phiếu thu nào. Phiếu được lập khi có đơn đến hạn trả phí sàn.'}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 xl:grid-cols-2 3xl:grid-cols-3">
          {items.map((phieu) => (
            <li key={phieu.ttps_ma}>
              <Link
                to={`/admin/phi-san/${encodeURIComponent(phieu.ttps_ma)}`}
                className="flex h-full min-w-0 flex-col gap-2 rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-4 shadow-sm transition-colors hover:bg-surface-container-low/60"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-on-surface">{phieu.ks_ten}</p>
                    <p className="font-mono text-xs text-on-surface-variant">{phieu.ttps_ma}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${lopTrangThaiTien(
                      phieu.ttps_trangthai
                    )}`}
                  >
                    {phieu.ttps_trangthai === 'DA_THANH_TOAN' ? 'Đã thu' : 'Chưa thu'}
                  </span>
                </div>

                <p className="text-sm text-on-surface">
                  Hạn trả {formatNgay(phieu.ttps_han)} · {phieu.so_don} đơn
                </p>
                <p className="text-xs text-on-surface-variant">
                  Đơn từ {formatNgay(phieu.ttps_tungay)} → {formatNgay(phieu.ttps_denngay)}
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
                      ? `Thu lúc ${formatThoiDiem(phieu.ttps_thoidiemtt)}`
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

export default PhiSanThu;
