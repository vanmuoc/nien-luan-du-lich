// src/shared/constants/webhook.js
/**
 * Mã kết quả + luật "gửi lại thì xử lý lại" của webhook SePay
 * (UC-KH-THANHTOAN-01 §4, UC-ADM-PHISAN-01 §7).
 *
 * `webhook_sepay_log.whl_sepay_id` là UNIQUE nên mỗi giao dịch chỉ có **một** dòng log.
 * Khi SePay gửi lại **cùng** giao dịch (chủ tài khoản vừa sửa cấu hình, hoặc lần trước
 * rơi vào endpoint không khớp mã), lần sau phải **xử lý lại** trên dòng cũ — nếu bỏ qua
 * thì đơn/phiếu kẹt vĩnh viễn dù tiền đã vào tài khoản.
 *
 * Chỉ bỏ qua khi lần trước đã kết thúc ở trạng thái **cuối**: đã ghi nhận tiền
 * (`THANH_CONG`), đã ghi nhận rồi gửi lại (`TRUNG`), đơn đã huỷ mà tiền vẫn về
 * (`DA_HUY_HOAN_TIEN`), hoặc tiền về muộn đã ghi sổ (`TRA_TRE` — `TT-08`).
 *
 * Hàm thuần, không truy vấn CSDL (BE-SV-01).
 */

/** Mã kết quả ghi vào `webhook_sepay_log.whl_ketqua` (varchar(20) — giữ ≤ 20 ký tự). */
const KET_QUA = {
  THANH_CONG: 'THANH_CONG',
  TRUNG: 'TRUNG',
  KHONG_TIM_THAY: 'KHONG_TIM_THAY',
  SAI_KHACH_SAN: 'SAI_KHACH_SAN',
  SAI_SAN: 'SAI_SAN',
  SAI_TAIKHOAN: 'SAI_TAIKHOAN',
  SAI_SO_TIEN: 'SAI_SO_TIEN',
  THIEU_TIEN: 'THIEU_TIEN',
  DA_HUY_HOAN_TIEN: 'DA_HUY_HOAN_TIEN',
  /** Tiền về khi đơn tạm đã bị xoá/hết hạn: chỉ ghi sổ `TRA_TRE`, không tạo đơn (`TT-08`). */
  TRA_TRE: 'TRA_TRE',
  SAI_CHU_KY: 'SAI_CHU_KY',
  THIEU_CAU_HINH: 'THIEU_CAU_HINH',
  BODY_KHONG_HOP_LE: 'BODY_KHONG_HOP_LE',
  LOI: 'LOI',
};

/** Kết quả **cuối** — gửi lại cùng giao dịch thì không làm gì thêm. */
const KET_QUA_CUOI = new Set([
  KET_QUA.THANH_CONG,
  KET_QUA.TRUNG,
  KET_QUA.DA_HUY_HOAN_TIEN,
  KET_QUA.TRA_TRE,
]);

/**
 * Lần gửi này có phải **xử lý lại** trên dòng log cũ không?
 *
 * - Chưa có dòng log (`null`/rỗng) ⇒ xử lý (bình thường).
 * - Kết quả lần trước chưa thu được tiền ⇒ xử lý lại (SePay gửi lại sau khi sửa cấu hình).
 * - Kết quả cuối ⇒ bỏ qua, giữ nguyên (idempotent).
 *
 * @param {string|null|undefined} ketqua `webhook_sepay_log.whl_ketqua` của lần trước
 * @returns {boolean}
 */
function nenXuLyLai(ketqua) {
  if (!ketqua) return true;
  return !KET_QUA_CUOI.has(String(ketqua));
}

module.exports = { KET_QUA, KET_QUA_CUOI, nenXuLyLai };
