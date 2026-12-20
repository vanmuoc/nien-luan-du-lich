// src/shared/utils/danhGia.js
/**
 * Quy tắc đánh giá phòng, dịch vụ, vệ sinh, phục vụ dùng chung
 * (UC-KH-DANHGIA-01, UC-KH-DANHGIA-02, UC-KS-DANHGIA-02).
 *
 * Hàm thuần, không truy vấn CSDL (BE-SV-01). Điều kiện đánh giá (chốt 18/12/2026):
 * đơn đã thanh toán **và** hoặc là phòng đó đã trả phòng (`checkin_hdks.cko_luc`),
 * hoặc là ngày dùng đã qua hẳn. Mục dịch vụ/vệ sinh/phục vụ chỉ mở sớm khi **mọi**
 * phòng của đơn đã trả phòng (`DG-01`, `DG-16`).
 */

const TT_DA_THANH_TOAN = 'DA_THANH_TOAN';
const SAO_MIN = 1;
const SAO_MAX = 5;
/** Tối đa 5 ảnh cho một nhận xét (DG-12). */
const MAX_ANH = 5;
/** Hai tiêu chí đánh giá khách sạn trong bảng `danhgiakhachsan` (DG-11). */
const LOAI_TIEU_CHI = ['VESINH', 'PHUCVU'];
const NHAN_TIEU_CHI = { VESINH: 'Vệ sinh', PHUCVU: 'Phục vụ' };
const TEN_CONG_KHAI_TIEU_CHI = {
  VESINH: 'Vệ sinh khách sạn',
  PHUCVU: 'Phục vụ khách sạn',
};

/** Đơn đã thanh toán mới được đánh giá (`hoadonkhachsan.hdks_trangthai_tt`). */
function daThanhToan(trangThaiTt) {
  return trangThaiTt === TT_DA_THANH_TOAN;
}

/**
 * Ngày `YYYY-MM-DD` đã qua hẳn so với `homNay` (`<`, không tính hôm nay).
 * So sánh chuỗi là đủ vì cả hai đều là `YYYY-MM-DD` (không qua UTC).
 */
function daQuaNgay(ngay, homNay) {
  if (!ngay || !homNay) return false;
  return String(ngay).slice(0, 10) < String(homNay).slice(0, 10);
}

/** Ngày trả của đơn = ngày **lớn nhất** trong các dòng phòng; `null` khi đơn không có phòng. */
function ngayTraDon(phongRows) {
  const ds = (Array.isArray(phongRows) ? phongRows : [])
    .map((row) => (row && row.ngay ? String(row.ngay).slice(0, 10) : ''))
    .filter(Boolean);
  return ds.length ? ds.reduce((max, ngay) => (ngay > max ? ngay : max)) : null;
}

/** Ngày dùng **muộn nhất** của một dịch vụ trong đơn; `null` khi không có dòng nào. */
function ngayDungDichVu(dvRows, dvksMa) {
  const ds = (Array.isArray(dvRows) ? dvRows : [])
    .filter((row) => row && row.dvks_ma === dvksMa && row.ngay)
    .map((row) => String(row.ngay).slice(0, 10));
  return ds.length ? ds.reduce((max, ngay) => (ngay > max ? ngay : max)) : null;
}

/**
 * Ngày dùng muộn nhất của **cả đơn** (phòng + dịch vụ) — mốc để đánh giá vệ sinh/phục vụ
 * (`DG-16`: `MAX(cthd_phong_ngay, ctdh_dvks_ngay) < CURRENT_DATE`). `null` khi đơn không có ngày.
 */
function ngayDungMuonNhat(phongRows, dvRows) {
  const ds = [
    ...(Array.isArray(phongRows) ? phongRows : []),
    ...(Array.isArray(dvRows) ? dvRows : []),
  ]
    .map((row) => (row && row.ngay ? String(row.ngay).slice(0, 10) : ''))
    .filter(Boolean);
  return ds.length ? ds.reduce((max, ngay) => (ngay > max ? ngay : max)) : null;
}

/** Suất đã trả phòng thật sự (`checkin_hdks.cko_luc` có giá trị). */
function daTraPhong(row) {
  return Boolean(row && row.cko_luc);
}

/**
 * **Mọi** phòng vật lý của đơn đã trả phòng chưa — điều kiện mở sớm dịch vụ / vệ sinh /
 * phục vụ (`DG-01`, `DG-16`). Đơn không có phòng ⇒ `false` (giữ luật "qua ngày").
 *
 * @param {Array<{phong_ma:string}>} phongRows mọi dòng phòng của đơn (lặp theo ngày)
 * @param {Array<{phong_ma:string, cko_luc:any}>} checkoutRows dòng đã trả phòng (lặp theo ngày)
 */
