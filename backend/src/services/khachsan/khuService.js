// src/services/khachsan/khuService.js
const db = require('../../config/db');
const KhuModel = require('../../models/khachsan/khuModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { buildMeta } = require('../../shared/utils/paging');

const TABLE = 'khu';
const COLUMN = 'khu_ma';
const PREFIX = 'KHU';
const PAD = 7;

const KhuService = {
  /** Danh sách khu của khách sạn đang đăng nhập. */
  getAll: async (ksMa) => KhuModel.getByKsMa(ksMa),

  /** Danh sách phân trang phía server (PERF-07). */
  getPage: async (ksMa, query) => {
    const { items, total } = await KhuModel.getPage({ ...query, ksMa });
    return { items, meta: buildMeta(query, total) };
  },

  create: async (ksMa, payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const khuMa = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await KhuModel.insert({ ...payload, khu_ma: khuMa, ks_ma: ksMa }, client);
      await client.query('COMMIT');
      return row;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  update: async (ksMa, id, payload) => {
    const current = await KhuModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy khu');
    return KhuModel.update(id, payload);
  },

  delete: async (ksMa, id) => {
    const current = await KhuModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy khu');

    try {
      await KhuModel.remove(id);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xóa khu vì còn dữ liệu liên quan');
      }
      throw error;
    }
  },
};

module.exports = KhuService;
