// src/shared/utils/paging.js
const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

/**
 * Chuẩn hóa query phân trang (FE-PAG-04, API-07).
 * Không tin client: luôn kẹp về khoảng hợp lệ.
 *
 * @param {{page?:string|number, pageSize?:string|number}} query
 * @returns {{page:number, pageSize:number, limit:number, offset:number}}
 */
function parsePaging(query = {}) {
  const rawPage = Number(query.page);
  const rawSize = Number(query.pageSize);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : DEFAULT_PAGE;
  const pageSizeRaw =
    Number.isFinite(rawSize) && rawSize > 0 ? Math.floor(rawSize) : DEFAULT_PAGE_SIZE;
  const pageSize = Math.min(pageSizeRaw, MAX_PAGE_SIZE);

  return { page, pageSize, limit: pageSize, offset: (page - 1) * pageSize };
}

/**
 * Đóng gói `meta` theo §6.2.
 * @param {{page:number, pageSize:number}} paging
 * @param {number} total
 */
function buildMeta(paging, total) {
  const totalPages = paging.pageSize > 0 ? Math.ceil(total / paging.pageSize) : 0;
  return {
    page: paging.page,
    pageSize: paging.pageSize,
    total,
    totalPages,
  };
}

/**
 * Chia danh sách **nhóm phòng** thành trang sao cho **không cắt nhóm** (`TON-29`).
 *
 * Mỗi trang nhận các nhóm liên tiếp cho tới khi đủ `kichThuoc` dòng; nhóm lớn hơn
 * `kichThuoc` vẫn nằm trọn một trang nên số dòng của trang có thể vượt ngân sách vài dòng
 * (ví dụ nhóm 21 phòng với `pageSize` 20 ⇒ trang đó 21 dòng).
 *
 * @param {{so_phong:number}[]} dsNhom nhóm theo đúng thứ tự hiển thị
 * @param {number} kichThuoc ngân sách dòng mỗi trang (`pageSize`)
 * @returns {{batDau:number, ketThuc:number, soDong:number}[]} mốc cắt của từng trang
 */
function chiaTrangTheoNhom(dsNhom = [], kichThuoc = DEFAULT_PAGE_SIZE) {
  const nganSach =
    Number(kichThuoc) > 0 ? Math.floor(Number(kichThuoc)) : DEFAULT_PAGE_SIZE;
  const trang = [];
  let i = 0;

  while (i < dsNhom.length) {
    const batDau = i;
    let soDong = 0;
    do {
      soDong += Math.max(0, Number(dsNhom[i].so_phong) || 0);
      i += 1;
    } while (i < dsNhom.length && soDong < nganSach);
    trang.push({ batDau, ketThuc: i, soDong });
  }

  return trang;
}

module.exports = {
  parsePaging,
  buildMeta,
  chiaTrangTheoNhom,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
};
