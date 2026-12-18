// src/services/shared/webhookSepayService.js
const db = require('../../config/db');
const ThanhToanModel = require('../../models/shared/thanhToanModel');
const LanThanhToanModel = require('../../models/shared/lanThanhToanModel');
const PhieuThuPhiSanModel = require('../../models/shared/phieuThuPhiSanModel');
const TaiKhoanNhanTienService = require('../khachsan/taiKhoanNhanTienService');
const TaiKhoanNhanTienSanService = require('../san/taiKhoanNhanTienSanService');
const { verifySignature } = require('../../shared/utils/sepaySignature');
const { timMaThanhToan, timMaPhieuThu } = require('../../shared/utils/vietqr');
const {
  PTTT_CHUYEN_KHOAN,
  TT_CHUA_THANH_TOAN,
  TT_DA_THANH_TOAN,
  LTT_DANG_GIU,
  LTT_DA_THANH_TOAN,
  LTT_TRA_TRE,
  LTT_DA_HOAN_TIEN,
  LTT_BO_QUA,
} = require('../../shared/constants/thanhToan');
const { TTPS_CHUA_THANH_TOAN } = require('../../shared/constants/phiSan');
const { KET_QUA, nenXuLyLai } = require('../../shared/constants/webhook');

/**
 * Nhận webhook chuyển khoản của SePay và tự cập nhật trạng thái đã thanh toán
 * (UC-KH-THANHTOAN-01 §4, §7.21 `TT-07..TT-11`, UC-ADM-PHISAN-01 §7).
 *
 * Hai loại chủ tài khoản dùng chung một luồng xác thực:
 * - `ks` — khách trả tiền đơn phòng cho **khách sạn** (mã `TT########`), và cả **phí sàn**
 *   (`PT########`) khi sàn dùng chung tài khoản nhận tiền với khách sạn.
 * - `stmdt` — khách sạn trả **phí sàn** cho sàn có tài khoản riêng (mã `PT########`).
 *
 * Nguyên tắc:
 * - **Idempotent**: mỗi `id` giao dịch của SePay ghi 1 dòng `webhook_sepay_log`
 *   (`whl_sepay_id` UNIQUE) nên gửi lại không cộng tiền lần hai. Ngoại lệ có chủ đích:
 *   lần trước **chưa thu được tiền** (`KHONG_TIM_THAY`, `THIEU_TIEN`, `SAI_TAIKHOAN`…)
 *   thì lần gửi sau **xử lý lại** trên dòng cũ — nhờ vậy sửa cấu hình/xong URL rồi gửi
 *   lại là đơn/phiếu tự tất toán (`nenXuLyLai`).
 * - **Không tin payload**: mã phải khớp một dòng trong CSDL, đúng chủ tài khoản trên URL,
 *   đúng số tài khoản nhận, và đủ tiền mới ghi nhận.
 * - **Không hồi sinh đơn tạm**: tiền về sau 2 phút giữ chỗ chỉ ghi sổ `TRA_TRE`
 *   (`TT-08`), khách sạn xử lý ở tab Chuyển tiền trễ.
 * - **Luôn trả 200 + `{ success: true }`** cho các trường hợp đã xử lý/không xử lý được
 *   (sai mã, thiếu tiền, trùng) để SePay ngừng gửi lại; chỉ trả `401` khi chữ ký sai và
 *   `500` khi lỗi hệ thống (để SePay gửi lại).
 */

/** Số nguyên dương an toàn từ payload; `null` khi thiếu/sai. */
function soNguyen(value) {
  const so = Number(value);
  return Number.isFinite(so) && so > 0 ? Math.trunc(so) : null;
}

