// src/pages/hotel/ChuyenTienTre.jsx
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useChuyenTienTre } from '../../hooks/useChuyenTienTre';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import Pagination from '../../components/common/Pagination';
import CenterModal from '../../components/common/CenterModal';
import ToastNotification from '../../components/common/Crud/ToastNotification';
import { formatThoiDiem, formatTien } from '../../utils/donDatPhong';

const EMPTY_TOAST = { show: false, message: '', type: 'success' };

const O_LOC =
  'min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary';

/** Nhãn + màu của ba trạng thái thuộc tab (`TT-09`, `TT-10`). */
const TRANG_THAI = {
  TRA_TRE: { ten: 'Chờ xử lý', lop: 'bg-amber-500/15 text-amber-700' },
  DA_HOAN_TIEN: { ten: 'Đã hoàn tiền', lop: 'bg-emerald-500/15 text-emerald-700' },
  BO_QUA: { ten: 'Bỏ qua', lop: 'bg-surface-container text-on-surface-variant' },
};

const BO_LOC = [
  { value: 'TRA_TRE', ten: 'Chờ xử lý' },
  { value: 'DA_HOAN_TIEN', ten: 'Đã hoàn tiền' },
  { value: 'BO_QUA', ten: 'Bỏ qua' },
  { value: 'TAT_CA', ten: 'Tất cả' },
];

const nhan = (trangThai) => TRANG_THAI[trangThai] || { ten: trangThai, lop: '' };

/**
 * Tab **Chuyển tiền trễ** (UC-KS-CHUYENTIENTRE-01, `TT-09`, `TT-10`).
 *
 * Trả lời câu hỏi "có ai chuyển tiền vào tài khoản mà hệ thống không ghi nhận đơn
 * không?" — khách quét VietQR rồi chuyển sau khi phiên giữ chỗ 2 phút đã hết. Tiền đã
 * vào tài khoản khách sạn, nên khách sạn cần thấy để hoàn lại.
 *
 * Chỉ **xem + đánh dấu** đã hoàn tiền / bỏ qua: **không** tạo lại đơn, không đụng tồn
 * phòng (hai nguồn sự thật về tồn là lỗi nghiệp vụ).
 */
