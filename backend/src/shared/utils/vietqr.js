// src/shared/utils/vietqr.js
/**
 * Sinh link ảnh VietQR + chuẩn hoá/đọc nội dung chuyển khoản (UC-KH-THANHTOAN-01).
 *
 * Dùng ảnh do VietQR dựng sẵn (`img.vietqr.io`) thay vì tự sinh ma trận QR:
 * - Không thêm thư viện (§12.8).
 * - Số tiền/nội dung luôn lấy từ server, FE chỉ hiển thị ảnh.
 *
 * Hàm thuần, không truy vấn, không đọc env (BE-SV-01).
 */

const QR_IMAGE_BASE = 'https://img.vietqr.io/image';
const TEMPLATE = 'compact';
const MAX_NOI_DUNG = 94; // giới hạn `addInfo` của VietQR

/**
 * Bỏ dấu tiếng Việt, chỉ giữ `A-Z`, `0-9` và khoảng trắng đơn.
 * Nội dung chuyển khoản phải là ASCII để ngân hàng không sửa/không lỗi font.
 *
 * @param {unknown} value
 * @param {number} [maxLength]
 * @returns {string}
 */
function chuanHoaNoiDung(value, maxLength = MAX_NOI_DUNG) {
  const text = String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // dấu rời
    .replace(/[đĐ]/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return text.slice(0, maxLength);
}

/**
 * Trích mã thanh toán `TT########` từ một hoặc nhiều chuỗi (nội dung CK, `code`,
 * `referenceCode` của SePay). Ngân hàng có thể chèn khoảng trắng nên cho phép.
 *
 * @param {...unknown} texts
 * @returns {string|null} `TT00000001` hoặc `null`
 */
function timMaThanhToan(...texts) {
  for (const text of texts) {
    const khop = chuanHoaNoiDung(text).match(/(?:^|[^A-Z0-9])TT ?([0-9]{6,8})(?![0-9])/);
    if (khop) return `TT${khop[1].padStart(8, '0')}`;
  }
  return null;
}

/**
 * Trích mã **phiếu thu phí sàn** `PT########` từ nội dung chuyển khoản của khách sạn
 * (UC-ADM-PHISAN-01). Cùng cách chuẩn hoá với mã thanh toán của khách để ngân hàng
 * chèn khoảng trắng vẫn đọc được.
 *
 * @param {...unknown} texts
 * @returns {string|null} `PT00000001` hoặc `null`
 */
function timMaPhieuThu(...texts) {
  for (const text of texts) {
    const khop = chuanHoaNoiDung(text).match(/(?:^|[^A-Z0-9])PT ?([0-9]{6,8})(?![0-9])/);
    if (khop) return `PT${khop[1].padStart(8, '0')}`;
  }
  return null;
}

/**
 * Trích mã đơn `HD########` khỏi nội dung chuyển khoản (dùng để đối chiếu chéo).
 *
 * @param {unknown} text
 * @returns {string|null}
 */
function timMaDon(text) {
  const khop = chuanHoaNoiDung(text).match(/(?:^|[^A-Z0-9])HD ?([0-9]{6,8})(?![0-9])/);
  return khop ? `HD${khop[1].padStart(8, '0')}` : null;
}

/**
 * Link ảnh QR chuyển khoản đúng số tiền + nội dung.
 *
 * `bankBin` là mã BIN 6 số (`nganhang.nhg_bin`); thiếu BIN thì không dựng được QR
 * ⇒ trả `null` để nơi gọi báo lỗi cấu hình thay vì hiện ảnh sai ngân hàng.
 *
 * @param {{bankBin?: string|null, accountNumber?: string|null, amount?: number|string,
 *          addInfo?: string, accountName?: string|null}} input
 * @returns {string|null}
 */
function buildQrUrl({ bankBin, accountNumber, amount, addInfo, accountName } = {}) {
  const bin = String(bankBin ?? '').trim();
  const acc = String(accountNumber ?? '').trim();
  if (!/^[0-9]{6}$/.test(bin) || !acc) return null;

  const soTien = Math.round(Number(amount));
  if (!Number.isFinite(soTien) || soTien <= 0) return null;

  const url = new URL(`${QR_IMAGE_BASE}/${bin}-${encodeURIComponent(acc)}-${TEMPLATE}.png`);
  url.searchParams.set('amount', String(soTien));

  const noiDung = chuanHoaNoiDung(addInfo);
  if (noiDung) url.searchParams.set('addInfo', noiDung);

  const chuTaiKhoan = chuanHoaNoiDung(accountName);
  if (chuTaiKhoan) url.searchParams.set('accountName', chuTaiKhoan);

  return url.toString();
}

module.exports = {
  QR_IMAGE_BASE,
  MAX_NOI_DUNG,
  chuanHoaNoiDung,
  timMaThanhToan,
  timMaPhieuThu,
  timMaDon,
  buildQrUrl,
};
