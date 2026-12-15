// src/services/khachsan/danhMucDichVuKSService.js
const db = require('../../config/db');
const DanhMucDichVuKSModel = require('../../models/khachsan/danhMucDichVuKSModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { removeUploadedFile } = require('../../shared/utils/fileStorage');
const { buildMeta } = require('../../shared/utils/paging');

const TABLE = 'danhmucdichvuks';
const COLUMN = 'dmdvks_ma';
const PREFIX = 'DVKS';
const PAD = 6;

const DanhMucDichVuKSService = {
  getAll: async (ksMa) => DanhMucDichVuKSModel.getByKsMa(ksMa),

  /** Danh sách phân trang phía server (PERF-07). */
  getPage: async (ksMa, query) => {
    const { items, total } = await DanhMucDichVuKSModel.getPage({ ...query, ksMa });
    return { items, meta: buildMeta(query, total) };
  },

  create: async (ksMa, payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const ma = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await DanhMucDichVuKSModel.insert(
        { ...payload, dmdvks_ma: ma, ks_ma: ksMa },
        client
      );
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
    const current = await DanhMucDichVuKSModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy danh mục dịch vụ');

    const row = await DanhMucDichVuKSModel.update(id, payload);
    // Chỉ xoá tệp cũ khi client thực sự gửi icon khác; không gửi thì giữ nguyên cả DB lẫn tệp.
    const iconChanged =
      Object.prototype.hasOwnProperty.call(payload, 'dmdvks_icon') &&
      current.dmdvks_icon &&
      payload.dmdvks_icon !== current.dmdvks_icon;
    if (iconChanged) removeUploadedFile(current.dmdvks_icon);
    return row;
  },

  delete: async (ksMa, id) => {
    const current = await DanhMucDichVuKSModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy danh mục dịch vụ');

    try {
      await DanhMucDichVuKSModel.remove(id);
      removeUploadedFile(current.dmdvks_icon);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError(
          'FK_CONSTRAINT',
          409,
          'Không thể xóa danh mục dịch vụ vì còn dữ liệu liên quan'
        );
      }
      throw error;
    }
  },
};

module.exports = DanhMucDichVuKSService;