const ChuyenTienTre = () => {
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search);
  const [trangThai, setTrangThai] = useState('TRA_TRE');
  const [dangChon, setDangChon] = useState(null);
  const [ghiChu, setGhiChu] = useState('');
  const [loi, setLoi] = useState('');
  const [dangGui, setDangGui] = useState(false);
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
    xuLy,
  } = useChuyenTienTre({ trangThai, q });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    window.setTimeout(() => setToast(EMPTY_TOAST), 3200);
  };

  const dangXuLyDuoc = useMemo(
    () => Boolean(dangChon && dangChon.ltt_trangthai === 'TRA_TRE'),
    [dangChon]
  );

  const moHopThoai = (dong) => {
    setDangChon(dong);
    setGhiChu(dong.ltt_ghichu || '');
    setLoi('');
  };

  const dongHopThoai = () => {
    if (dangGui) return;
    setDangChon(null);
    setLoi('');
  };

  const danhDau = async (trangThaiMoi) => {
    if (!dangChon || dangGui) return;

    setDangGui(true);
    setLoi('');
    const ketQua = await xuLy(dangChon.ltt_ma, { trangThai: trangThaiMoi, ghiChu: ghiChu.trim() });
    setDangGui(false);

    if (!ketQua.ok) {
      setLoi(ketQua.error?.message || 'Không cập nhật được dòng này');
      // Tab khác vừa xử lý xong ⇒ tải lại để thấy trạng thái thật (A4).
      if (ketQua.error?.status === 409) reload();
      return;
    }

    setDangChon(null);
    showToast(
      trangThaiMoi === 'DA_HOAN_TIEN' ? 'Đã đánh dấu hoàn tiền' : 'Đã đánh dấu bỏ qua'
    );
  };

  return (
    <div className="flex h-full flex-col space-y-4 overflow-y-auto bg-background p-4 sm:p-6">
      <div className="min-w-0">
        <h1 className="text-xl font-bold text-on-surface sm:text-2xl">Chuyển tiền trễ</h1>
        <p className="mt-1 max-w-reading text-sm text-on-surface-variant">
          Mã VietQR là ảnh tĩnh nên khách có thể chuyển tiền sau khi phiên giữ chỗ 2 phút đã
          kết thúc. Những khoản đó <strong>không tạo đơn</strong> nhưng tiền đã vào tài khoản
          khách sạn — đối soát và đánh dấu xử lý tại đây.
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
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-amber-700">
              Chờ xử lý
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700">
              {loadingTongHop ? '—' : tongHop?.tra_tre || 0}
            </p>
            <p className="mt-1 text-xs text-on-surface-variant">khoản cần hoàn hoặc bỏ qua</p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
              Đã hoàn tiền
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {loadingTongHop ? '—' : tongHop?.da_hoan_tien || 0}
            </p>
            <p className="mt-1 text-xs text-on-surface-variant">khoản đã trả lại khách</p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
              Bỏ qua
            </p>
            <p className="mt-1 text-2xl font-bold text-on-surface">
              {loadingTongHop ? '—' : tongHop?.bo_qua || 0}
            </p>
            <p className="mt-1 text-xs text-on-surface-variant">khoản không cần hoàn</p>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <label
            htmlFor="loc-trang-thai-ctt"
            className="mb-1 block text-xs font-medium text-on-surface-variant"
          >
            Trạng thái
          </label>
          <select
            id="loc-trang-thai-ctt"
            value={trangThai}
            onChange={(event) => {
              setTrangThai(event.target.value);
              setPage(1);
            }}
            className={O_LOC}
          >
            {BO_LOC.map((muc) => (
              <option key={muc.value} value={muc.value}>
                {muc.ten}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label
            htmlFor="tim-ctt"
            className="mb-1 block text-xs font-medium text-on-surface-variant"
          >
            Tìm kiếm
          </label>
          <input
            id="tim-ctt"
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Mã TT, mã đơn, tên khách, số điện thoại"
            maxLength={50}
            className={O_LOC}
          />
        </div>
        <div className="flex items-end">
          <span className="text-sm text-on-surface-variant">
            {loading ? 'Đang tải…' : `${total} khoản`}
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
          <span className="material-symbols-outlined text-4xl">savings</span>
          <p className="mt-2 text-sm">
            {q || trangThai !== 'TRA_TRE'
              ? 'Không có khoản nào phù hợp với bộ lọc.'
              : 'Không có khoản chuyển tiền trễ nào cần xử lý.'}
          </p>
          {trangThai === 'TRA_TRE' && !q && (
            <Link
              to="/hotel/dat-phong"
              className="mt-3 inline-flex min-h-11 items-center justify-center rounded-lg border border-outline-variant px-4 text-sm font-medium text-on-surface transition-colors hover:bg-surface-container-low"
            >
              Xem đơn đặt phòng
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-outline-variant">
          <table className="w-full min-w-[64rem] border-collapse text-sm">
            <thead className="bg-surface-container-low text-left text-xs uppercase tracking-wide text-on-surface-variant">
              <tr>
                <th className="sticky left-0 z-10 bg-surface-container-low px-3 py-2">Mã TT</th>
                <th className="px-3 py-2">Đơn tạm</th>
                <th className="px-3 py-2">Khách</th>
                <th className="px-3 py-2 text-right">Phải chuyển</th>
                <th className="px-3 py-2 text-right">Thực nhận</th>
                <th className="px-3 py-2">Khách chuyển lúc</th>
                <th className="px-3 py-2">Trạng thái</th>
                <th className="px-3 py-2">Ghi chú</th>
                <th className="px-3 py-2">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {items.map((dong) => (
                <tr key={dong.ltt_ma} className="align-top hover:bg-surface-container-low/60">
                  <td className="sticky left-0 z-10 bg-surface-container-lowest px-3 py-2">
                    <button
                      type="button"
                      onClick={() => moHopThoai(dong)}
                      className="font-mono text-xs font-semibold text-primary hover:underline"
                    >
                      {dong.ltt_ma}
                    </button>
                    <p className="mt-0.5 max-w-[12rem] break-words text-xs text-on-surface-variant">
                      {dong.ltt_mota || dong.ltt_noidung}
                    </p>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-on-surface-variant">
                    {dong.hdks_ma || '—'}
                  </td>
                  <td className="px-3 py-2">
                    <p className="text-on-surface">{dong.ltt_tenkhach || '—'}</p>
                    <p className="text-xs text-on-surface-variant">{dong.ltt_sdt || ''}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-semibold text-on-surface">
                    {formatTien(dong.ltt_sotien)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right text-on-surface">
                    {dong.ltt_sotiennhan === null ? '—' : formatTien(dong.ltt_sotiennhan)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-on-surface-variant">
                    {formatThoiDiem(dong.ltt_thoidiemtt) || '—'}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                        nhan(dong.ltt_trangthai).lop
                      }`}
                    >
                      {nhan(dong.ltt_trangthai).ten}
                    </span>
                  </td>
                  <td className="max-w-[16rem] px-3 py-2 text-xs text-on-surface-variant">
                    <p className="break-words">{dong.ltt_ghichu || '—'}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <button
                      type="button"
                      onClick={() => moHopThoai(dong)}
                      className="min-h-9 rounded-lg border border-outline-variant px-3 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-container-low"
                    >
                      {dong.ltt_trangthai === 'TRA_TRE' ? 'Xử lý' : 'Xem'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        totalPages={totalPages}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />

      <CenterModal
        isOpen={Boolean(dangChon)}
        onClose={dongHopThoai}
        ariaLabel="Chi tiết khoản chuyển tiền trễ"
        size="md"
      >
        {dangChon && (
          <>
            <header className="flex shrink-0 items-start justify-between gap-3 border-b border-outline-variant/60 bg-surface-container-low px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-on-surface">
                  Khoản chuyển tiền trễ
                </h2>
                <p className="truncate font-mono text-xs text-on-surface-variant">
                  {dangChon.ltt_ma}
                  {dangChon.hdks_ma ? ` · đơn ${dangChon.hdks_ma}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={dongHopThoai}
                disabled={dangGui}
                aria-label="Đóng"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition hover:bg-surface-container-lowest disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </header>

            <div className="min-h-0 flex-auto space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
              <dl className="divide-y divide-outline-variant/50 rounded-lg border border-outline-variant/60">
                {[
                  { nhan: 'Khách', giaTri: dangChon.ltt_tenkhach || '—' },
                  { nhan: 'Số điện thoại', giaTri: dangChon.ltt_sdt || '—' },
                  { nhan: 'Phải chuyển', giaTri: formatTien(dangChon.ltt_sotien) },
                  {
                    nhan: 'Thực nhận',
                    giaTri:
                      dangChon.ltt_sotiennhan === null
                        ? '—'
                        : formatTien(dangChon.ltt_sotiennhan),
                  },
                  { nhan: 'Nội dung chuyển khoản', giaTri: dangChon.ltt_noidung || '—' },
                  { nhan: 'Mô tả đơn lúc giữ chỗ', giaTri: dangChon.ltt_mota || '—' },
                  { nhan: 'Hết hạn giữ chỗ', giaTri: formatThoiDiem(dangChon.ltt_han) || '—' },
                  {
                    nhan: 'Khách chuyển lúc',
                    giaTri: formatThoiDiem(dangChon.ltt_thoidiemtt) || '—',
                  },
                  {
                    nhan: 'Nhận vào',
                    giaTri: dangChon.so_tai_khoan
                      ? `${dangChon.ngan_hang?.ten || dangChon.ngan_hang?.ma || ''} · ${
                          dangChon.so_tai_khoan
                        }`
                      : '—',
                  },
                ].map((muc) => (
                  <div
                    key={muc.nhan}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                  >
                    <dt className="text-xs uppercase tracking-wide text-outline">{muc.nhan}</dt>
                    <dd className="min-w-0 break-words text-right text-sm font-medium text-on-surface">
                      {muc.giaTri}
                    </dd>
                  </div>
                ))}
              </dl>

              <div>
                <label
                  htmlFor="ctt-ghi-chu"
                  className="mb-1 block text-xs font-medium text-on-surface-variant"
                >
                  Ghi chú xử lý
                </label>
                <textarea
                  id="ctt-ghi-chu"
                  rows={3}
                  maxLength={500}
                  value={ghiChu}
                  onChange={(event) => setGhiChu(event.target.value)}
                  disabled={!dangXuLyDuoc || dangGui}
                  placeholder="Ví dụ: đã hoàn qua Vietcombank ngày 18/12"
                  className={`${O_LOC} min-h-[5rem] py-2 disabled:opacity-60`}
                />
                <p className="mt-1 text-xs text-on-surface-variant">{ghiChu.length}/500 ký tự.</p>
              </div>

              {dangChon.ltt_trangthai !== 'TRA_TRE' && (
                <p className="rounded-lg bg-surface-container-low px-3 py-2 text-xs text-on-surface-variant">
                  Dòng này đã được xử lý
                  {dangChon.ltt_xulyluc
                    ? ` lúc ${formatThoiDiem(dangChon.ltt_xulyluc)}`
                    : ''}
                  . Không đổi lại được.
                </p>
              )}

              {loi && (
                <p
                  role="alert"
                  className="rounded-lg bg-error-container px-3 py-2 text-xs text-on-error-container"
                >
                  {loi}
                </p>
              )}
            </div>

            <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-outline-variant/60 bg-surface-container-low px-4 py-3 sm:px-5">
              <button
                type="button"
                onClick={dongHopThoai}
                disabled={dangGui}
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-outline-variant px-4 text-sm font-medium text-on-surface transition-colors hover:bg-surface-container-lowest disabled:opacity-50"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => danhDau('BO_QUA')}
                disabled={!dangXuLyDuoc || dangGui}
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-outline-variant px-4 text-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-50"
              >
                Bỏ qua
              </button>
              <button
                type="button"
                onClick={() => danhDau('DA_HOAN_TIEN')}
                disabled={!dangXuLyDuoc || dangGui}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[18px]">undo</span>
                {dangGui ? 'Đang lưu…' : 'Đã hoàn tiền'}
              </button>
            </footer>
          </>
        )}
      </CenterModal>

      <ToastNotification toast={toast} />
    </div>
  );
};

export default ChuyenTienTre;
