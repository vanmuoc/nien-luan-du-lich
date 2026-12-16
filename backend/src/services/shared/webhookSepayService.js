// src/services/shared/webhookSepayService.js
const db = require('../../config/db');
const ThanhToanModel = require('../../models/shared/thanhToanModel');
const TaiKhoanNhanTienService = require('../khachsan/taiKhoanNhanTienService');
const { verifySignature } = require('../../shared/utils/sepaySignature');
const { timMaThanhToan } = require('../../shared/utils/vietqr');
const { PTTT_CHUYEN_KHOAN, TTD_DA_HUY } = require('../../shared/constants/thanhToan');

/**
 * Nhận webhook chuyển khoản của SePay và tự cập nhật trạng thái đã thanh toán
 * (UC-KH-THANHTOAN-01 §4).
 *
 * Nguyên tắc:
 * - **Idempotent**: mỗi `id` giao dịch của SePay ghi 1 dòng `webhook_sepay_log`
 *   (`whl_sepay_id` UNIQUE) nên gửi lại không cộng tiền lần hai.
 * - **Không tin payload**: mã thanh toán phải khớp một dòng `thanhtoan_hdks`, đúng
 *   `ks_ma` trên URL, đúng số tài khoản nhận, và đủ tiền mới ghi nhận.
 * - **Luôn trả 200 + `{ success: true }`** cho các trường hợp đã xử lý/không xử lý được
 *   (sai mã, thiếu tiền, trùng) để SePay ngừng gửi lại; chỉ trả `401` khi chữ ký sai và
 *   `500` khi lỗi hệ thống (để SePay gửi lại).
 */

/** Mã kết quả ghi vào `webhook_sepay_log.whl_ketqua` (varchar(20) — giữ ≤ 20 ký tự). */
const KET_QUA = {
  THANH_CONG: 'THANH_CONG',
  TRUNG: 'TRUNG',
  KHONG_TIM_THAY: 'KHONG_TIM_THAY',
  SAI_KHACH_SAN: 'SAI_KHACH_SAN',
  SAI_TAIKHOAN: 'SAI_TAIKHOAN',
  SAI_SO_TIEN: 'SAI_SO_TIEN',
  THIEU_TIEN: 'THIEU_TIEN',
  DA_HUY_HOAN_TIEN: 'DA_HUY_HOAN_TIEN',
  SAI_CHU_KY: 'SAI_CHU_KY',
  THIEU_CAU_HINH: 'THIEU_CAU_HINH',
  BODY_KHONG_HOP_LE: 'BODY_KHONG_HOP_LE',
  LOI: 'LOI',
};

/** Số nguyên dương an toàn từ payload; `null` khi thiếu/sai. */
function soNguyen(value) {
  const so = Number(value);
  return Number.isFinite(so) && so > 0 ? Math.trunc(so) : null;
}

/** Ghi nhật ký webhook (dùng pool riêng, không phụ thuộc transaction xử lý). */
async function ghiLog({ ksMa, nhgMa, sepayId, noiDung, soTien, ketQua, body }) {
  const row = await ThanhToanModel.insertLog(db, {
    whl_sepay_id: sepayId,
    whl_ks_ma: ksMa,
    whl_nhg_ma: nhgMa,
    whl_noidung: noiDung,
    whl_sotien: soTien,
    whl_ketqua: ketQua,
    whl_body: body,
  });
  return row.whl_id;
}

/**
 * Xử lý một giao dịch trong transaction của webhook.
 *
 * @returns {Promise<string>} mã kết quả
 */
