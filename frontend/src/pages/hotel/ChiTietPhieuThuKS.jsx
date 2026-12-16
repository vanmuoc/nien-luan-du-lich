// src/pages/hotel/ChiTietPhieuThuKS.jsx
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useChiTietPhieuThuKhachSan } from '../../hooks/useChiTietPhieuThuKhachSan';
import Pagination from '../../components/common/Pagination';
import ToastNotification from '../../components/common/Crud/ToastNotification';
import { copyText } from '../../utils/clipboard';
import { formatNgay, formatThoiDiem, formatTien } from '../../utils/donDatPhong';

const EMPTY_TOAST = { show: false, message: '', type: 'success' };

/**
 * Khách sạn trả **phí sàn** bằng VietQR (UC-KS-PHISAN-01).
 *
 * - Số tiền/nội dung/tài khoản là snapshot trên phiếu do BE trả; FE chỉ hiển thị.
 * - Đang còn nợ ⇒ hook hỏi lại mỗi 15 giây; webhook SePay xác nhận là trang tự đổi
 *   sang "Đã thanh toán".
 */
const ChiTietPhieuThuKS = () => {
  const { ttpsMa } = useParams();
  const { data, loading, error, reload, don } = useChiTietPhieuThuKhachSan(ttpsMa);
  const [toast, setToast] = useState(EMPTY_TOAST);

  const saoChep = async (nhan, giaTri) => {
    const xong = await copyText(giaTri);
    setToast({
      show: true,
      message: xong ? `Đã sao chép ${nhan}` : 'Trình duyệt không cho phép sao chép',
      type: xong ? 'success' : 'error',
    });
    window.setTimeout(() => setToast(EMPTY_TOAST), 3000);
  };

  const quayLai = (
    <Link
      to="/hotel/phi-san"
      className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
    >
      <span className="material-symbols-outlined text-[18px]">arrow_back</span>
      Phí sàn phải trả
    </Link>
  );

  if (loading) {
    return (
      <div className="flex h-full flex-col space-y-4 overflow-y-auto bg-background p-4 sm:p-6">
        {quayLai}
        <div className="animate-pulse space-y-3" aria-hidden="true">
          <div className="h-32 rounded-2xl bg-surface-container" />
          <div className="h-72 rounded-2xl bg-surface-container" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full flex-col space-y-4 overflow-y-auto bg-background p-4 sm:p-6">
        {quayLai}
        <div
          role="alert"
          className="flex flex-col items-center gap-2 rounded-2xl border border-outline-variant bg-surface-container-lowest px-4 py-12 text-center"
        >
          <span className="material-symbols-outlined text-4xl text-outline-variant">
            {error.status === 404 ? 'search_off' : 'error'}
          </span>
          <p className="text-base font-semibold text-on-surface">
            {error.status === 404 ? 'Không tìm thấy phiếu phí sàn' : 'Không tải được phiếu phí sàn'}
          </p>
          <p className="max-w-reading text-sm text-on-surface-variant">{error.message}</p>
          {error.status !== 404 && (
            <button
              type="button"
              onClick={reload}
              className="mt-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
            >
              Thử lại
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const daTra = data.ttps_trangthai === 'DA_THANH_TOAN';

  return (
    <div className="flex h-full flex-col space-y-4 overflow-y-auto bg-background p-4 sm:p-6">
      {quayLai}

      <section className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
              Phiếu {data.ttps_ma} · Hạn trả {formatNgay(data.ttps_han)}
            </p>
            <h1 className="mt-1 text-xl font-bold text-on-surface sm:text-2xl">
              {formatTien(data.ttps_sotien)}
            </h1>
            <p className="mt-1 text-sm text-on-surface-variant">
              {formatNgay(data.ttps_tungay)} → {formatNgay(data.ttps_denngay)} · {data.so_don} đơn
            </p>
          </div>
          <span
            className={`inline-flex shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${
              daTra ? 'bg-emerald-500/15 text-emerald-700' : 'bg-amber-500/15 text-amber-700'
            }`}
          >
            {daTra ? 'Đã thanh toán' : 'Chưa thanh toán'}
          </span>
        </div>

        {data.tre && (
          <p className="mt-3 w-fit rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-700">
            {daTra ? 'Đã trả trễ' : 'Quá hạn'} {data.so_ngay_tre} ngày
          </p>
        )}

        {daTra ? (
          <p className="mt-3 flex items-start gap-1 text-sm text-emerald-700">
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            <span>
              Đã nhận {formatTien(data.ttps_sotien)} lúc {formatThoiDiem(data.ttps_thoidiemtt) || '—'}.
              Không cần chuyển thêm.
            </span>
          </p>
        ) : (
          <p className="mt-3 flex items-start gap-1 text-sm text-on-surface-variant">
            <span className="material-symbols-outlined text-[18px]">info</span>
            <span>
              Quét QR bên dưới bằng ứng dụng ngân hàng, giữ nguyên số tiền và nội dung. Trang tự
              cập nhật khi tiền về (khoảng 15 giây một lần).
            </span>
          </p>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] 3xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <section className="space-y-3 rounded-2xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm">
          <h2 className="text-base font-semibold text-on-surface">Quét QR để chuyển khoản</h2>

          {data.qr_url ? (
            <img
              src={data.qr_url}
              alt={`VietQR trả phí sàn ${data.ttps_ma}`}
              loading="lazy"
              className="mx-auto w-full max-w-[20rem] rounded-xl border border-outline-variant"
            />
          ) : (
            <p className="rounded-lg border border-dashed border-outline-variant bg-surface-container-low/50 p-4 text-sm text-on-surface-variant">
              {daTra
                ? 'Phiếu đã thanh toán — không cần QR.'
                : 'Chưa có QR vì sàn chưa cấu hình tài khoản nhận phí. Vui lòng chờ sàn cấu hình rồi tải lại trang.'}
            </p>
          )}

          {!daTra && data.ttps_sotaikhoan && (
            <p className="text-center text-xs text-on-surface-variant">
              Chuyển tới {data.ttps_chutaikhoan || 'chủ tài khoản'} ·{' '}
              {data.nhg_ten || 'ngân hàng'} · {data.ttps_sotaikhoan}
            </p>
          )}
        </section>

        <section className="space-y-3 rounded-2xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm">
          <h2 className="text-base font-semibold text-on-surface">Thông tin chuyển khoản</h2>

          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-on-surface-variant">Số tiền</dt>
              <dd className="mt-1 flex items-center gap-2">
                <span className="font-mono text-base font-semibold text-on-surface">
                  {formatTien(data.ttps_sotien)}
                </span>
                <button
                  type="button"
                  onClick={() => saoChep('số tiền', String(data.ttps_sotien))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-low"
                  aria-label="Sao chép số tiền"
                >
                  <span className="material-symbols-outlined text-[16px]">content_copy</span>
                </button>
              </dd>
            </div>

            <div>
              <dt className="text-on-surface-variant">Số tài khoản</dt>
              <dd className="mt-1 flex items-center gap-2 break-all">
                <span className="font-mono text-sm text-on-surface">
                  {data.ttps_sotaikhoan || '—'}
                </span>
                {data.ttps_sotaikhoan && (
                  <button
                    type="button"
                    onClick={() => saoChep('số tài khoản', data.ttps_sotaikhoan)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-low"
                    aria-label="Sao chép số tài khoản"
                  >
                    <span className="material-symbols-outlined text-[16px]">content_copy</span>
                  </button>
                )}
              </dd>
            </div>

            <div>
              <dt className="text-on-surface-variant">Nội dung chuyển khoản</dt>
              <dd className="mt-1 flex items-center gap-2">
                <span className="font-mono text-sm font-semibold text-on-surface">
                  {data.ttps_noidung || '—'}
                </span>
                {data.ttps_noidung && (
                  <button
                    type="button"
                    onClick={() => saoChep('nội dung chuyển khoản', data.ttps_noidung)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-low"
                    aria-label="Sao chép nội dung chuyển khoản"
                  >
                    <span className="material-symbols-outlined text-[16px]">content_copy</span>
                  </button>
                )}
              </dd>
              <p className="mt-1 text-xs text-on-surface-variant">
                Giữ đúng nội dung để hệ thống tự khớp phiếu — sai nội dung phải đối soát tay.
              </p>
            </div>

            <div>
              <dt className="text-on-surface-variant">Gồm</dt>
              <dd className="mt-1 text-sm text-on-surface">
                {data.so_don} đơn đã thanh toán trong phiếu
              </dd>
            </div>
          </dl>

          {data.ttps_ma_giaodich && daTra && (
            <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700">
              Mã giao dịch SePay: {data.ttps_ma_giaodich}
            </p>
          )}
        </section>
      </div>

      <section className="min-w-0 space-y-3 rounded-2xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-on-surface">Đơn trong phiếu</h2>
          <span className="text-sm text-on-surface-variant">{don.total} đơn</span>
        </div>

        {don.loading && don.items.length === 0 ? (
          <div className="h-32 animate-pulse rounded-xl bg-surface-container" aria-hidden="true" />
        ) : don.error ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-error-container p-3 text-sm text-on-error-container"
          >
            <span>{don.error}</span>
            <button
              type="button"
              onClick={don.reload}
              className="min-h-9 rounded-lg border border-on-error-container/40 px-3 font-semibold"
            >
              Thử lại
            </button>
          </div>
        ) : don.items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-outline-variant p-6 text-center text-sm text-on-surface-variant">
            Phiếu chưa có đơn nào.
          </p>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[34rem] border-collapse text-sm">
              <thead>
                <tr className="border-b border-outline-variant text-left text-xs uppercase tracking-wide text-on-surface-variant">
                  <th scope="col" className="sticky left-0 bg-surface-container-lowest py-2 pr-3">
                    Mã đơn
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">Khách trả</th>
                  <th scope="col" className="px-3 py-2 text-right">Phí sàn</th>
                  <th scope="col" className="py-2 pl-3">Hạn trả</th>
                </tr>
              </thead>
              <tbody>
                {don.items.map((donHang) => (
                  <tr
                    key={donHang.hdks_ma}
                    className="border-b border-outline-variant/40 last:border-0"
                  >
                    <th
                      scope="row"
                      className="sticky left-0 bg-surface-container-lowest py-2 pr-3 text-left font-mono text-xs font-medium text-on-surface"
                    >
                      {donHang.hdks_ma}
                    </th>
                    <td className="px-3 py-2 text-right text-on-surface">
                      {formatTien(donHang.hdks_tongtienthanhtoan)}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold text-on-surface">
                      {formatTien(donHang.hdks_phisan)}
                    </td>
                    <td className="py-2 pl-3 text-on-surface-variant">
                      <span className="block">{formatNgay(donHang.hdks_phisan_han) || '—'}</span>
                      {donHang.tre && (
                        <span className="text-xs font-semibold text-amber-700">
                          Trễ {donHang.so_ngay_tre} ngày
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={don.page}
          pageSize={don.pageSize}
          total={don.total}
          totalPages={don.totalPages}
          onPageChange={don.setPage}
          onPageSizeChange={don.setPageSize}
          compact
          stacked
        />
      </section>

      <ToastNotification toast={toast} />
    </div>
  );
};

export default ChiTietPhieuThuKS;
