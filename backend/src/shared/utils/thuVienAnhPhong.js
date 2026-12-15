// src/shared/utils/thuVienAnhPhong.js
const { groupTienNghi } = require('./tienNghiCongKhai');

/**
 * Gộp ảnh phòng + ảnh tiện nghi thành **một** thư viện ảnh cho thẻ phòng ở danh sách công khai
 * (UC-KH-PHONG-01 §5, chốt 15/12/2026).
 *
 * Thứ tự giống thư viện ở trang chi tiết (`ChiTietPhong.thuVienAnh`): ảnh phòng trước (ảnh
 * chính đứng đầu — thứ tự do model trả), rồi ảnh của từng tiện nghi kèm nhãn
 * `Tiện nghi: <tên>`. Ảnh trùng đường dẫn chỉ giữ lần xuất hiện đầu tiên (một tệp có thể được
 * gắn cho nhiều dòng `pha_ma`/nhiều phòng).
 *
 * @param {{anhPhong?: Array<object>, tienNghi?: Array<object>}} input `anhPhong` là rows thô của
 *   `hinhanhphong`; `tienNghi` là kết quả `groupTienNghi` (mỗi tiện nghi có `anh_list`)
 * @returns {Array<{link: string, mota: string|null, anhchinh: boolean, nhan: string}>}
 */
function gopThuVienAnhPhong({ anhPhong = [], tienNghi = [] } = {}) {
  const daCo = new Set();
  const ketQua = [];

  const them = (link, mota, anhchinh, nhan) => {
    if (typeof link !== 'string') return;
    const duongDan = link.trim();
    if (!duongDan || daCo.has(duongDan)) return;

    daCo.add(duongDan);
    ketQua.push({
      link: duongDan,
      mota: mota || null,
      anhchinh: Boolean(anhchinh),
      nhan,
    });
  };

  for (const anh of Array.isArray(anhPhong) ? anhPhong : []) {
    them(anh?.haphong_link, anh?.haphong_mota, anh?.haphong_anhchinh, '');
  }

  for (const item of Array.isArray(tienNghi) ? tienNghi : []) {
    const nhan = `Tiện nghi: ${item?.tn_ten || 'Không tên'}`;
    for (const anh of Array.isArray(item?.anh_list) ? item.anh_list : []) {
      them(anh?.link, anh?.mota, anh?.anhchinh, nhan);
    }
  }

  return ketQua;
}

/** Gom rows của một phòng (ảnh phòng / ảnh tiện nghi) theo `phong_ma`. */
function gomTheoPhong(rows) {
  const theoPhong = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const phongMa = row?.phong_ma;
    if (!phongMa) continue;
    if (!theoPhong.has(phongMa)) theoPhong.set(phongMa, []);
    theoPhong.get(phongMa).push(row);
  }
  return theoPhong;
}

/**
 * Thư viện ảnh cho **nhiều phòng trong một trang** danh sách (UC-KH-PHONG-01 §5).
 *
 * Model trả hai tập rows của cả trang (một truy vấn ảnh phòng + một truy vấn ảnh tiện nghi,
 * `PERF-07`), service gọi hàm này để mỗi phòng có thư viện giống hệt trang chi tiết. Tiện nghi
 * của từng phòng được gộp bằng `groupTienNghi` nên một tiện nghi nhiều ảnh vẫn chỉ một mục.
 *
 * @param {{anhPhongRows?: Array<object>, tienNghiRows?: Array<object>}} input
 * @returns {Map<string, Array<object>>} `phong_ma` → thư viện ảnh; phòng không có ảnh nào sẽ
 *   **không** có trong Map (nơi gọi tự dùng `?? []`)
 */
function gomThuVienTheoPhong({ anhPhongRows = [], tienNghiRows = [] } = {}) {
  const anhTheoPhong = gomTheoPhong(anhPhongRows);
  const tnTheoPhong = new Map();
  for (const row of Array.isArray(tienNghiRows) ? tienNghiRows : []) {
    const phongMa = row?.phong_ma;
    if (!phongMa) continue;
    if (!tnTheoPhong.has(phongMa)) tnTheoPhong.set(phongMa, []);
    tnTheoPhong.get(phongMa).push(row);
  }

  const ketQua = new Map();
  const danhSachPhong = new Set([...anhTheoPhong.keys(), ...tnTheoPhong.keys()]);

  for (const phongMa of danhSachPhong) {
    const thuVien = gopThuVienAnhPhong({
      anhPhong: anhTheoPhong.get(phongMa) ?? [],
      tienNghi: groupTienNghi(tnTheoPhong.get(phongMa) ?? []),
    });
    if (thuVien.length) ketQua.set(phongMa, thuVien);
  }

  return ketQua;
}

module.exports = { gopThuVienAnhPhong, gomThuVienTheoPhong };