async function xuLyGiaoDich(client, { ksMa, payload }) {
  const noiDung = payload?.content ?? payload?.description ?? '';
  const maGiaoDich = payload?.code ?? payload?.referenceCode ?? '';
  const ttMa = timMaThanhToan(noiDung, maGiaoDich, payload?.referenceCode, payload?.description);

  if (!ttMa) return KET_QUA.KHONG_TIM_THAY;

  const thanhToan = await ThanhToanModel.khoaTheoMa(client, ttMa);
  if (!thanhToan) return KET_QUA.KHONG_TIM_THAY;
  if (thanhToan.ks_ma !== ksMa) return KET_QUA.SAI_KHACH_SAN;

  const soTaiKhoan = String(payload?.accountNumber ?? '').trim();
  if (soTaiKhoan && soTaiKhoan !== String(thanhToan.tt_sotaikhoan).trim()) {
    return KET_QUA.SAI_TAIKHOAN;
  }

  const soTien = Number(payload?.transferAmount);
  if (!Number.isFinite(soTien) || soTien <= 0) return KET_QUA.SAI_SO_TIEN;
  if (soTien + 0.01 < Number(thanhToan.tt_sotien)) return KET_QUA.THIEU_TIEN;

  if (thanhToan.tt_trangthai === 'DA_THANH_TOAN') return KET_QUA.TRUNG;

  await ThanhToanModel.capNhatDaThanhToan(client, {
    ttMa,
    maGiaodich: String(payload?.id ?? payload?.referenceCode ?? '').slice(0, 50) || null,
    raw: payload,
  });
  await ThanhToanModel.capNhatDonDaThanhToan(client, {
    hdksMa: thanhToan.hdks_ma,
    ptttMa: PTTT_CHUYEN_KHOAN,
  });

  // Tiền về sau khi đơn đã bị huỷ do quá hạn: vẫn ghi nhận đã thu, không hồi sinh đơn.
  const trangThai = await ThanhToanModel.getTrangThaiHienTai(client, thanhToan.hdks_ma);
  if (trangThai?.ttd_ma === TTD_DA_HUY) return KET_QUA.DA_HUY_HOAN_TIEN;

  return KET_QUA.THANH_CONG;
}

const WebhookSepayService = {
  KET_QUA,

  /**
   * @param {{ksMa:string, nhgMa:string, rawBody:Buffer|string,
   *          headers:Record<string,string|undefined>}} input
   * @returns {Promise<{status:number, body:object}>}
   */
  nhanWebhook: async ({ ksMa, nhgMa, rawBody, headers = {} }) => {
    const rawText = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody ?? '');

    let payload = null;
    try {
      payload = rawText ? JSON.parse(rawText) : null;
    } catch {
      payload = null;
    }

    const bodyLog =
      payload && typeof payload === 'object'
        ? payload
        : { raw: rawText.slice(0, 2000) };

    const secret = await TaiKhoanNhanTienService.getSecretForWebhook(ksMa, nhgMa);
    if (!secret) {
      await ghiLog({
        ksMa,
        nhgMa,
        sepayId: null,
        noiDung: payload?.content ?? null,
        soTien: Number(payload?.transferAmount) || null,
        ketQua: KET_QUA.THIEU_CAU_HINH,
        body: bodyLog,
      });
      // Cấu hình thiếu là lỗi phía khách sạn ⇒ gửi lại cũng không giải quyết được.
      return { status: 200, body: { success: true } };
    }

    const chuKy = verifySignature({
      secret,
      signature: headers['x-sepay-signature'],
      timestamp: headers['x-sepay-timestamp'],
      rawBody: Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawText, 'utf8'),
    });

    if (!chuKy.ok) {
      // `whl_sepay_id = null`: không để request giả chiếm mất id thật của SePay.
      await ghiLog({
        ksMa,
        nhgMa,
        sepayId: null,
        noiDung: payload?.content ?? null,
        soTien: Number(payload?.transferAmount) || null,
        ketQua: KET_QUA.SAI_CHU_KY,
        body: bodyLog,
      });
      return { status: 401, body: { success: false, message: 'Chữ ký webhook không hợp lệ' } };
    }

    if (!payload || typeof payload !== 'object') {
      await ghiLog({
        ksMa,
        nhgMa,
        sepayId: null,
        noiDung: null,
        soTien: null,
        ketQua: KET_QUA.BODY_KHONG_HOP_LE,
        body: bodyLog,
      });
      return { status: 200, body: { success: true } };
    }

    const sepayId = soNguyen(payload.id);
    let whlId;

    try {
      whlId = await ghiLog({
        ksMa,
        nhgMa,
        sepayId,
        noiDung: payload.content ?? null,
        soTien: Number(payload.transferAmount) || null,
        ketQua: KET_QUA.TRUNG,
        body: payload,
      });
    } catch (error) {
      // `whl_sepay_id` UNIQUE: giao dịch đã được xử lý ở lần gửi trước.
      if (error?.code === '23505') return { status: 200, body: { success: true } };
      throw error;
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const ketQua = await xuLyGiaoDich(client, { ksMa, payload });
      await ThanhToanModel.capNhatKetQuaLog(client, { whlId, ketqua: ketQua });

      await client.query('COMMIT');
      return { status: 200, body: { success: true } };
    } catch (error) {
      await client.query('ROLLBACK');

      // Trả khoá chống trùng để lần gửi lại của SePay còn xử lý được.
      await ThanhToanModel.capNhatKetQuaLog(db, { whlId, ketqua: KET_QUA.LOI });
      await ThanhToanModel.boKhoaChongTrung(db, whlId);

      throw error;
    } finally {
      client.release();
    }
  },
};

module.exports = WebhookSepayService;
