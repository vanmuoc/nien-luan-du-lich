// frontend/src/utils/giaHieuLuc.js
/**
 * Luật "bảng giá đã có" của hồ sơ phòng (UC-KS-PHONG-01 §3 mục 6, §5).
 *
 * Backend (`phongModel.getHoSo` + `submitForApproval`) chỉ coi phòng đã có bảng giá khi
 * tồn tại dòng `MẶC ĐỊNH` với `gp_giathue > 0` **đang hiệu lực tại hôm nay**
 * (`gp_ngaybatdau <= hôm nay`). Dòng hẹn áp dụng tương lai không tính.
 *
 * FE dùng đúng luật này cho checklist hồ sơ, nút **Gửi duyệt** và các bộ đếm khung giờ,
 * để phòng chỉ có giá hẹn áp dụng không hiện "đã có giá" rồi bị backend chặn `422`.
 *
 * Lưu ý nguồn dữ liệu: phải xét `lichSuGia` (toàn bộ dòng giá) chứ **không** xét
 * `giaMacDinh` — map đó chỉ giữ **dòng đang mở** của mỗi khung giờ (`getCauHinhGia`), nên
 * khi vừa hẹn giá mới từ một ngày tương lai thì dòng hẹn đè mất dòng còn hiệu lực hôm nay.
 */

const pad = (n) => String(n).padStart(2, "0");

/** Hôm nay `YYYY-MM-DD` theo giờ địa phương (không dùng `toISOString` để khỏi lệch ngày). */
export const homNayYmd = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/**
 * `YYYY-MM-DD` từ `Date`, chuỗi ISO của backend hoặc `YYYY-MM-DD`; rỗng nếu không đọc được.
 *
 * Chuỗi chỉ có ngày (`YYYY-MM-DD`, như `giaMacDinh` backend đã chuẩn hoá) giữ nguyên.
 * Chuỗi ISO có giờ (`...T17:00:00.000Z` = nửa đêm giờ VN của ngày kế tiếp theo UTC) phải
 * đổi theo **giờ địa phương** — cắt 10 ký tự đầu sẽ lùi một ngày và làm sai luật
 * "hiệu lực hôm nay" (dòng hẹn từ mai bị tính là có hiệu lực).
 */