/** `850000` ⇒ `850.000đ` (ghi chú hệ thống cho khách sạn đọc). */
function formatTien(value) {
  const so = Number(value) || 0;
  return `${so.toLocaleString('vi-VN')}đ`;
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
 * Đơn tạm còn tồn tại nhưng **không** được thanh toán (hết hạn / sổ đã đóng): trả tồn
 * phòng + dịch vụ rồi xoá cứng đơn — cùng việc mà sweep làm (`TT-05`, `TT-08`).
 *
 * Không làm bước này thì lần giữ chỗ lỡ hạn sẽ treo tồn vĩnh viễn: dòng sổ vừa sang
 * `TRA_TRE` nên sweep (`DANG_GIU` + quá hạn) không còn nhìn thấy nó nữa.
 *
 * @returns {Promise<boolean>} `true` nếu có đơn bị xoá
 */
async function donDonTamNeuCon(client, hdksMa) {
  const don = await ThanhToanModel.khoaDonTheoMa(client, hdksMa);
  if (!don || don.hdks_trangthai_tt !== TT_CHUA_THANH_TOAN) return false;

  await ThanhToanModel.hoanTonPhong(client, hdksMa);
  await ThanhToanModel.hoanTonDichVu(client, hdksMa);
  await ThanhToanModel.xoaDonTam(client, hdksMa);
  return true;
}

/**
 * Tiền về muộn (`TT-08`, `TT-11`): sổ sang `TRA_TRE`, giữ nguyên đơn tạm (không có) và
 * không đụng tồn phòng. Ghi chú **nối thêm** để lần chuyển thứ hai vẫn đọc được lần đầu.
 */
async function ghiTienTre(client, { so, sepayId, soTien, lyDo }) {
  await LanThanhToanModel.ghiTienVe(client, {
    lttMa: so.ltt_ma,
    trangThai: LTT_TRA_TRE,
    sepayId,
    soTienNhan: soTien,
  });
  await LanThanhToanModel.themGhiChu(client, {
    lttMa: so.ltt_ma,
    ghiChu: `Hệ thống: nhận ${formatTien(soTien)} lúc ${new Date().toLocaleString('vi-VN')} — ${lyDo}`,
  });

  if (so.hdks_ma) await donDonTamNeuCon(client, so.hdks_ma);

  return KET_QUA.TRA_TRE;
}

/**
 * Xử lý giao dịch của **khách trả tiền đơn phòng** trong transaction của webhook.
 *
 * Thứ tự khoá: **sổ trước, đơn sau** — cùng thứ tự với sweep (`TT-05`) nên hai luồng
 * không deadlock.
 *
 * @returns {Promise<string>} mã kết quả
 */
async function xuLyDonKhach(client, { ksMa, payload }) {
  const noiDung = payload?.content ?? payload?.description ?? '';
  const maGiaoDich = payload?.code ?? payload?.referenceCode ?? '';
  const ttMa = timMaThanhToan(noiDung, maGiaoDich, payload?.referenceCode, payload?.description);

  // Không có mã `TT…`: có thể đây là khách sạn trả **phí sàn** (`PT…`) vào cùng tài khoản.
  if (!ttMa) {
    const ketQuaPhiSan = await xuLyPhieuThuChungTaiKhoan(client, { payload });
    return ketQuaPhiSan ?? KET_QUA.KHONG_TIM_THAY;
  }

  const so = await LanThanhToanModel.khoaTheoMa(client, ttMa);
  if (!so) return KET_QUA.KHONG_TIM_THAY;
  if (so.ks_ma !== ksMa) return KET_QUA.SAI_KHACH_SAN;

  const soTaiKhoan = String(payload?.accountNumber ?? '').trim();
  if (soTaiKhoan && soTaiKhoan !== String(so.ltt_sotaikhoan).trim()) {
    return KET_QUA.SAI_TAIKHOAN;
  }

  const soTien = Number(payload?.transferAmount);
  if (!Number.isFinite(soTien) || soTien <= 0) return KET_QUA.SAI_SO_TIEN;
  if (soTien + 0.01 < Number(so.ltt_sotien)) return KET_QUA.THIEU_TIEN;

  const sepayId =
    soNguyen(payload?.id) ?? (String(payload?.referenceCode ?? '').slice(0, 50) || null);

  // Gửi lại cùng giao dịch (hoặc giao dịch thứ hai của đơn đã trả) ⇒ không cộng tiền.
  if (so.ltt_trangthai === LTT_DA_THANH_TOAN) return KET_QUA.TRUNG;
  if (sepayId && so.ltt_sepay_id !== null && String(so.ltt_sepay_id) === String(sepayId)) {
    return KET_QUA.TRUNG;
  }

  // Khách sạn đã xử lý xong một khoản trễ mà tiền lại về tiếp (`TT-11`): mở lại để xử lý.
  if (so.ltt_trangthai === LTT_DA_HOAN_TIEN || so.ltt_trangthai === LTT_BO_QUA) {
    return ghiTienTre(client, {
      so,
      sepayId,
      soTien,
      lyDo: 'giao dịch mới sau khi khách sạn đã xử lý',
    });
  }

  if (so.ltt_trangthai !== LTT_DANG_GIU) {
    return ghiTienTre(client, { so, sepayId, soTien, lyDo: 'phiên giữ chỗ đã đóng' });
  }
  if (!so.con_han) {
    return ghiTienTre(client, { so, sepayId, soTien, lyDo: 'quá 2 phút giữ chỗ' });
  }
  if (!so.hdks_ma) {
    return ghiTienTre(client, { so, sepayId, soTien, lyDo: 'đơn tạm đã bị xoá' });
  }

  const don = await ThanhToanModel.khoaDonTheoMa(client, so.hdks_ma);
  if (!don || don.hdks_trangthai_tt !== TT_CHUA_THANH_TOAN) {
    return ghiTienTre(client, { so, sepayId, soTien, lyDo: 'đơn không còn chờ thanh toán' });
  }

  await ThanhToanModel.capNhatDaThanhToan(client, {
    ttMa,
    maGiaodich: String(payload?.id ?? payload?.referenceCode ?? '').slice(0, 50) || null,
    raw: payload,
  });
  await LanThanhToanModel.ghiTienVe(client, {
    lttMa: ttMa,
    trangThai: LTT_DA_THANH_TOAN,
    sepayId,
    soTienNhan: soTien,
  });
  await ThanhToanModel.capNhatDonDaThanhToan(client, {
    hdksMa: so.hdks_ma,
    ptttMa: PTTT_CHUYEN_KHOAN,
  });

  return KET_QUA.THANH_CONG;
}

/**
 * Giao dịch vào tài khoản **khách sạn** nhưng nội dung là `PT########` — khách sạn trả
 * **phí sàn** (UC-ADM-PHISAN-01 §7).
 *
 * Vì sao cần nhánh này: khi sàn và khách sạn dùng **chung một tài khoản nhận tiền**
 * (dữ liệu dev: cả `KS0000001` và `ST00000002` đều là `0798239093`) thì SePay chỉ có
 * **một** webhook cho cả tiền khách trả đơn và phí sàn khách sạn trả. Nếu chỉ nhận `TT…`
 * ở đây, giao dịch phí sàn rơi vào `KHONG_TIM_THAY` và phiếu không bao giờ tất toán.
 *
 * Bằng chứng để ghi nhận (không tin nội dung suông): tiền vào **đúng số tài khoản đã in
 * trên phiếu** (snapshot `ttps_sotaikhoan`) và **đủ** `ttps_sotien`; phiếu đã thanh toán
 * thì trả `TRUNG` (không cộng hai lần).
 *
 * @returns {Promise<string|null>} `null` khi nội dung không chứa `PT…` (để nơi gọi trả
 *   `KHONG_TIM_THAY`), ngược lại là mã kết quả
 */
async function xuLyPhieuThuChungTaiKhoan(client, { payload }) {
  const noiDung = payload?.content ?? payload?.description ?? '';
  const maGiaoDich = payload?.code ?? payload?.referenceCode ?? '';
  const ttpsMa = timMaPhieuThu(noiDung, maGiaoDich, payload?.referenceCode, payload?.description);

  if (!ttpsMa) return null;

  const phieu = await PhieuThuPhiSanModel.khoaTheoMa(client, ttpsMa);
  if (!phieu) return KET_QUA.KHONG_TIM_THAY;

  const soTaiKhoan = String(payload?.accountNumber ?? '').trim();
  if (!soTaiKhoan || !phieu.ttps_sotaikhoan) return KET_QUA.THIEU_CAU_HINH;
  if (soTaiKhoan !== String(phieu.ttps_sotaikhoan).trim()) return KET_QUA.SAI_TAIKHOAN;

  const soTien = Number(payload?.transferAmount);
  if (!Number.isFinite(soTien) || soTien <= 0) return KET_QUA.SAI_SO_TIEN;
  if (soTien + 0.01 < Number(phieu.ttps_sotien)) return KET_QUA.THIEU_TIEN;

  if (phieu.ttps_trangthai !== TTPS_CHUA_THANH_TOAN) return KET_QUA.TRUNG;

  await PhieuThuPhiSanModel.capNhatDaThanhToan(client, {
    ttpsMa,
    maGiaodich:
      String(payload?.id ?? payload?.referenceCode ?? '').slice(0, 50) || null,
    raw: payload,
  });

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
    if (error?.code !== '23505') throw error;

    // Giao dịch đã có dòng log: chỉ bỏ qua khi lần trước đã xử lý xong; còn lại xử lý lại
    // trên **dòng cũ** (SePay gửi lại sau khi sửa cấu hình/xong URL — `nenXuLyLai`).
    const daCo = await ThanhToanModel.getLogTheoSePayId(db, sepayId);
    if (!daCo || !nenXuLyLai(daCo.whl_ketqua)) return { status: 200, body: { success: true } };
    whlId = daCo.whl_id;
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
