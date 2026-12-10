// src/services/san/xaService.js
const db = require('../../config/db');
const XaModel = require('../../models/san/xaModel');
const TinhModel = require('../../models/san/tinhModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');

const XaService = {
  /** Danh sách phân trang phía server, lọc theo tỉnh + tên (FE-PAG-01). */
  getPage: async (query) => {
    const { items, total } = await XaModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  /** Tra cứu xã của một tỉnh cho dropdown — không phân trang (§6.5). */
  getAll: async (thMa) => XaModel.getAllByTinh(thMa),

  getById: async (id) => {
    const item = await XaModel.getById(id);
    if (!item) throw AppError.notFound('Không tìm thấy xã');
    return item;
  },

  create: async (payload) => {
    const tinh = await TinhModel.getById(payload.th_ma);
    if (!tinh) {
      throw AppError.validation([{ field: 'th_ma', message: 'Tỉnh không tồn tại' }]);
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      let ma = payload.xa_ma;
      if (ma) {
        const existed = await XaModel.getById(ma);
        if (existed) throw AppError.duplicate('Mã xã đã tồn tại');
      } else {
        // Mã xã giữ đúng quy ước dữ liệu hiện có: 5 chữ số ("32248")
        ma = await nextCodeWithLock(client, '', 'xa', 'xa_ma', 5);
      }

      const row = await XaModel.insert({ ...payload, xa_ma: ma }, client);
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
    await XaService.getById(id);
    const tinh = await TinhModel.getById(payload.th_ma);
    if (!tinh) {
      throw AppError.validation([{ field: 'th_ma', message: 'Tỉnh không tồn tại' }]);
    }
    return XaModel.update(id, payload);
  },

  delete: async (id) => {
    await XaService.getById(id);
    try {
      return await XaModel.remove(id);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xóa vì xã đang được địa chỉ khách sạn sử dụng');
      }
      throw error;
    }
  },
};

module.exports = XaService;
