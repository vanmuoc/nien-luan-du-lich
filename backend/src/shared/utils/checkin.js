// src/shared/utils/checkin.js
/**
 * Hàm thuần cho màn "Lễ tân - nhận phòng" (UC-KS-CHECKIN-01, §7.19).
 *
 * - `mocKhungGio`: đổi (ngày, giờ vào, giờ ra) của một khung giờ thành hai mốc thời gian
 *   thật, xử lý khung **qua đêm** (giờ ra <= giờ vào ⇒ giờ ra thuộc ngày kế tiếp - TON-08).
 * - `chongNhau`: giao giờ **nửa mở** `[bắt đầu, kết thúc)`; chạm mép không tính trùng.
 * - `canhBaoThoiGian`: số phút sớm/trễ so với giờ server (CI-07) - chỉ để hiển thị.
 * - `gomPhongVatLy`: gom dòng `phong_da_dat` (kèm nhận/trả phòng và khách lưu trú) thành
 *   từng suất cho chi tiết đơn.
 *
 * Trạng thái suất (`TRANG_THAI_SUAT`) **không** tính ở đây mà tính trong SQL
 * (`checkinKSModel`) để lọc/phân trang/sắp xếp phía server cùng một nguồn (CI-06).
 * Không truy vấn, không đọc `req/res` (BE-SV-01).
 */

const { CI_QUA_GIO_PHUT } = require('../constants/checkin');

