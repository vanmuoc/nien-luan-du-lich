// src/services/khachsan/dichVuKSHinhAnhService.js
const db = require('../../config/db');
const DichVuKSModel = require('../../models/khachsan/dichVuKSModel');
const DichVuKSHinhAnhModel = require('../../models/khachsan/dichVuKSHinhAnhModel');
const { AppError } = require('../../shared/errors/AppError');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { removeUploadedFile } = require('../../shared/utils/fileStorage');

const TABLE = 'dichvuks_hinhanh';
const COLUMN = 'dvksha_ma';
const PREFIX = 'DVKSHA';
const PAD = 4;

/** Dịch vụ phải thuộc khách sạn đang đăng nhập trước khi chạm ảnh (BE-AUTH-10). */
async function assertOwned(ksMa, dvksMa) {
  const dichVu = await DichVuKSModel.findOwned(dvksMa, ksMa);
  if (!dichVu) throw AppError.notFound('Không tìm thấy dịch vụ');
  return dichVu;
}

async function inTransaction(work) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

const DichVuKSHinhAnhService = {
  list: async (ksMa, dvksMa) => {
    await assertOwned(ksMa, dvksMa);
    return DichVuKSHinhAnhModel.getByDvks(dvksMa);
  },

  /** Ảnh đầu tiên tự thành ảnh chính nếu client không chỉ định. */
  create: async (ksMa, dvksMa, payload) => {
    await assertOwned(ksMa, dvksMa);

    return inTransaction(async (client) => {
      const total = await DichVuKSHinhAnhModel.countByDvks(dvksMa, client);
      const isMain = payload.dvksha_anhchinh || total === 0;
      const ma = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);

      const row = await DichVuKSHinhAnhModel.insert(
        { ...payload, dvksha_ma: ma, dvks_ma: dvksMa, dvksha_anhchinh: isMain },
        client
      );
      if (isMain) await DichVuKSHinhAnhModel.clearMain(dvksMa, ma, client);
      return row;
    });
  },

  update: async (ksMa, dvksMa, id, payload) => {
    await assertOwned(ksMa, dvksMa);
    const current = await DichVuKSHinhAnhModel.getById(id, dvksMa);
    if (!current) throw AppError.notFound('Không tìm thấy ảnh');

    const row = await inTransaction(async (client) => {
      const updated = await DichVuKSHinhAnhModel.update(id, payload, client);
      if (payload.dvksha_anhchinh) {
        await DichVuKSHinhAnhModel.clearMain(dvksMa, id, client);
      }
      return updated;
    });

    if (current.dvksha_link && current.dvksha_link !== payload.dvksha_link) {
      removeUploadedFile(current.dvksha_link);
    }
    return row;
  },

  delete: async (ksMa, dvksMa, id) => {
    await assertOwned(ksMa, dvksMa);
    const current = await DichVuKSHinhAnhModel.getById(id, dvksMa);
    if (!current) throw AppError.notFound('Không tìm thấy ảnh');

    await inTransaction(async (client) => {
      await DichVuKSHinhAnhModel.remove(id, client);
      if (!current.dvksha_anhchinh) return;

      // Ảnh chính vừa bị xoá ⇒ nâng ảnh còn lại đầu tiên làm ảnh chính.
      const [next] = await DichVuKSHinhAnhModel.getByDvks(dvksMa, client);
      if (next) {
        await DichVuKSHinhAnhModel.update(
          next.dvksha_ma,
          { ...next, dvksha_anhchinh: true },
          client
        );
      }
    });

    removeUploadedFile(current.dvksha_link);
  },
};

module.exports = DichVuKSHinhAnhService;
