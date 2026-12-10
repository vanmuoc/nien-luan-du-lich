// src/services/san/loaiPhongService.js
const db = require('../../config/db');
const LoaiPhongModel = require('../../models/san/loaiPhongModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');

const TABLE = 'loaiphong';
const COLUMN = 'lp_ma';
const PREFIX = 'LP';
const PAD = 2;

const LoaiPhongService = {
  /** Danh sách phân trang phía server (FE-PAG-01). */
  getPage: async (query) => {
    const { items, total } = await LoaiPhongModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  /** Tra cứu cho dropdown — không phân trang (§6.5). */
  getAll: async () => LoaiPhongModel.getAllForLookup(),

  getById: async (id) => {
    const item = await LoaiPhongModel.getById(id);
    if (!item) throw AppError.notFound('Không tìm thấy loại phòng');
    return item;
  },

  create: async (payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const ma = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await LoaiPhongModel.insert({ ...payload, lp_ma: ma }, client);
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
    await LoaiPhongService.getById(id);
    return LoaiPhongModel.update(id, payload);
  },

  delete: async (id) => {
    await LoaiPhongService.getById(id);
    try {
      return await LoaiPhongModel.remove(id);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xóa vì loại phòng đang được dùng bởi phòng');
      }
      throw error;
    }
  },
};

module.exports = LoaiPhongService;
