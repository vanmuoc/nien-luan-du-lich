// src/shared/constants/phiSan.js
/**
 * Hằng số cho sổ thu phí sàn (UC-ADM-PHISAN-01 / UC-KS-PHISAN-01).
 *
 * Một nguồn duy nhất để service lập phiếu, service khách sạn trả phí và webhook SePay
 * không lệch nhau:
 * - Phiếu thu mang mã `PT########`; nội dung chuyển khoản `PT… KS…`.
 * - Trạng thái phiếu chỉ có 2 giá trị (`chk_ttps_trangthai`).
 * - Khách sạn có **15 ngày** kể từ lúc khách thanh toán xong đơn để trả phí sàn của đơn
 *   đó (`PHISAN-01`); quá hạn chỉ cảnh báo, không phạt (`PHISAN-08`).
 * - Mã QR tất toán chỉ hiện **15 phút** mỗi lần mở/tạo lại (`PHISAN-13`); hết hạn mã
 *   không chặn nhận tiền, chỉ ẩn ảnh QR để khách sạn bấm “Tạo mã mới”.
 * - Sàn thu phí là **sàn gốc** `ST00000002` (`STMDTL_MAC_DINH`) — đúng sàn đã dùng để
 *   tính % phí khách trả (GIA-01), nên `hdks_phisan` của mọi đơn đều thuộc sàn này.
 */

const PREFIX_PHIEU_THU = 'PT';
const PAD_PHIEU_THU = 8; // thanhtoan_phisan.ttps_ma varchar(10) ⇒ "PT" + 8 chữ số

const TTPS_CHUA_THANH_TOAN = 'CHUA_THANH_TOAN';
const TTPS_DA_THANH_TOAN = 'DA_THANH_TOAN';

/** Số ngày khách sạn được nợ phí sàn sau khi khách thanh toán xong đơn. */
const SO_NGAY_HAN_PHI_SAN = 15;

/** Bộ lọc "Hạn trả" trên danh sách phiếu — dùng chung validator + model. */
const HAN_QUA_HAN = 'QUA_HAN';
const HAN_SAP_DEN_HAN = 'SAP_DEN_HAN';

/** Số ngày được coi là "sắp đến hạn" (bộ lọc + cảnh báo). */
const SO_NGAY_SAP_DEN_HAN = 3;

/**
 * Số **phút** mã QR tất toán còn hiệu lực kể từ lần đầu khách sạn mở phiếu (`PHISAN-13`).
 * Cùng độ dài với hạn giữ chỗ của khách khi đặt phòng (`GIU_CHO_PHUT`) để hai màn giống
 * nhau, nhưng **khác ý nghĩa**: hết hạn mã chỉ ẩn QR, phiếu và tiền vẫn nguyên.
 */
const SO_PHUT_HAN_QR = 15;

module.exports = {
  PREFIX_PHIEU_THU,
  PAD_PHIEU_THU,
  TTPS_CHUA_THANH_TOAN,
  TTPS_DA_THANH_TOAN,
  SO_NGAY_HAN_PHI_SAN,
  HAN_QUA_HAN,
  HAN_SAP_DEN_HAN,
  SO_NGAY_SAP_DEN_HAN,
  SO_PHUT_HAN_QR,
};
