// src/shared/utils/phongDienTich.js

/**
 * `phong.phong_dientich` là `numeric(5,1)` (migration 033, UC-KS-PHONG-03 §4).
 * Driver `pg` trả cột `numeric` dưới dạng **chuỗi** (`"42.7"`) còn cột `int` trả số,
 * nên map tại biên model để API luôn trả number cho client (hợp đồng dữ liệu
 * `{ "data": ... }` thống nhất giữa trang khách, khách sạn và sàn duyệt).
 *
 * Truy vấn không chọn cột này thì trả nguyên object (không thêm key rỗng).
 *
 * @param {object|null} row
 * @returns {object|null}
 */
function mapPhongDienTich(row) {
  if (!row || row.phong_dientich === undefined) return row;
  return {
    ...row,
    phong_dientich: row.phong_dientich === null ? null : Number(row.phong_dientich),
  };
}

module.exports = { mapPhongDienTich };
