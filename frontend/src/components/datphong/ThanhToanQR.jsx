// src/components/datphong/ThanhToanQR.jsx
import { useCallback, useEffect, useRef, useState } from 'react';
import { useThanhToanDon } from '../../hooks/useThanhToanDon';
import {
  formatDemNguoc,
  formatTien,
  giayConLai,
} from '../../utils/donDatPhong';
import { copyText } from '../../utils/clipboard';

/**
 * Hộp thoại thanh toán QR cho một đơn (UC-KH-THANHTOAN-01).
 *
 * - BE dựng QR và **số tiền/nội dung** là nguồn sự thật của server; FE chỉ hiển thị.
 * - Mở hộp thoại ⇒ tạo (hoặc lấy lại) giao dịch; hỏi trạng thái mỗi 5 giây cho tới khi
 *   tiền về hoặc đơn bị huỷ.
 * - Đếm ngược hạn giữ chỗ chạy cục bộ mỗi giây, không gọi API. Hết **2 phút** ⇒ tự
 *   đóng hộp thoại và huỷ giữ chỗ (`TT-05`).
 * - `huyKhiDong` (dùng ở bước **đặt phòng**): đóng hộp thoại khi chưa trả tiền ⇒ gọi
 *   `POST .../cancel` để xoá đơn tạm + hoàn tồn (`TT-04`), và chỉ báo "Đặt phòng thành
 *   công" khi webhook xác nhận tiền về.
 * - Chỉ nhận props + hook, không gọi axios (FE-CP-01).
 *
 * @param {{don: object|null, open: boolean, onClose: () => void, onPaid?: () => void,
 *   huyKhiDong?: boolean, laDatPhong?: boolean, onDaHuy?: () => void}} props
 */
