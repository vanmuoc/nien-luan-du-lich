// src/shared/utils/lichGiaCongKhai.js
const { formatDateOnly, nextDateOnly } = require('./dateOnly');

/** Mốc mở hai đầu cho dòng giá không khai báo ngày bắt đầu / kết thúc. */
const MIN_DATE = '0000-01-01';
const MAX_DATE = '9999-12-31';

/**
 * Danh sách ngày liên tiếp bắt đầu từ `tuNgay` (giờ địa phương, không qua UTC).
 *
 * @param {string} tuNgay `YYYY-MM-DD`
 * @param {number} soNgay
 * @returns {string[]}
 */
function dsNgay(tuNgay, soNgay) {
  const days = [];
  let ngay = formatDateOnly(tuNgay);
  for (let i = 0; i < soNgay; i += 1) {
    days.push(ngay);
    ngay = nextDateOnly(ngay);
  }
  return days;
}

/**
 * Dòng giá phủ đúng (khung giờ, ngày) — **trả cả dòng** để nơi gọi đọc thêm `so_luong`.
 *
 * Dòng giá phủ ngày đó; nếu nhiều dòng cùng phủ (dữ liệu cũ) thì chọn `ngay_bat_dau` lớn
 * nhất, hoà nữa thì `gp_id` lớn nhất.
 *
 * @param {Array<{gp_id:number|string, kg_ma:string, gp_giathue:number|string,
 *   ngay_bat_dau?:string|null, ngay_ket_thuc?:string|null, so_luong?:number|string|null}>} giaRows
 * @param {string} kgMa
 * @param {string} ngay `YYYY-MM-DD`
 * @returns {object|null}
 */
function chonDongGia(giaRows, kgMa, ngay) {
  let best = null;
  let bestStart = '';

  for (const row of giaRows) {
    if (row.kg_ma !== kgMa) continue;

    const start = row.ngay_bat_dau || MIN_DATE;
    const end = row.ngay_ket_thuc || MAX_DATE;
    if (ngay < start || ngay > end) continue;

    const better =
      best === null ||
      start > bestStart ||
      (start === bestStart && Number(row.gp_id) > Number(best.gp_id));

    if (better) {
      best = row;
      bestStart = start;
    }
  }

  return best;
}

/**
 * Giá của một khung giờ trong một ngày (UC-KH-PHONG-01 §5).
 *
 * @param {Array<object>} giaRows
 * @param {string} kgMa
 * @param {string} ngay `YYYY-MM-DD`
 * @returns {number|null}
 */
function chonGia(giaRows, kgMa, ngay) {
  const best = chonDongGia(giaRows, kgMa, ngay);
  if (!best) return null;
  const gia = Number(best.gp_giathue);
  return Number.isFinite(gia) ? gia : null;
}

/**
 * Ma trận giá `ngày × khung giờ` cho trang chi tiết phòng công khai.
 *
 * @param {{tuNgay:string, soNgay:number, khungGio?:Array<{kg_ma:string}>, giaRows?:Array<object>}} input
 * @returns {Array<{ngay:string, mucGia:Array<{kg_ma:string, gia:number|null}>}>}
 */
function buildLichGia({ tuNgay, soNgay, khungGio = [], giaRows = [] }) {
  return dsNgay(tuNgay, soNgay).map((ngay) => ({
    ngay,
    mucGia: khungGio.map((kg) => ({
      kg_ma: kg.kg_ma,
      gia: chonGia(giaRows, kg.kg_ma, ngay),
    })),
  }));
}

/**
 * Giá thấp nhất trong một ngày của ma trận giá; `null` nếu ngày đó chưa có giá.
 * @param {{mucGia?:Array<{gia:number|null}>}|undefined} ngay
 * @returns {number|null}
 */
function giaThapNhat(ngay) {
  const ds = (ngay?.mucGia || []).map((muc) => muc.gia).filter((gia) => typeof gia === 'number');
  return ds.length ? Math.min(...ds) : null;
}

module.exports = { buildLichGia, dsNgay, chonGia, chonDongGia, giaThapNhat, MIN_DATE, MAX_DATE };
