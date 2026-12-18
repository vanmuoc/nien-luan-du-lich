// src/models/shared/lanThanhToanModel.js
const db = require('../../config/db');
const { likePattern } = require('../../shared/utils/search');
const { boDauTiengViet } = require('../../shared/utils/boDauTiengViet');
const {
  LTT_DANG_GIU,
  LTT_DA_HOAN_TIEN,
  LTT_BO_QUA,
  LTT_TRA_TRE,
} = require('../../shared/constants/thanhToan');

/**
 * Sổ **lần thanh toán** `lan_thanh_toan` (UC-KH-THANHTOAN-01, UC-KS-CHUYENTIENTRE-01,
 * §7.21 `TT-01..TT-14`). Mỗi lần cấp mã QR là một dòng ở đây và mã `TT########` **không
 * bao giờ** tái sử dụng, kể cả khi đơn tạm bị xoá (`TT-01`).
 *
 * Chỉ SQL + map row (BE-MD-01); hàm ghi nhận `client` để service chạy trong transaction.
 */

const COT_SO = `
  l.ltt_ma, l.ks_ma, l.ltt_nhg_ma, l.ltt_sotaikhoan, l.hdks_ma, l.ltt_sotien,
  l.ltt_noidung, l.ltt_tenkhach, l.ltt_sdt, l.ltt_mota, l.ltt_han, l.ltt_trangthai,
  l.ltt_thoidiemtt, l.ltt_sotiennhan, l.ltt_sepay_id, l.ltt_ghichu, l.ltt_xulyluc,
  l.ltt_taoluc, n.nhg_ten, n.nhg_bin, tk.ttnt_ks_chutaikhoan`;

/**
 * `thongtinnhantien_khachsan` có thể có nhiều dòng cùng `(ks_ma, nhg_ma)`? Không — khoá
 * chính là cặp đó; `LATERAL` chỉ để lấy đúng một dòng và ưu tiên tài khoản mặc định.
 */
const JOIN_SO = `
  FROM lan_thanh_toan l
  LEFT JOIN nganhang n ON n.nhg_ma = l.ltt_nhg_ma
  LEFT JOIN LATERAL (
    SELECT t.ttnt_ks_chutaikhoan
      FROM thongtinnhantien_khachsan t
     WHERE t.ks_ma = l.ks_ma AND t.nhg_ma = l.ltt_nhg_ma
     ORDER BY t.ttnt_ks_macdinh DESC
     LIMIT 1
  ) tk ON TRUE`;

/**
 * Bỏ dấu tiếng Việt **ngay trong SQL** cho ô tìm kiếm của tab Chuyển tiền trễ: CSDL của
 * repo không cài `unaccent` và không được thêm DDL, nên dùng `translate()` với bảng ký tự
 * dựng từ chính `boDauTiengViet` (NFD) để hai bên không lệch nhau.
 */
const CHU_CO_DAU =
  'àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ';
const CHU_KHONG_DAU = Array.from(CHU_CO_DAU)
  .map((chu) =>
    chu
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
  )
  .join('');
// Locale `C` của PostgreSQL không hạ `Đ`/`Á`… xuống chữ thường, nên bảng nguồn có cả chữ
// hoa; đích vẫn là chữ thường để so với từ khoá đã bỏ dấu ở service.
const TU_CO_DAU = CHU_CO_DAU + CHU_CO_DAU.toUpperCase();
const DEN_KHONG_DAU = CHU_KHONG_DAU + CHU_KHONG_DAU;
const TEN_KHONG_DAU = `translate(lower(l.ltt_tenkhach), '${TU_CO_DAU}', '${DEN_KHONG_DAU}')`;