const ThanhToanQR = ({
  don,
  open,
  onClose,
  onPaid,
  huyKhiDong = false,
  laDatPhong = false,
  onDaHuy,
}) => {
  const hdksMa = don?.hdks_ma;
  const { thanhToan, trangThai, loading, error, daThanhToan, daHuy, hetPhien, thuLai, huyDon } =
    useThanhToanDon(hdksMa, { active: open });

  const [conLai, setConLai] = useState(null);
  const [copied, setCopied] = useState('');
  const [dangHuy, setDangHuy] = useState(false);
  const [loiHuy, setLoiHuy] = useState('');
  const daBao = useRef(false);
  const daDongTuDong = useRef(false);

  const han = thanhToan?.het_han_luc ?? don?.han_thanh_toan ?? null;

  /**
   * Đóng hộp thoại. Ở bước **đặt phòng** (`huyKhiDong`), đóng khi chưa trả tiền = huỷ
   * đơn giữ chỗ: gọi API huỷ (BE hoàn tồn + xoá đơn tạm) rồi mới đóng.
   */
  const dong = useCallback(async () => {
    if (dangHuy) return;
    if (!huyKhiDong || daThanhToan || daHuy) {
      onClose?.();
      return;
    }

    setDangHuy(true);
    setLoiHuy('');
    const ketQua = await huyDon();
    setDangHuy(false);

    if (ketQua.ok) {
      onDaHuy?.();
      onClose?.();
      return;
    }

    // Đơn đã bị dọn ở luồng khác (hết hạn) ⇒ phiên giữ chỗ kết thúc, không phải lỗi.
    if (ketQua.error?.status === 404) {
      onDaHuy?.();
      onClose?.();
      return;
    }

    // Tiền về đúng lúc bấm huỷ: BE chặn `409` thay vì huỷ đơn đã trả tiền. Giữ hộp thoại
    // mở, nhịp hỏi trạng thái 5 giây kế tiếp sẽ chuyển sang màn "Đặt phòng thành công".
    if (ketQua.error?.status === 409) {
      setLoiHuy('Đơn đã được ghi nhận thanh toán — đang cập nhật trạng thái…');
      return;
    }

    setLoiHuy(`${ketQua.error?.message || 'Không huỷ được đơn'} — vui lòng thử lại.`);
  }, [dangHuy, huyKhiDong, daThanhToan, daHuy, huyDon, onClose, onDaHuy]);

  // Mở lại hộp thoại cho đơn khác ⇒ cho phép báo "đã thanh toán" / tự đóng lần nữa.
  useEffect(() => {
    daBao.current = false;
    daDongTuDong.current = false;
  }, [open, hdksMa]);

  // Đếm ngược hạn giữ chỗ: tính trong callback của timer (không đọc đồng hồ khi render,
  // không setState đồng bộ trong effect).
  useEffect(() => {
    if (!open || !han) return undefined;

    const tinh = () => setConLai(giayConLai(han));
    const idDau = window.setTimeout(tinh, 0);
    const id = window.setInterval(tinh, 1000);

    return () => {
      window.clearTimeout(idDau);
      window.clearInterval(id);
    };
  }, [open, han]);

  /**
   * Hết **2 phút** giữ chỗ ⇒ tự đóng hộp thoại và huỷ giữ chỗ luôn (`TT-05`), không để
   * khách quét tiếp một mã QR đã hết hiệu lực (tiền về sau đó chỉ vào tab Chuyển tiền
   * trễ, không thành đơn).
   */
  useEffect(() => {
    if (!open || conLai === null || conLai > 0) return;
    if (daThanhToan || daHuy || daDongTuDong.current) return;

    daDongTuDong.current = true;
    dong();
  }, [open, conLai, daThanhToan, daHuy, dong]);

  // Đóng bằng Esc (ở bước đặt phòng: Esc = huỷ đơn giữ chỗ, giống nút Huỷ đơn)
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') dong();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, dong]);

  // Tiền về ⇒ báo page tải lại chi tiết đơn (chỉ một lần cho mỗi lần mở)
  useEffect(() => {
    if (!open || !daThanhToan || daBao.current) return;
    daBao.current = true;
    onPaid?.();
  }, [open, daThanhToan, onPaid]);

  if (!open || !don) return null;

  const saoChep = async (nhan, giaTri) => {
    const xong = await copyText(giaTri);
    if (xong) {
      setCopied(nhan);
      window.setTimeout(() => setCopied(''), 2000);
    } else {
      setCopied('');
    }
  };

  const daHuyDon = daHuy || trangThai?.ttd_ma === 'TTD02';
  const hetHan = conLai !== null && conLai <= 0 && !daThanhToan;

  const dongThongTin = [
    { nhan: 'Ngân hàng', giaTri: thanhToan?.ngan_hang?.ten || thanhToan?.ngan_hang?.ma },
    { nhan: 'Số tài khoản', giaTri: thanhToan?.so_tai_khoan, chep: true },
    { nhan: 'Chủ tài khoản', giaTri: thanhToan?.chu_tai_khoan },
    { nhan: 'Số tiền', giaTri: thanhToan ? formatTien(thanhToan.so_tien) : null },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-0 sm:p-4"
      onClick={(event) => {
        // Bấm nền = đóng (ở bước đặt phòng là huỷ giữ chỗ ngay — `TT-04`).
        if (event.target === event.currentTarget) dong();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="thanh-toan-qr-tieu-de"
        className="max-h-[80dvh] w-full max-w-[92vw] overflow-y-auto rounded-2xl bg-surface-container-lowest shadow-xl sm:max-w-[min(80%,42rem)]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-outline-variant/60 p-4 sm:p-5">
          <div className="min-w-0">
            <h2 id="thanh-toan-qr-tieu-de" className="text-lg font-bold text-on-surface">
              Thanh toán đơn {don.hdks_ma}
            </h2>
            <p className="mt-0.5 text-sm text-on-surface-variant">
              Quét mã bằng ứng dụng ngân hàng, giữ nguyên nội dung chuyển khoản.
            </p>
          </div>
          <button
            type="button"
            onClick={dong}
            disabled={dangHuy}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-low disabled:opacity-50"
            aria-label="Đóng"
          >
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          {daThanhToan ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-10 text-center">
              <span className="material-symbols-outlined text-5xl text-emerald-600">
                check_circle
              </span>
              <p className="text-base font-semibold text-on-surface">
                {laDatPhong ? 'Đặt phòng thành công' : 'Đã nhận thanh toán'}
              </p>
              <p className="text-sm text-on-surface-variant">
                {formatTien(thanhToan?.so_tien ?? don.tong_tien_thanhtoan)} · Đơn {don.hdks_ma} đã
                được ghi nhận là đã thanh toán.
              </p>
              <button
                type="button"
                onClick={dong}
                className="mt-2 min-h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-container"
              >
                Xong
              </button>
            </div>
          ) : daHuyDon ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-error/40 bg-error-container px-4 py-10 text-center text-on-error-container">
              <span className="material-symbols-outlined text-5xl">cancel</span>
              <p className="text-base font-semibold">
                {hetPhien ? 'Phiên giữ chỗ đã kết thúc' : 'Đơn đã huỷ'}
              </p>
              <p className="max-w-reading text-sm">
                {hetPhien
                  ? 'Đã quá 2 phút giữ phòng nên phòng được trả lại và đơn không được tạo. Nếu bạn đã chuyển tiền, khách sạn sẽ liên hệ để hoàn lại.'
                  : 'Đơn này không thanh toán được nữa. Vui lòng đặt lại đơn mới.'}
              </p>
              <button
                type="button"
                onClick={dong}
                className="mt-2 min-h-11 rounded-lg border border-on-error-container/40 px-5 text-sm font-semibold"
              >
                Đóng
              </button>
            </div>
          ) : loading ? (
            <div className="animate-pulse space-y-3" aria-hidden="true">
              <div className="mx-auto h-56 w-56 rounded-xl bg-surface-container" />
              <div className="h-24 rounded-xl bg-surface-container-low" />
            </div>
          ) : error ? (
            <div role="alert" className="space-y-3 rounded-xl bg-error-container p-4 text-on-error-container">
              <p className="text-sm font-semibold">Không tạo được mã thanh toán</p>
              <p className="text-sm">{error.message}</p>
              {loiHuy && <p className="text-xs font-semibold">{loiHuy}</p>}
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={thuLai}
                  disabled={dangHuy}
                  className="min-h-11 rounded-lg border border-on-error-container/40 px-4 text-sm font-semibold disabled:opacity-50"
                >
                  Thử lại
                </button>
                <button
                  type="button"
                  onClick={dong}
                  disabled={dangHuy}
                  className="min-h-11 rounded-lg border border-on-error-container/40 px-4 text-sm font-semibold disabled:opacity-50"
                >
                  {dangHuy ? 'Đang huỷ…' : huyKhiDong ? 'Huỷ đơn' : 'Đóng'}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col items-center gap-2 sm:flex-row sm:items-start sm:gap-5">
                <div className="shrink-0 rounded-xl border border-outline-variant/70 bg-white p-2">
                  {thanhToan?.qr_url ? (
                    <img
                      src={thanhToan.qr_url}
                      alt={`Mã VietQR chuyển ${formatTien(thanhToan.so_tien)} cho đơn ${don.hdks_ma}`}
                      loading="lazy"
                      width={224}
                      height={224}
                      className="h-52 w-52 object-contain sm:h-56 sm:w-56"
                    />
                  ) : (
                    <div className="flex h-52 w-52 items-center justify-center text-center text-sm text-on-surface-variant sm:h-56 sm:w-56">
                      Chưa có mã QR
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-3">
                  <div
                    className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                      hetHan ? 'bg-error-container text-on-error-container' : 'bg-amber-500/15 text-amber-800'
                    }`}
                  >
                    {conLai === null
                      ? 'Đang kiểm tra hạn giữ chỗ…'
                      : hetHan
                        ? 'Đã hết hạn giữ chỗ — đang trả phòng…'
                        : `Còn ${formatDemNguoc(conLai)} để hoàn tất thanh toán`}
                  </div>

                  <dl className="divide-y divide-outline-variant/50 rounded-lg border border-outline-variant/60">
                    {dongThongTin.map((dong) => (
                      <div
                        key={dong.nhan}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                      >
                        <dt className="text-xs uppercase tracking-wide text-outline">{dong.nhan}</dt>
                        <dd className="flex min-w-0 items-center gap-1 text-sm font-medium text-on-surface">
                          <span className="break-all text-right">{dong.giaTri || '—'}</span>
                          {dong.chep && dong.giaTri ? (
                            <button
                              type="button"
                              onClick={() => saoChep(dong.nhan, dong.giaTri)}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition-colors hover:bg-surface-container-low"
                              aria-label={`Sao chép ${dong.nhan}`}
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                content_copy
                              </span>
                            </button>
                          ) : null}
                        </dd>
                      </div>
                    ))}

                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                      <dt className="text-xs uppercase tracking-wide text-outline">
                        Nội dung chuyển khoản
                      </dt>
                      <dd className="flex min-w-0 items-center gap-1">
                        <code className="break-all text-right font-mono text-sm font-bold text-primary">
                          {thanhToan?.noi_dung || '—'}
                        </code>
                        {thanhToan?.noi_dung ? (
                          <button
                            type="button"
                            onClick={() => saoChep('nội dung', thanhToan.noi_dung)}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition-colors hover:bg-surface-container-low"
                            aria-label="Sao chép nội dung chuyển khoản"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              content_copy
                            </span>
                          </button>
                        ) : null}
                      </dd>
                    </div>
                  </dl>

                  {copied && (
                    <p className="text-xs font-medium text-emerald-700">Đã sao chép {copied}</p>
                  )}
                </div>
              </div>

              <p className="rounded-lg bg-surface-container-low px-3 py-2 text-xs text-on-surface-variant">
                Hệ thống tự cập nhật khi tiền về — không cần bấm gì thêm. Chuyển thiếu tiền hoặc
                sai nội dung sẽ chưa được ghi nhận.
              </p>

              {loiHuy && (
                <p role="alert" className="rounded-lg bg-error-container px-3 py-2 text-xs text-on-error-container">
                  {loiHuy}
                </p>
              )}

              {huyKhiDong && (
                <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-800">
                  Đơn <strong>chưa được đặt xong</strong> cho tới khi nhận được tiền. Bấm{' '}
                  <strong>Huỷ đơn</strong> (hoặc đóng hộp thoại) là huỷ giữ chỗ ngay và hoàn phòng.
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={thuLai}
                  disabled={dangHuy}
                  className="min-h-11 rounded-lg border border-outline-variant px-4 text-sm font-medium text-on-surface transition-colors hover:bg-surface-container-low disabled:opacity-50"
                >
                  Làm mới mã
                </button>
                <button
                  type="button"
                  onClick={dong}
                  disabled={dangHuy}
                  className={
                    huyKhiDong
                      ? 'inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-error/50 px-4 text-sm font-semibold text-error transition-colors hover:bg-error-container disabled:opacity-50'
                      : 'min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-container'
                  }
                >
                  {dangHuy ? 'Đang huỷ…' : huyKhiDong ? 'Huỷ đơn' : 'Đóng'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ThanhToanQR;
