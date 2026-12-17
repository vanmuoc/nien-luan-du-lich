// src/shared/utils/chonPhongVatLy.js
/**
 * Quy tắc chọn **phòng vật lý** cho một suất của đơn (UC-KS-TRACUU-01, TON-03/04/06/08).
 *
 * Chốt 16/12/2026:
 * - **Phòng vật lý** = `phong.is_dai_dien IS NOT TRUE` (phòng con của nhóm hoặc phòng
 *   độc lập). Phòng đại diện không phải phòng vật lý (TON-01).
 * - Hạt nhân = phòng **lâu chưa dùng nhất**, đo bằng ngày trả phòng gần nhất trong quá
 *   khứ; phòng chưa từng có dòng gán = lâu nhất; hoà thì `phong_so` nhỏ trước.
 * - Sau hạt nhân mở rộng sang phòng **kề** (cùng tầng, cùng tiền tố số phòng, số liền
 *   nhau), gần trước xa sau, cùng khoảng cách thì số nhỏ trước. Hết phòng kề mới lấy
 *   phòng trống lâu nhất kế tiếp.
 * - Không đủ phòng cho **cả** đơn ⇒ trả `null` để service `409` + rollback (TON-04).
 *
 * Hàm thuần, không truy vấn CSDL ⇒ test được bằng `node:test`.
 */

const { chongNhau } = require('./khungGioChongNhau');

/** Phòng vật lý: mọi dòng `phong` không phải phòng đại diện của nhóm (TON-01). */
function laPhongVatLy(phong) {
  return phong?.is_dai_dien !== true;
}

/**
 * Tách `phong_so` thành tiền tố + số: `"AA.105"` → `{ tien_to: "AA.", so: 105 }`.
 * Không có phần số ⇒ `null` (không xét "kề" được).
 *
 * @param {string|null|undefined} phongSo
 * @returns {{tien_to:string, so:number}|null}
 */
function tachSoPhong(phongSo) {
  const text = String(phongSo ?? '').trim();
  const match = /^(.*?)(\d+)$/.exec(text);
  if (!match) return null;
  return { tien_to: match[1], so: Number(match[2]) };
}

/** Đọc ngày dùng gần nhất của một phòng từ `Map` hoặc object thường. */
function docLanCuoi(lichSu, phongMa) {
  if (!lichSu) return '';
  const value =
    typeof lichSu.get === 'function' ? lichSu.get(phongMa) : lichSu[phongMa];
  return value || '';
}

/**
 * Sắp phòng theo "lâu chưa dùng nhất" (TON-03).
 * Ngày dạng `YYYY-MM-DD` so sánh được bằng chuỗi; phòng chưa từng dùng (`''`) lên đầu.
 *
 * @param {Array<{phong_ma:string, phong_so?:string|null}>} danhSach
 * @param {Map<string,string>|Object<string,string>} [lichSu] `phong_ma → YYYY-MM-DD`
 * @returns {Array<object>} mảng mới, không sửa mảng truyền vào
 */
function sapPhongTheoLauChuaDung(danhSach = [], lichSu) {
  return [...danhSach].sort((a, b) => {
    const ngayA = docLanCuoi(lichSu, a?.phong_ma);
    const ngayB = docLanCuoi(lichSu, b?.phong_ma);
    if (ngayA !== ngayB) return ngayA < ngayB ? -1 : 1;

    const soA = tachSoPhong(a?.phong_so);
    const soB = tachSoPhong(b?.phong_so);
    if (soA && soB) {
      if (soA.tien_to !== soB.tien_to) return soA.tien_to < soB.tien_to ? -1 : 1;
      if (soA.so !== soB.so) return soA.so - soB.so;
    } else if (soA) {
      return -1;
    } else if (soB) {
      return 1;
    }

    const maA = String(a?.phong_ma ?? '');
    const maB = String(b?.phong_ma ?? '');
    if (maA === maB) return 0;
    return maA < maB ? -1 : 1;
  });
}

/**
 * Chọn đủ phòng vật lý cho một suất-nhóm của đơn.
 *
 * @param {object} input
 * @param {Array<{phong_ma:string, phong_so?:string|null, tang_stt?:string|null}>} input.danhSach
 *   toàn bộ phòng vật lý của **phòng bán được** đang đặt (nhóm con hoặc phòng độc lập).
 * @param {number} input.soLuong số phòng cần (lớn nhất trong các dòng của đơn).
 * @param {Map<string,string>|Object<string,string>} [input.lichSu] ngày dùng gần nhất.
 * @param {(phong:object)=>boolean} [input.biChiem] phòng có bị chiếm/giao giờ với đơn
 *   đang có trên bất kỳ (ngày, khung giờ) nào của đơn hay không.
 * @returns {Array<object>|null} đúng `soLuong` phòng (xếp theo số phòng), hoặc `null`.
 */
function chonPhongVatLy({ danhSach = [], soLuong = 1, lichSu, biChiem } = {}) {
  const can = Math.max(0, Math.trunc(Number(soLuong) || 0));
  if (can === 0) return [];

  const conTrong = danhSach.filter(
    (phong) => !(typeof biChiem === 'function' && biChiem(phong))
  );
  if (conTrong.length < can) return null;

  const daSap = sapPhongTheoLauChuaDung(conTrong, lichSu);
  const chon = [];
  const daChon = new Set();

  const them = (phong) => {
    if (chon.length >= can || !phong || daChon.has(phong.phong_ma)) return;
    daChon.add(phong.phong_ma);
    chon.push(phong);
  };

  for (const hat of daSap) {
    if (chon.length >= can) break;
    if (daChon.has(hat.phong_ma)) continue;

    them(hat);

    const goc = tachSoPhong(hat.phong_so);
    if (!goc) continue;

    const cungTang = conTrong.filter((phong) => phong.tang_stt === hat.tang_stt);
    for (let khoang = 1; khoang <= cungTang.length && chon.length < can; khoang += 1) {
      // Cùng khoảng cách: số nhỏ trước (5 → 4 rồi 6, sau đó 3 rồi 7).
      for (const lech of [-khoang, khoang]) {
        const soCanTim = goc.so + lech;
        const ke = cungTang.find((phong) => {
          const tach = tachSoPhong(phong.phong_so);
          return tach && tach.tien_to === goc.tien_to && tach.so === soCanTim;
        });
        if (ke) them(ke);
      }
    }
  }

  if (chon.length < can) return null;

  // Trả theo thứ tự số phòng để `pdd_donvi` 1..n đọc tự nhiên (AA.105 trước AA.106).
  return sapPhongTheoLauChuaDung(chon, {});
}

/** Hai khung giờ có giao nhau không (khoảng nửa mở, khung qua đêm) — TON-08. */
const giaoGio = (mot, hai) => chongNhau(mot, hai);

module.exports = {
  laPhongVatLy,
  tachSoPhong,
  sapPhongTheoLauChuaDung,
  chonPhongVatLy,
  giaoGio,
};