function daTraHetPhong(phongRows, checkoutRows = []) {
  const phongCuaDon = new Set(
    (Array.isArray(phongRows) ? phongRows : [])
      .map((row) => row && row.phong_ma)
      .filter(Boolean)
  );
  if (!phongCuaDon.size) return false;

  const daTra = new Set(
    (Array.isArray(checkoutRows) ? checkoutRows : [])
      .filter((row) => row && row.phong_ma && daTraPhong(row))
      .map((row) => row.phong_ma)
  );
  return [...phongCuaDon].every((phongMa) => daTra.has(phongMa));
}

/** Phòng đánh giá được khi đơn đã thanh toán và (phòng đã trả **hoặc** ngày trả đã qua). */
function coTheDanhGiaPhong(trangThaiTt, ngayTra, homNay, daTraRoi = false) {
  return daThanhToan(trangThaiTt) && (daTraRoi || daQuaNgay(ngayTra, homNay));
}

/** Dịch vụ đánh giá được khi đơn đã thanh toán và (cả đơn đã trả phòng **hoặc** ngày dùng đã qua). */
function coTheDanhGiaDichVu(trangThaiTt, ngayDung, homNay, daTraHet = false) {
  return daThanhToan(trangThaiTt) && (daTraHet || daQuaNgay(ngayDung, homNay));
}

/** Vệ sinh/phục vụ đánh giá được khi đơn đã thanh toán và (cả đơn đã trả phòng **hoặc** mọi ngày dùng đã qua). */
function coTheDanhGiaTieuChi(trangThaiTt, phongRows, dvRows, homNay, daTraHet = false) {
  return (
    daThanhToan(trangThaiTt) &&
    (daTraHet || daQuaNgay(ngayDungMuonNhat(phongRows, dvRows), homNay))
  );
}

/** Số sao hợp lệ (số nguyên 1..5) hoặc `null` (CHECK `dgp_sao`/`dgdv_ks_sao`). */
function docSao(value) {
  const so = Number(value);
  if (!Number.isInteger(so) || so < SAO_MIN || so > SAO_MAX) return null;
  return so;
}

/** `vesinh`/`phucvu` (không phân biệt hoa/thường) ⇒ `VESINH`/`PHUCVU`; khác ⇒ `null`. */
function chuanHoaLoaiTieuChi(value) {
  const loai = String(value || '').trim().toUpperCase();
  return LOAI_TIEU_CHI.includes(loai) ? loai : null;
}

/** Nhãn hiển thị của một tiêu chí (`VESINH` ⇒ `Vệ sinh`). */
function nhanTieuChi(loai) {
  return NHAN_TIEU_CHI[loai] || null;
}

/** `2026-12-20T09:12:00.000Z` — mốc thời gian dùng làm khoá ghép ảnh; sai ⇒ `''`. */
function mocThoiDiem(value) {
  if (!value) return '';
  const moc = value instanceof Date ? value : new Date(String(value).replace(' ', 'T'));
  return Number.isNaN(moc.getTime()) ? '' : moc.toISOString();
}

/**
 * Khoá ghép một nhận xét với ảnh của nó. Tiêu chí không có cột thời điểm trong khoá
 * (PK là `(hdks_ma, dgks_loai)`), phòng/dịch vụ dùng thời điểm vì PK có `thoidiem`.
 */
function khoaAnh(loai, hdksMa, maDoiTuong, thoiDiem) {
  const laTieuChi = loai === 'vesinh' || loai === 'phucvu';
  return [loai, hdksMa || '', maDoiTuong || '', laTieuChi ? '' : mocThoiDiem(thoiDiem)].join('|');
}

/**
 * Tên khách hiện trên trang công khai (chốt 20/12/2026, `DG-08`): trả **họ tên đầy đủ**
 * mà khách tự nhập khi đặt phòng (`hoadonkhachsan.hdks_tenkhach`), chỉ chuẩn hoá khoảng
 * trắng; rỗng ⇒ `"Khách"`. Chỉ dùng cho **tên hiển thị** — endpoint công khai vẫn không
 * trả `kh_ma`, email, số điện thoại hay mã đơn.
 */
function tenKhachCongKhai(ten) {
  const chu = String(ten || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return chu.length ? chu.join(' ') : 'Khách';
}

module.exports = {
  TT_DA_THANH_TOAN,
  SAO_MIN,
  SAO_MAX,
  MAX_ANH,
  LOAI_TIEU_CHI,
  NHAN_TIEU_CHI,
  TEN_CONG_KHAI_TIEU_CHI,
  daThanhToan,
  daQuaNgay,
  ngayTraDon,
  ngayDungDichVu,
  ngayDungMuonNhat,
  daTraPhong,
  daTraHetPhong,
  coTheDanhGiaPhong,
  coTheDanhGiaDichVu,
  coTheDanhGiaTieuChi,
  docSao,
  chuanHoaLoaiTieuChi,
  nhanTieuChi,
  mocThoiDiem,
  khoaAnh,
  tenKhachCongKhai,
};
