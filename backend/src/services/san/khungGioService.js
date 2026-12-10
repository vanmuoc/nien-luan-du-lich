// src/services/san/khungGioService.js
const db = require('../../config/db');
const KhungGioModel = require('../../models/san/khungGioModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { buildMeta } = require('../../shared/utils/paging');

const TABLE = 'phong_khung_gio';
const COLUMN = 'kg_ma';
const PREFIX = 'KG';
const PAD = 8;

const KhungGioService = {
  getAll: async (ksMa) => KhungGioModel.getByKs(ksMa),

  /** Danh sách phân trang phía server (PERF-07). */
  getPage: async (ksMa, query) => {
    const { items, total } = await KhungGioModel.getPage({ ...query, ksMa });
    return { items, meta: buildMeta(query, total) };
  },

  create: async (ksMa, payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const kgMa = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await KhungGioModel.insert({ ...payload, kg_ma: kgMa, ks_ma: ksMa }, client);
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
    const current = await KhungGioModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy khung giờ');
    return KhungGioModel.update(id, payload);
  },

  delete: async (ksMa, id) => {
    const current = await KhungGioModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy khung giờ');

    try {
      await KhungGioModel.remove(id);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError(
          'FK_CONSTRAINT',
          409,
          'Không thể xóa khung giờ vì đang được dùng trong bảng giá'
        );
      }
      throw error;
    }
  },
};

module.exports = KhungGioService;
