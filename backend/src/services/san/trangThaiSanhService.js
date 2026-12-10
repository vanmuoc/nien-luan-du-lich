// src/services/san/trangThaiSanhService.js
const db = require('../../config/db');
const TrangThaiSanhModel = require('../../models/san/trangThaiSanhModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');

const TABLE = 'trangthaisanh';
const COLUMN = 'tts_ma';
const PREFIX = 'TTS';
const PAD = 2;

const TrangThaiSanhService = {
  /** Danh sách phân trang phía server (FE-PAG-01). */
  getPage: async (query) => {
    const { items, total } = await TrangThaiSanhModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  /** Tra cứu cho dropdown — không phân trang (§6.5). */
  getAll: async () => TrangThaiSanhModel.getAllForLookup(),

  getById: async (id) => {
    const item = await TrangThaiSanhModel.getById(id);
    if (!item) throw AppError.notFound('Không tìm thấy trạng thái sảnh');
    return item;
  },

  create: async (payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const ma = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await TrangThaiSanhModel.insert({ ...payload, tts_ma: ma }, client);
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
    await TrangThaiSanhService.getById(id);
    return TrangThaiSanhModel.update(id, payload);
  },

  delete: async (id) => {
    await TrangThaiSanhService.getById(id);
    try {
      return await TrangThaiSanhModel.remove(id);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xóa vì trạng thái đang được chi tiết sảnh sử dụng');
      }
      throw error;
    }
  },
};

module.exports = TrangThaiSanhService;
