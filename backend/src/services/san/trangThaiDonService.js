// src/services/san/trangThaiDonService.js
const db = require('../../config/db');
const TrangThaiDonModel = require('../../models/san/trangThaiDonModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');

const TABLE = 'trangthaidon';
const COLUMN = 'ttd_ma';
const PREFIX = 'TTD';
const PAD = 2;

const TrangThaiDonService = {
  /** Danh sách phân trang phía server (FE-PAG-01). */
  getPage: async (query) => {
    const { items, total } = await TrangThaiDonModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  /** Tra cứu cho dropdown — không phân trang (§6.5). */
  getAll: async () => TrangThaiDonModel.getAllForLookup(),

  getById: async (id) => {
    const item = await TrangThaiDonModel.getById(id);
    if (!item) throw AppError.notFound('Không tìm thấy trạng thái đơn');
    return item;
  },

  create: async (payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const ma = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await TrangThaiDonModel.insert({ ...payload, ttd_ma: ma }, client);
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
    await TrangThaiDonService.getById(id);
    return TrangThaiDonModel.update(id, payload);
  },

  delete: async (id) => {
    await TrangThaiDonService.getById(id);
    try {
      return await TrangThaiDonModel.remove(id);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xóa vì trạng thái đang được hóa đơn sử dụng');
      }
      throw error;
    }
  },
};

module.exports = TrangThaiDonService;
