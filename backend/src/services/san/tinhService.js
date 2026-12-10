// src/services/san/tinhService.js
const db = require('../../config/db');
const TinhModel = require('../../models/san/tinhModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');

const TinhService = {
  /** Danh sách phân trang phía server (FE-PAG-01, PERF-07). */
  getPage: async (query) => {
    const { items, total } = await TinhModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  /** Bảng tra cứu cho dropdown — không phân trang (§6.5). */
  getAll: async () => TinhModel.getAllForLookup(),

  getById: async (id) => {
    const item = await TinhModel.getById(id);
    if (!item) throw AppError.notFound('Không tìm thấy tỉnh');
    return item;
  },

  create: async (payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      let ma = payload.th_ma;
      if (ma) {
        const existed = await TinhModel.getById(ma);
        if (existed) throw AppError.duplicate('Mã tỉnh đã tồn tại');
      } else {
        // Mã tỉnh giữ đúng quy ước dữ liệu hiện có: 2 chữ số ("01".."96")
        ma = await nextCodeWithLock(client, '', 'tinh', 'th_ma', 2);
      }

      const row = await TinhModel.insert({ ...payload, th_ma: ma }, client);
      await client.query('COMMIT');
      return row;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  update: async (id, payload) => {
    await TinhService.getById(id);
    return TinhModel.update(id, payload);
  },

  delete: async (id) => {
    await TinhService.getById(id);
    try {
      return await TinhModel.remove(id);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xóa vì tỉnh đang có xã trực thuộc');
      }
      throw error;
    }
  },
};

module.exports = TinhService;
