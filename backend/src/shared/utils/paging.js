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

module.exports = { parsePaging, buildMeta, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE };
