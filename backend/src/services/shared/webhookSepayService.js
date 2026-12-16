// src/services/shared/webhookSepayService.js
const db = require('../../config/db');
const ThanhToanModel = require('../../models/shared/thanhToanModel');
const PhieuThuPhiSanModel = require('../../models/shared/phieuThuPhiSanModel');
const TaiKhoanNhanTienService = require('../khachsan/taiKhoanNhanTienService');
const TaiKhoanNhanTienSanService = require('../san/taiKhoanNhanTienSanService');
const { verifySignature } = require('../../shared/utils/sepaySignature');
const { timMaThanhToan, timMaPhieuThu } = require('../../shared/utils/vietqr');
const { PTTT_CHUYEN_KHOAN, TTD_DA_HUY } = require('../../shared/constants/thanhToan');
const { TTPS_CHUA_THANH_TOAN } = require('../../shared/constants/phiSan');

/**
 * Nhận webhook chuyển khoản của SePay và tự cập nhật trạng thái đã thanh toán
 * (UC-KH-THANHTOAN-01 §4, UC-ADM-PHISAN-01 §7).
 *
 * Hai loại chủ tài khoản dùng chung một luồng xác thực:
 * - `ks` — khách trả tiền đơn phòng cho **khách sạn** (mã `TT########`).
 * - `stmdt` — khách sạn trả **phí sàn** cho sàn (mã `PT########`).
 *
 * Nguyên tắc:
 * - **Idempotent**: mỗi `id` giao dịch của SePay ghi 1 dòng `webhook_sepay_log`
 *   (`whl_sepay_id` UNIQUE) nên gửi lại không cộng tiền lần hai.
 * - **Không tin payload**: mã phải khớp một dòng trong CSDL, đúng chủ tài khoản trên URL,
 *   đúng số tài khoản nhận, và đủ tiền mới ghi nhận.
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
  SAI_SAN: 'SAI_SAN',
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
async function ghiLog({ ksMa = null, stmdtlMa = null, nhgMa, sepayId, noiDung, soTien, ketQua, body }) {
  const row = await ThanhToanModel.insertLog(db, {
    whl_sepay_id: sepayId,
    whl_ks_ma: ksMa,
    whl_stmdtl_ma: stmdtlMa,
    whl_nhg_ma: nhgMa,
    whl_noidung: noiDung,
    whl_sotien: soTien,
    whl_ketqua: ketQua,
    whl_body: body,
  });
  return row.whl_id;
}

/**
 * Xử lý giao dịch của **khách trả tiền đơn phòng** trong transaction của webhook.
 *
 * @returns {Promise<string>} mã kết quả
 */
async function xuLyDonKhach(client, { ksMa, payload }) {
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

/**
 * Xử lý giao dịch **khách sạn trả phí sàn** (`PT########`).
 *
 * Thiếu tiền ⇒ giữ `CHUA_THANH_TOAN` + log `THIEU_TIEN` (không ghi nhận một phần).
 * Chuyển thừa ⇒ ghi nhận đã thanh toán (không hoàn lại tự động).
 */
async function xuLyPhieuThuSan(client, { stmdtlMa, payload }) {
  const noiDung = payload?.content ?? payload?.description ?? '';
  const maGiaoDich = payload?.code ?? payload?.referenceCode ?? '';
  const ttpsMa = timMaPhieuThu(noiDung, maGiaoDich, payload?.referenceCode, payload?.description);

  if (!ttpsMa) return KET_QUA.KHONG_TIM_THAY;

  const phieu = await PhieuThuPhiSanModel.khoaTheoMa(client, ttpsMa);
  if (!phieu) return KET_QUA.KHONG_TIM_THAY;
  if (phieu.stmdtl_ma !== stmdtlMa) return KET_QUA.SAI_SAN;

  const soTaiKhoan = String(payload?.accountNumber ?? '').trim();
  if (
    soTaiKhoan &&
    phieu.ttps_sotaikhoan &&
    soTaiKhoan !== String(phieu.ttps_sotaikhoan).trim()
  ) {
    return KET_QUA.SAI_TAIKHOAN;
  }

  const soTien = Number(payload?.transferAmount);
  if (!Number.isFinite(soTien) || soTien <= 0) return KET_QUA.SAI_SO_TIEN;
  if (soTien + 0.01 < Number(phieu.ttps_sotien)) return KET_QUA.THIEU_TIEN;

  if (phieu.ttps_trangthai !== TTPS_CHUA_THANH_TOAN) return KET_QUA.TRUNG;

  await PhieuThuPhiSanModel.capNhatDaThanhToan(client, {
    ttpsMa,
    maGiaodich: String(payload?.id ?? payload?.referenceCode ?? '').slice(0, 50) || null,
    raw: payload,
  });

  return KET_QUA.THANH_CONG;
}

/**
 * Luồng chung: đọc body thô → tra secret → kiểm HMAC → chống trùng → xử lý.
 *
 * @param {{ksMa?:string, stmdtlMa?:string, nhgMa:string, rawBody:Buffer|string,
 *   headers:Record<string,string|undefined>,
 *   laySecret:()=>Promise<string|null>,
 *   xuLy:(client:object, payload:object)=>Promise<string>}} input
 * @returns {Promise<{status:number, body:object}>}
 */
async function nhanWebhookChung({
  ksMa = null,
  stmdtlMa = null,
  nhgMa,
  rawBody,
  headers = {},
  laySecret,
  xuLy,
}) {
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

  const chung = { ksMa, stmdtlMa, nhgMa };

  const secret = await laySecret();
  if (!secret) {
    await ghiLog({
      ...chung,
      sepayId: null,
      noiDung: payload?.content ?? null,
      soTien: Number(payload?.transferAmount) || null,
      ketQua: KET_QUA.THIEU_CAU_HINH,
      body: bodyLog,
    });
    // Cấu hình thiếu là lỗi phía chủ tài khoản ⇒ gửi lại cũng không giải quyết được.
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
      ...chung,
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
      ...chung,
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
      ...chung,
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

    const ketQua = await xuLy(client, payload);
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
}

const WebhookSepayService = {
  KET_QUA,

  /** POST /api/webhook/sepay/ks/:ksMa/:nhgMa — khách trả tiền đơn phòng. */
  nhanWebhook: async ({ ksMa, nhgMa, rawBody, headers = {} }) =>
    nhanWebhookChung({
      ksMa,
      nhgMa,
      rawBody,
      headers,
      laySecret: () => TaiKhoanNhanTienService.getSecretForWebhook(ksMa, nhgMa),
      xuLy: (client, payload) => xuLyDonKhach(client, { ksMa, payload }),
    }),

  /** POST /api/webhook/sepay/stmdt/:stmdtlMa/:nhgMa — khách sạn trả phí sàn. */
  nhanWebhookPhiSan: async ({ stmdtlMa, nhgMa, rawBody, headers = {} }) =>
    nhanWebhookChung({
      stmdtlMa,
      nhgMa,
      rawBody,
      headers,
      laySecret: () => TaiKhoanNhanTienSanService.getSecretForWebhook(stmdtlMa, nhgMa),
      xuLy: (client, payload) => xuLyPhieuThuSan(client, { stmdtlMa, payload }),
    }),
};

module.exports = WebhookSepayService;
