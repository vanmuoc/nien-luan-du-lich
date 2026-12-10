// src/services/san/loaiDichVuKSService.js
const db = require('../../config/db');
const LoaiDichVuKSModel = require('../../models/san/loaiDichVuKSModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');

const TABLE = 'loaidichvuks';
const COLUMN = 'ldvks_ma';
const PREFIX = 'LDVKS';
const PAD = 2;

const LoaiDichVuKSService = {
  /** Danh sách phân trang phía server (FE-PAG-01). */
  getPage: async (query) => {
    const { items, total } = await LoaiDichVuKSModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  /** Tra cứu cho dropdown — không phân trang (§6.5). */
  getAll: async () => LoaiDichVuKSModel.getAllForLookup(),

  getById: async (id) => {
    const item = await LoaiDichVuKSModel.getById(id);
    if (!item) throw AppError.notFound('Không tìm thấy loại dịch vụ');
    return item;
  },

  create: async (payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const ma = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await LoaiDichVuKSModel.insert({ ...payload, ldvks_ma: ma }, client);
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
    await LoaiDichVuKSService.getById(id);
    return LoaiDichVuKSModel.update(id, payload);
  },

  delete: async (id) => {
    await LoaiDichVuKSService.getById(id);
    try {
      return await LoaiDichVuKSModel.remove(id);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xóa vì loại dịch vụ đang được dùng bởi dịch vụ khách sạn');
      }
      throw error;
    }
  },
};

module.exports = LoaiDichVuKSService;
