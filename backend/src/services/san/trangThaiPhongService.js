// src/services/san/trangThaiPhongService.js
const db = require('../../config/db');
const TrangThaiPhongModel = require('../../models/san/trangThaiPhongModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');

const TABLE = 'trang_thai_phong';
const COLUMN = 'ttp_ma';
const PREFIX = 'TTP';
const PAD = 2;

const TrangThaiPhongService = {
  /** Danh sách phân trang phía server (FE-PAG-01). */
  getPage: async (query) => {
    const { items, total } = await TrangThaiPhongModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  /** Tra cứu cho dropdown — không phân trang (§6.5). */
  getAll: async () => TrangThaiPhongModel.getAllForLookup(),

  getById: async (id) => {
    const item = await TrangThaiPhongModel.getById(id);
    if (!item) throw AppError.notFound('Không tìm thấy trạng thái phòng');
    return item;
  },

  create: async (payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const ma = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await TrangThaiPhongModel.insert({ ...payload, ttp_ma: ma }, client);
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
    await TrangThaiPhongService.getById(id);
    return TrangThaiPhongModel.update(id, payload);
  },

  delete: async (id) => {
    await TrangThaiPhongService.getById(id);
    try {
      return await TrangThaiPhongModel.remove(id);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xóa vì trạng thái đang được chi tiết phòng sử dụng');
      }
      throw error;
    }
  },
};

module.exports = TrangThaiPhongService;