/** `WHERE` của danh sách tab: lọc theo khách sạn + trạng thái + từ khoá (`TT-09`). */
function buildWhereCuaKS({ ksMa, trangThai, q }) {
  const params = [ksMa];
  const clauses = ['l.ks_ma = $1'];

  if (trangThai === 'TAT_CA') {
    // Chỉ ba trạng thái thuộc tab; `DANG_GIU`/`DA_THANH_TOAN`/`HET_HAN` không thuộc.
    clauses.push(`l.ltt_trangthai IN ('${LTT_TRA_TRE}', '${LTT_DA_HOAN_TIEN}', '${LTT_BO_QUA}')`);
  } else {
    params.push(trangThai);
    clauses.push(`l.ltt_trangthai = $${params.length}`);
  }

  const raw = String(q ?? '').trim();
  const khongDau = boDauTiengViet(raw);
  if (khongDau) {
    params.push(likePattern(raw));
    const iRaw = params.length;
    params.push(likePattern(khongDau));
    clauses.push(
      `(l.ltt_ma ILIKE $${iRaw}
        OR l.hdks_ma ILIKE $${iRaw}
        OR l.ltt_sdt ILIKE $${iRaw}
        OR ${TEN_KHONG_DAU} LIKE $${params.length})`
    );
  }

  return { where: `WHERE ${clauses.join(' AND ')}`, params };
}

