// src/services/san/nganHangService.js
const db = require('../../config/db');
const NganHangModel = require('../../models/san/nganHangModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { removeUploadedFile } = require('../../shared/utils/fileStorage');

const TABLE = 'nganhang';
const COLUMN = 'nhg_ma';
const PREFIX = 'NHG';
const PAD = 2;

const NganHangService = {
  /** Danh sách phân trang phía server (FE-PAG-01). */
  getPage: async (query) => {
    const { items, total } = await NganHangModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  /** Tra cứu cho dropdown — không phân trang (§6.5). */
  getAll: async () => NganHangModel.getAllForLookup(),

  getById: async (id) => {
    const item = await NganHangModel.getById(id);
    if (!item) throw AppError.notFound('Không tìm thấy ngân hàng');
    return item;
  },

  create: async (payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const ma = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await NganHangModel.insert({ ...payload, nhg_ma: ma }, client);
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
    const current = await NganHangService.getById(id);
    const row = await NganHangModel.update(id, payload);

    // Thay logo mới thì xoá file cũ, tránh rác trong public/uploads
    if (payload.nhg_logo && current.nhg_logo && payload.nhg_logo !== current.nhg_logo) {
      removeUploadedFile(current.nhg_logo);
    }
    return row;
  },

  delete: async (id) => {
    const current = await NganHangService.getById(id);
    try {
      const row = await NganHangModel.remove(id);
      removeUploadedFile(current.nhg_logo);
      return row;
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xóa vì ngân hàng đang được sử dụng');
      }
      throw error;
    }
  },
};

module.exports = NganHangService;