/** Tách `YYYY-MM-DD` + `HH:MM` thành `Date` giờ địa phương; sai ⇒ `null`. */
function docMoc(ngay, gio) {
  const khopNgay = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(ngay || ''));
  const khopGio = /^(\d{2}):(\d{2})/.exec(String(gio || ''));
  if (!khopNgay || !khopGio) return null;

  const gioSo = Number(khopGio[1]);
  const phutSo = Number(khopGio[2]);
  if (gioSo > 23 || phutSo > 59) return null;

  const date = new Date(
    Number(khopNgay[1]),
    Number(khopNgay[2]) - 1,
    Number(khopNgay[3]),
    Number(khopGio[1]),
    Number(khopGio[2]),
    0,
    0
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Hai mốc của một khung giờ trong một ngày.
 *
 * @param {string} ngay `YYYY-MM-DD` (ngày **nhận** của khung giờ)
 * @param {string} gioVao `HH:MM` (`kg_checkin`)
 * @param {string} gioRa `HH:MM` (`kg_checkout`)
 * @returns {{batDau:Date, ketThuc:Date, quaDem:boolean}|null} `null` khi thiếu/sai giờ
 */
function mocKhungGio(ngay, gioVao, gioRa) {
  const batDau = docMoc(ngay, gioVao);
  const ketThuc = docMoc(ngay, gioRa);
  if (!batDau || !ketThuc) return null;

  const quaDem = String(gioRa) <= String(gioVao);
  if (quaDem) ketThuc.setDate(ketThuc.getDate() + 1);

  return { batDau, ketThuc, quaDem };
}

/**
 * Hai khoảng thời gian có chồng nhau không - nửa mở `[bắt đầu, kết thúc)` (TON-08).
 * Thiếu một đầu mút ⇒ không kết luận trùng.
 *
 * @param {{batDau:Date, ketThuc:Date}|null} a
 * @param {{batDau:Date, ketThuc:Date}|null} b
 * @returns {boolean}
 */
function chongNhau(a, b) {
  if (!a?.batDau || !a?.ketThuc || !b?.batDau || !b?.ketThuc) return false;
  return a.batDau < b.ketThuc && b.batDau < a.ketThuc;
}

/**
 * Số phút sớm/trễ của một suất so với giờ server.
 *
 * `qua_gio` chỉ có giá trị khi **đã quá** ngưỡng `CI_QUA_GIO_PHUT` phút; sớm hơn ngưỡng thì
 * `0` (đúng giờ, không cảnh báo).
 *
 * @param {{batDau?:Date|string|null, bayGio?:Date, phutQuaGio?:number}} input
 * @returns {{som_gio:number|null, qua_gio:number|null}}
 */
function canhBaoThoiGian({ batDau = null, bayGio = new Date(), phutQuaGio = CI_QUA_GIO_PHUT } = {}) {
  const moc = batDau instanceof Date ? batDau : new Date(batDau);
  if (!batDau || Number.isNaN(moc.getTime())) return { som_gio: null, qua_gio: null };

  const lechPhut = Math.floor((moc.getTime() - bayGio.getTime()) / 60000);
  if (lechPhut > 0) return { som_gio: lechPhut, qua_gio: null };

  const tre = -lechPhut;
  return { som_gio: null, qua_gio: tre > phutQuaGio ? tre : null };
}

/**
 * Một dòng `checkin_khach` → payload FE (CI-21, CI-23).
 * Dùng chung cho chi tiết đơn, chi tiết ô tra cứu và phản hồi sau khi lưu khách.
 *
 * @param {object} row dòng đã đọc từ `checkin_khach` (ngày sinh dạng `YYYY-MM-DD`)
 */
function toKhachItem(row = {}) {
  return {
    stt: Number(row.ckk_stt) || 0,
    ho_ten: row.ckk_hoten ?? '',
    loai_giay_to: row.ckk_loaigiayto ?? 'CCCD',
    so_giay_to: row.ckk_sogiayto ?? '',
    ngay_sinh: row.ckk_ngaysinh ?? null,
    gioi_tinh: row.ckk_gioitinh ?? '',
    quoc_tich: row.ckk_quoctich ?? '',
    que_quan: row.ckk_quequan ?? '',
    thuong_tru: row.ckk_thuongtru ?? '',
  };
}

/**
 * Gom dòng `phong_da_dat` của một đơn thành mảng **suất phòng** (mỗi suất = 1 phòng vật lý
 * giữ nguyên cho mọi ngày/khung giờ - TON-04), kèm nhận phòng, trả phòng và khách lưu trú
 * nếu đã có.
 *
 * @param {Array<object>} rows dòng đã sắp theo `pdd_donvi, pdd_ngay, kg_checkin`
 * @param {Array<object>} khachRows dòng `checkin_khach` của đơn (có thể rỗng)
 * @returns {Array<{don_vi:number, phong_ma:string, phong_so:string|null, phong_ten:string|null,
 *   phong_succhua:number|null, khung_gio:Array<object>, checkin:object|null,
 *   checkout:object|null, khach:Array<object>}>}
 */
function gomPhongVatLy(rows = [], khachRows = []) {
  const theoSuat = new Map();

  for (const row of rows) {
    if (row.pdd_donvi === null || row.pdd_donvi === undefined || row.pdd_donvi === '') {
      continue;
    }
    const donVi = Number(row.pdd_donvi);
    if (!Number.isInteger(donVi) || donVi < 1) continue;

    if (!theoSuat.has(donVi)) {
      theoSuat.set(donVi, {
        don_vi: donVi,
        phong_ma: row.phong_ma,
        phong_so: row.phong_so ?? null,
        phong_ten: row.ban_ten ?? row.phong_ten ?? null,
        phong_succhua: row.phong_succhua === null || row.phong_succhua === undefined
          ? null
          : Number(row.phong_succhua),
        khung_gio: [],
        checkin: null,
        checkout: null,
        khach: [],
      });
    }

    const suat = theoSuat.get(donVi);
    suat.khung_gio.push({
      kg_ma: row.kg_ma,
      kg_ten: row.kg_ten,
      ngay: row.ngay,
      gio_vao: row.gio_vao,
      gio_ra: row.gio_ra,
      qua_dem: row.qua_dem === true,
    });

    if (row.cki_luc) {
      suat.checkin = {
        luc: row.cki_luc,
        so_khach: Number(row.cki_so_khach) || 0,
        ghi_chu: row.cki_ghi_chu ?? null,
      };
    }

    // Trả phòng ghi trên **cùng dòng** nhận phòng (CI-13), nên chỉ có khi đã có `cko_luc`.
    if (row.cko_luc) {
      suat.checkout = {
        luc: row.cko_luc,
        ghi_chu: row.cko_ghi_chu ?? null,
      };
    }
  }

  // Khách lưu trú gắn theo suất, giữ thứ tự `ckk_stt` do SQL đã sắp (CI-21).
  for (const row of khachRows) {
    const donVi = Number(row.pdd_donvi);
    if (!Number.isInteger(donVi) || donVi < 1) continue;
    const suat = theoSuat.get(donVi);
    if (suat) suat.khach.push(toKhachItem(row));
  }

  return [...theoSuat.values()];
}

module.exports = { mocKhungGio, chongNhau, canhBaoThoiGian, toKhachItem, gomPhongVatLy };