const LanThanhToanModel = {
  /**
   * Ghi một dòng sổ khi cấp mã QR. `ltt_han` ưu tiên hạn của đơn (`hdks_hanthanhtoan`)
   * — cùng **một** mốc với `TT-02`; đơn cũ chưa có hạn thì mới tính `now() + giuChoPhut`.
   */
  taoSo: async (client, data) => {
    const { rows } = await client.query(
      `INSERT INTO lan_thanh_toan
         (ltt_ma, ks_ma, ltt_nhg_ma, ltt_sotaikhoan, hdks_ma, ltt_sotien,
          ltt_noidung, ltt_tenkhach, ltt_sdt, ltt_mota, ltt_han)
       VALUES (
         $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
         COALESCE($11::timestamp, now() + make_interval(mins => $12::int))
       )
       RETURNING ltt_ma, ltt_han`,
      [
        data.ltt_ma,
        data.ks_ma,
        data.ltt_nhg_ma,
        data.ltt_sotaikhoan,
        data.hdks_ma,
        data.ltt_sotien,
        data.ltt_noidung,
        data.ltt_tenkhach,
        data.ltt_sdt,
        data.ltt_mota,
        data.ltt_han,
        data.giuChoPhut,
      ]
    );
    return rows[0];
  },

  /** Dòng sổ theo mã, không khoá. */
  getTheoMa: async (lttMa, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COT_SO} ${JOIN_SO} WHERE l.ltt_ma = $1`,
      [lttMa]
    );
    return rows[0] || null;
  },

  /**
   * Khoá dòng sổ để xử lý webhook / sweep.
   *
   * `con_han` tính bằng `now()` của PostgreSQL: hạn 2 phút là hạn **giữ phòng**, tiền về
   * sau mốc này là tiền trễ (`TT-08`), không được tạo đơn.
   */
  khoaTheoMa: async (client, lttMa) => {
    const { rows } = await client.query(
      `SELECT ${COT_SO}, (l.ltt_han > now()) AS con_han
         ${JOIN_SO}
        WHERE l.ltt_ma = $1
        FOR UPDATE OF l`,
      [lttMa]
    );
    return rows[0] || null;
  },

  /**
   * Dòng sổ mới nhất của một đơn (kể cả đã thanh toán) — FE hỏi trạng thái.
   *
   * Mã `HD` **được tái sử dụng** (`TT-01`) nên dòng mới nhất có thể là của đơn trước cùng
   * mã; nơi gọi phải đối chiếu trạng thái với hoá đơn (`getTrangThaiCuaKhach`) thay vì tin
   * tuyệt đối vào hàm này.
   */
  getMoiNhatCuaDon: async (hdksMa, client = db) => {
    const { rows } = await client.query(
      `SELECT ${COT_SO} ${JOIN_SO}
        WHERE l.hdks_ma = $1
        ORDER BY l.ltt_taoluc DESC, l.ltt_ma DESC
        LIMIT 1`,
      [hdksMa]
    );
    return rows[0] || null;
  },

  /** Dòng đang giữ chỗ còn hạn của đơn (bấm lại "Thanh toán QR" ⇒ trả lại mã cũ). */
  getDangGiuCuaDon: async (client, hdksMa) => {
    const { rows } = await client.query(
      `SELECT ${COT_SO} ${JOIN_SO}
        WHERE l.hdks_ma = $1
          AND l.ltt_trangthai = '${LTT_DANG_GIU}'
          AND l.ltt_han > now()
        ORDER BY l.ltt_taoluc DESC, l.ltt_ma DESC
        LIMIT 1`,
      [hdksMa]
    );
    return rows[0] || null;
  },

  /** Đổi trạng thái một dòng sổ. */
  danhDau: async (client, { lttMa, trangThai }) => {
    await client.query(
      `UPDATE lan_thanh_toan SET ltt_trangthai = $2 WHERE ltt_ma = $1`,
      [lttMa, trangThai]
    );
  },

  /** Các dòng còn `DANG_GIU` của đơn (tối đa một dòng) ⇒ `DA_HUY` / `HET_HAN`. */
  danhDauTheoDon: async (client, { hdksMa, trangThai }) => {
    await client.query(
      `UPDATE lan_thanh_toan
          SET ltt_trangthai = $2
        WHERE hdks_ma = $1 AND ltt_trangthai = '${LTT_DANG_GIU}'`,
      [hdksMa, trangThai]
    );
  },

  /**
   * Khoá các dòng sổ còn giữ chỗ của đơn **trước khi** khoá đơn — cùng thứ tự khoá với
   * sweep và webhook (sổ → đơn) nên huỷ đơn không deadlock với tiền đang về.
   *
   * @returns {Promise<string[]>} mã các dòng đã khoá
   */
  khoaTheoDon: async (client, hdksMa) => {
    const { rows } = await client.query(
      `SELECT ltt_ma
         FROM lan_thanh_toan
        WHERE hdks_ma = $1 AND ltt_trangthai = '${LTT_DANG_GIU}'
        ORDER BY ltt_ma
        FOR UPDATE`,
      [hdksMa]
    );
    return rows.map((row) => row.ltt_ma);
  },

  /**
   * Ghi nhận tiền về: trạng thái + id giao dịch SePay + số tiền thực nhận.
   * `ltt_sotiennhan` **cộng dồn** để khách chuyển nhiều lần vẫn thấy đủ (`TT-11`).
   */
  ghiTienVe: async (client, { lttMa, trangThai, sepayId, soTienNhan }) => {
    await client.query(
      `UPDATE lan_thanh_toan
          SET ltt_trangthai = $2,
              ltt_sepay_id = $3,
              ltt_sotiennhan = COALESCE(ltt_sotiennhan, 0) + COALESCE($4::numeric, 0),
              ltt_thoidiemtt = now()
        WHERE ltt_ma = $1`,
      [lttMa, trangThai, sepayId ?? null, soTienNhan ?? null]
    );
  },

  /** Nối thêm ghi chú hệ thống (giữ ghi chú khách sạn đã nhập — `TT-11`). */
  themGhiChu: async (client, { lttMa, ghiChu }) => {
    await client.query(
      `UPDATE lan_thanh_toan
          SET ltt_ghichu = LEFT(
                COALESCE(NULLIF(ltt_ghichu, '') || ' · ', '') || $2,
                500
              )
        WHERE ltt_ma = $1`,
      [lttMa, ghiChu]
    );
  },

  /**
   * Các dòng còn giữ chỗ mà đã quá hạn — nguồn của lazy sweep (`TT-05`).
   * Khoá theo **sổ** (không theo hoá đơn) để sweep và webhook cùng một thứ tự khoá:
   * sổ trước, đơn sau ⇒ không deadlock.
   */
  quetQuaHan: async (client, limit) => {
    const { rows } = await client.query(
      `SELECT l.ltt_ma, l.hdks_ma
         FROM lan_thanh_toan l
        WHERE l.ltt_trangthai = '${LTT_DANG_GIU}'
          AND l.ltt_han < now()
        ORDER BY l.ltt_han ASC
        LIMIT $1
        FOR UPDATE OF l SKIP LOCKED`,
      [limit]
    );
    return rows;
  },

  /** Danh sách tab **Chuyển tiền trễ** — phân trang phía server (`FE-PAG-01..14`). */
  getPageCuaKS: async (ksMa, { limit, offset, trangThai, q }) => {
    const { where, params } = buildWhereCuaKS({ ksMa, trangThai, q });
    const { rows } = await db.query(
      `SELECT ${COT_SO} ${JOIN_SO}
       ${where}
       ORDER BY l.ltt_thoidiemtt DESC NULLS LAST, l.ltt_taoluc DESC, l.ltt_ma DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );
    return rows;
  },

  demCuaKS: async (ksMa, { trangThai, q }) => {
    const { where, params } = buildWhereCuaKS({ ksMa, trangThai, q });
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS total FROM lan_thanh_toan l ${where}`,
      params
    );
    return rows[0].total;
  },

  /** Số dòng theo từng trạng thái của tab (huy hiệu + thẻ đầu trang). */
  demTheoTrangThai: async (ksMa) => {
    const { rows } = await db.query(
      `SELECT COUNT(*) FILTER (WHERE ltt_trangthai = '${LTT_TRA_TRE}')::int AS tra_tre,
              COUNT(*) FILTER (WHERE ltt_trangthai = '${LTT_DA_HOAN_TIEN}')::int AS da_hoan_tien,
              COUNT(*) FILTER (WHERE ltt_trangthai = '${LTT_BO_QUA}')::int AS bo_qua,
              COUNT(*)::int AS tong
         FROM lan_thanh_toan
        WHERE ks_ma = $1
          AND ltt_trangthai IN ('${LTT_TRA_TRE}', '${LTT_DA_HOAN_TIEN}', '${LTT_BO_QUA}')`,
      [ksMa]
    );
    return rows[0];
  },

  /** Một dòng sổ của **chính** khách sạn (khách sạn khác ⇒ `null` ⇒ `404` — `TT-14`). */
  getTheoMaCuaKS: async (client, { ksMa, lttMa, khoa = false }) => {
    const { rows } = await client.query(
      `SELECT ${COT_SO} ${JOIN_SO}
        WHERE l.ltt_ma = $1 AND l.ks_ma = $2
        ${khoa ? 'FOR UPDATE OF l' : ''}`,
      [lttMa, ksMa]
    );
    return rows[0] || null;
  },

  /**
   * Đánh dấu đã xử lý tiền trễ (`TT-10`): chỉ đổi được dòng đang `TRA_TRE`.
   * `rowCount = 0` ⇒ service phân biệt `404` (không có/khác khách sạn) và `409` (đã xử lý).
   */
  danhDauXuLy: async (client, { ksMa, lttMa, trangThai, ghiChu }) => {
    const { rowCount } = await client.query(
      `UPDATE lan_thanh_toan
          SET ltt_trangthai = $3,
              ltt_ghichu = $4,
              ltt_xulyluc = now()
        WHERE ltt_ma = $1
          AND ks_ma = $2
          AND ltt_trangthai = '${LTT_TRA_TRE}'`,
      [lttMa, ksMa, trangThai, ghiChu ?? null]
    );
    return rowCount;
  },

  /**
   * Tóm tắt đơn tạm để lưu vào `ltt_mota` **trước khi** đơn bị xoá: số đêm, khoảng ngày,
   * danh mục phòng × số lượng (`TT-06` — đơn có thể không còn để xem lại).
   */
  getTomTatDon: async (client, hdksMa) => {
    const { rows } = await client.query(
      `SELECT TO_CHAR(MIN(c.cthd_phong_ngay), 'DD/MM') AS tu_ngay,
              TO_CHAR(MAX(c.cthd_phong_ngay), 'DD/MM') AS den_ngay,
              (MAX(c.cthd_phong_ngay) - MIN(c.cthd_phong_ngay))::int AS so_dem,
              SUM(c.cthd_phong_soluong)::int AS so_phong,
              string_agg(DISTINCT d.dmp_ten, ', ') AS ten_phong
         FROM chitiethd_phong c
         JOIN phong p ON p.phong_ma = c.phong_ma
         LEFT JOIN danhmucphong d ON d.dmp_ma = p.dmp_ma
        WHERE c.hdks_ma = $1`,
      [hdksMa]
    );
    return rows[0] || null;
  },
};

module.exports = LanThanhToanModel;
