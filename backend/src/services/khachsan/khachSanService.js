// src/services/khachsan/khachSanService.js
const KhachSanModel = require('../../models/khachsan/khachSanModel');
const { buildMeta } = require('../../shared/utils/paging');

const KhachSanService = {
  /** Danh sách khách sạn cho admin, phân trang phía server (PERF-07). */
  getPage: async (query) => {
    const { items, total } = await KhachSanModel.getPageForAdmin(query);
    return { items, meta: buildMeta(query, total) };
  },
};

module.exports = KhachSanService;