export const ymdTu = (value) => {
  if (!value) return "";
  if (typeof value === "string") {
    const plain = value.match(/^(\d{4}-\d{2}-\d{2})$/);
    if (plain) return plain[1];
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/** `dd/mm/yyyy` để hiện trong câu; rỗng nếu không đọc được ngày. */
export const ngayVn = (value) => {
  const ymd = ymdTu(value);
  if (!ymd) return "";
  const [year, month, day] = ymd.split("-");
  return `${day}/${month}/${year}`;
};

/**
 * Dòng giá mặc định **đã có hiệu lực** tại `homNay`.
 * Dòng không có `gp_ngaybatdau` được coi là hiệu lực ngay.
 */
export const giaDaHieuLuc = (row, homNay = homNayYmd()) => {
  if (!(Number(row?.gp_giathue) > 0)) return false;
  const batDau = ymdTu(row?.gp_ngaybatdau);
  return !batDau || batDau <= homNay;
};

/** Dòng giá mặc định **hẹn áp dụng** từ một ngày sau `homNay`. */
export const giaChoApDung = (row, homNay = homNayYmd()) => {
  if (!(Number(row?.gp_giathue) > 0)) return false;
  const batDau = ymdTu(row?.gp_ngaybatdau);
  return Boolean(batDau) && batDau > homNay;
};

/**
 * Dòng giá mặc định **phủ một ngày bất kỳ**, mỗi khung giờ lấy dòng bắt đầu muộn nhất.
 *
 * @param {Array<object>} [lichSuGia] `lichSuGia` của hook `usePhongGia`.
 * @param {string} [ngay] `YYYY-MM-DD`
 * @returns {Array<object>} dòng `MẶC ĐỊNH` có `gp_giathue > 0` và
 *   `gp_ngaybatdau <= ngay <= gp_ngayketthuc`.
 */
export const giaMacDinhTaiNgay = (lichSuGia = [], ngay = homNayYmd()) => {
  const moc = ymdTu(ngay) || homNayYmd();
  const theoKhungGio = new Map();
  for (const row of Array.isArray(lichSuGia) ? lichSuGia : []) {
    if (row?.gp_ten_dot !== "MẶC ĐỊNH") continue;
    if (!(Number(row?.gp_giathue) > 0)) continue;
    const batDau = ymdTu(row?.gp_ngaybatdau);
    if (batDau && batDau > moc) continue;
    const ketThuc = ymdTu(row?.gp_ngayketthuc);
    if (ketThuc && ketThuc < moc) continue;

    const cu = theoKhungGio.get(row.kg_ma);
    if (!cu || (batDau || "") >= (ymdTu(cu.gp_ngaybatdau) || "")) {
      theoKhungGio.set(row.kg_ma, row);
    }
  }
  return Array.from(theoKhungGio.values());
};

/**
 * Dòng giá mặc định **hẹn áp dụng sau** một ngày, mỗi khung giờ lấy dòng sớm nhất.
 * Đây là dòng mà lần lưu tại ngày đó sẽ giữ nguyên và chèn giá bán trước.
 *
 * @param {Array<object>} [lichSuGia]
 * @param {string} [ngay] `YYYY-MM-DD`
 * @returns {Array<object>}
 */
export const giaMacDinhHenSauNgay = (lichSuGia = [], ngay = homNayYmd()) => {
  const moc = ymdTu(ngay) || homNayYmd();
  const theoKhungGio = new Map();
  for (const row of Array.isArray(lichSuGia) ? lichSuGia : []) {
    if (row?.gp_ten_dot !== "MẶC ĐỊNH") continue;
    if (!(Number(row?.gp_giathue) > 0)) continue;
    const batDau = ymdTu(row?.gp_ngaybatdau);
    if (!batDau || batDau <= moc) continue;

    const cu = theoKhungGio.get(row.kg_ma);
    if (!cu || batDau < ymdTu(cu.gp_ngaybatdau)) {
      theoKhungGio.set(row.kg_ma, row);
    }
  }
  return Array.from(theoKhungGio.values());
};

/**
 * Dòng giá mặc định **đang hiệu lực** tại `homNay`, mỗi khung giờ lấy dòng bắt đầu muộn nhất.
 *
 * @param {Array<{ kg_ma?: string, gp_giathue?: number|string, gp_ten_dot?: string, gp_ngaybatdau?: string|null, gp_ngayketthuc?: string|null }>} [lichSuGia]
 *   `lichSuGia` của hook `usePhongGia` (gồm cả dòng đã đóng và đợt giá đặc biệt).
 * @param {string} [homNay] `YYYY-MM-DD`
 * @returns {Array<object>} dòng `MẶC ĐỊNH` có `gp_giathue > 0` và `gp_ngaybatdau <= homNay <= gp_ngayketthuc`.
 */
export const giaMacDinhDangHieuLuc = (lichSuGia = [], homNay = homNayYmd()) =>
  giaMacDinhTaiNgay(lichSuGia, homNay);

/** Số khung giờ có giá mặc định đang hiệu lực tại `homNay` (cùng luật `phongModel.getHoSo`). */
export const soGiaHieuLucHomNay = (lichSuGia, homNay = homNayYmd()) =>
  giaMacDinhDangHieuLuc(lichSuGia, homNay).length;

/**
 * Tổng hợp giá mặc định đang mở của một phòng.
 *
 * @param {Record<string, { gp_giathue?: number|string, gp_ngaybatdau?: string|null }>} [giaMacDinh]
 *   `giaMacDinh` của hook `usePhongGia` (khóa `kg_ma`); dòng nháp khi tạo phòng không có
 *   `gp_ngaybatdau` nên được tính là hiệu lực ngay.
 * @param {string} [homNay] `YYYY-MM-DD`
 * @returns {{ soHieuLuc: number, soChoApDung: number, ngayChoApDung: string, tongSoKhungGio: number }}
 *   `ngayChoApDung` là ngày bắt đầu sớm nhất trong các khung giờ chờ áp dụng (rỗng nếu không có).
 */
export const tongHopGiaMacDinh = (giaMacDinh = {}, homNay = homNayYmd()) => {
  const rows = Object.values(giaMacDinh || {}).filter(
    (row) => Number(row?.gp_giathue) > 0,
  );
  const choApDung = rows.filter((row) => giaChoApDung(row, homNay));
  const ngayChoApDung = choApDung
    .map((row) => ymdTu(row.gp_ngaybatdau))
    .filter(Boolean)
    .sort()[0];

  return {
    soHieuLuc: rows.filter((row) => giaDaHieuLuc(row, homNay)).length,
    soChoApDung: choApDung.length,
    ngayChoApDung: ngayChoApDung || "",
    tongSoKhungGio: rows.length,
  };
};
