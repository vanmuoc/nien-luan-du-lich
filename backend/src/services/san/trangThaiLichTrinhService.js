// src/services/san/trangThaiLichTrinhService.js
const db = require('../../config/db');
const TrangThaiLichTrinhModel = require('../../models/san/trangThaiLichTrinhModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { removeUploadedFile } = require('../../shared/utils/fileStorage');

const TABLE = 'trangthailichtrinh';
const COLUMN = 'ttlt_ma';
const PREFIX = 'TTLT';
const PAD = 2;

const TrangThaiLichTrinhService = {
  /** Danh sách phân trang phía server (FE-PAG-01). */
  getPage: async (query) => {
    const { items, total } = await TrangThaiLichTrinhModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  /** Tra cứu cho dropdown — không phân trang (§6.5). */
  getAll: async () => TrangThaiLichTrinhModel.getAllForLookup(),

  getById: async (id) => {
    const item = await TrangThaiLichTrinhModel.getById(id);
    if (!item) throw AppError.notFound('Không tìm thấy trạng thái lịch trình');
    return item;
  },

  create: async (payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const ma = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await TrangThaiLichTrinhModel.insert({ ...payload, ttlt_ma: ma }, client);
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
    const current = await TrangThaiLichTrinhService.getById(id);
    const row = await TrangThaiLichTrinhModel.update(id, payload);

    // Thay icon mới thì xoá file cũ, tránh rác trong public/uploads
    if (payload.ttlt_icon && current.ttlt_icon && payload.ttlt_icon !== current.ttlt_icon) {
      removeUploadedFile(current.ttlt_icon);
    }
    return row;
  },

  delete: async (id) => {
    const current = await TrangThaiLichTrinhService.getById(id);
    try {
      const row = await TrangThaiLichTrinhModel.remove(id);
      removeUploadedFile(current.ttlt_icon);
      return row;
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xóa vì trạng thái đang được lịch trình sử dụng');
      }
      throw error;
    }
  },
};

module.exports = TrangThaiLichTrinhService;
