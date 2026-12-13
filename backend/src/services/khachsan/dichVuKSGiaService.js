// src/services/khachsan/dichVuKSGiaService.js
const db = require('../../config/db');
const DichVuKSModel = require('../../models/khachsan/dichVuKSModel');
const DichVuKSGiaModel = require('../../models/khachsan/dichVuKSGiaModel');
const { AppError } = require('../../shared/errors/AppError');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');

const TABLE = 'gia_dich_vu';
const COLUMN = 'gdv_ma';
const PREFIX = 'GDV';
const PAD = 7;

/** Dịch vụ phải thuộc khách sạn đang đăng nhập trước khi chạm bảng giá (BE-AUTH-10). */
async function assertOwned(ksMa, dvksMa) {
  const dichVu = await DichVuKSModel.findOwned(dvksMa, ksMa);
  if (!dichVu) throw AppError.notFound('Không tìm thấy dịch vụ');
  return dichVu;
}

const DichVuKSGiaService = {
  list: async (ksMa, dvksMa) => {
    await assertOwned(ksMa, dvksMa);
    return DichVuKSGiaModel.getByDvks(dvksMa);
  },

  create: async (ksMa, dvksMa, payload) => {
    await assertOwned(ksMa, dvksMa);
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const ma = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await DichVuKSGiaModel.insert(
        { ...payload, gdv_ma: ma, dvks_ma: dvksMa },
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

  update: async (ksMa, dvksMa, id, payload) => {
    await assertOwned(ksMa, dvksMa);
    const current = await DichVuKSGiaModel.getById(id, dvksMa);
    if (!current) throw AppError.notFound('Không tìm thấy mốc giá');

    return DichVuKSGiaModel.update(id, payload);
  },

  delete: async (ksMa, dvksMa, id) => {
    await assertOwned(ksMa, dvksMa);
    const current = await DichVuKSGiaModel.getById(id, dvksMa);
    if (!current) throw AppError.notFound('Không tìm thấy mốc giá');

    await DichVuKSGiaModel.remove(id);
  },
};

module.exports = DichVuKSGiaService;
