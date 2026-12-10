// src/services/san/tienNghiService.js
const db = require('../../config/db');
const TienNghiModel = require('../../models/san/tienNghiModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');

const TABLE = 'tien_nghi';
const COLUMN = 'tn_ma';
const PREFIX = 'TNP';
const PAD = 3;

const TienNghiService = {
  /** Danh sách phân trang phía server (FE-PAG-01). */
  getPage: async (query) => {
    const { items, total } = await TienNghiModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  /** Tra cứu cho dropdown — không phân trang (§6.5). */
  getAll: async () => TienNghiModel.getAllForLookup(),

  getById: async (id) => {
    const item = await TienNghiModel.getById(id);
    if (!item) throw AppError.notFound('Không tìm thấy tiện nghi');
    return item;
  },

  create: async (payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const ma = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await TienNghiModel.insert({ ...payload, tn_ma: ma }, client);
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
    await TienNghiService.getById(id);
    return TienNghiModel.update(id, payload);
  },

  delete: async (id) => {
    await TienNghiService.getById(id);
    try {
      return await TienNghiModel.remove(id);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xóa vì tiện nghi đang được gán cho phòng hoặc sảnh');
      }
      throw error;
    }
  },
};

module.exports = TienNghiService;
