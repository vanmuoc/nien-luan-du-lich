// src/services/khachsan/danhMucPhongService.js
const db = require('../../config/db');
const DanhMucPhongModel = require('../../models/khachsan/danhMucPhongModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { removeUploadedFile } = require('../../shared/utils/fileStorage');
const { buildMeta } = require('../../shared/utils/paging');

const TABLE = 'danhmucphong';
const COLUMN = 'dmp_ma';
const PREFIX = 'DMP';
const PAD = 7;

const DanhMucPhongService = {
  getAll: async (ksMa) => DanhMucPhongModel.getByKsMa(ksMa),

  /** Danh sách phân trang phía server (PERF-07). */
  getPage: async (ksMa, query) => {
    const { items, total } = await DanhMucPhongModel.getPage({ ...query, ksMa });
    return { items, meta: buildMeta(query, total) };
  },

  create: async (ksMa, payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const dmpMa = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await DanhMucPhongModel.insert({ ...payload, dmp_ma: dmpMa, ks_ma: ksMa }, client);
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
    const current = await DanhMucPhongModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy danh mục phòng');

    const row = await DanhMucPhongModel.update(id, payload);
    if (payload.dmp_icon && current.dmp_icon && payload.dmp_icon !== current.dmp_icon) {
      removeUploadedFile(current.dmp_icon);
    }
    return row;
  },

  delete: async (ksMa, id) => {
    const current = await DanhMucPhongModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy danh mục phòng');

    try {
      await DanhMucPhongModel.remove(id);
      removeUploadedFile(current.dmp_icon);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError(
          'FK_CONSTRAINT',
          409,
          'Không thể xóa danh mục phòng vì còn phòng hoặc dữ liệu liên quan'
        );
      }
      throw error;
    }
  },
};

module.exports = DanhMucPhongService;
