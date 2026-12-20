// src/services/san/trangThaiPhongService.js
const db = require('../../config/db');
const TrangThaiPhongModel = require('../../models/san/trangThaiPhongModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { TTP_VO_HIEU } = require('../../shared/utils/phongVohieu');

const TABLE = 'trang_thai_phong';
const COLUMN = 'ttp_ma';
const PREFIX = 'TTP';
const PAD = 2;

/**
 * `TTP04 "Vô Hiệu"` là **trạng thái hệ thống**: lưới tra cứu ghi/xoá dòng của nó khi khách sạn
 * vô hiệu/mở lại phòng (`UC-KS-VOHIEU-01`, `VH-08`). Đổi tên thì lưới hiện sai nhãn, xoá thì
 * mọi phòng đang vô hiệu mất trạng thái — nên chặn cả hai, không dựa vào FK.
 */
const MA_HE_THONG = {
  [TTP_VO_HIEU]: 'Vô Hiệu',
};

/** Chặn sửa/xoá mã trạng thái hệ thống (`VH-08`). */
function assertKhongPhaiMaHeThong(id, hanhDong) {
  if (!MA_HE_THONG[id]) return;
  throw new AppError(
    'CONFLICT',
    409,
    `"${MA_HE_THONG[id]}" (${id}) là trạng thái hệ thống dùng cho vô hiệu phòng — không thể ${hanhDong}.`
  );
}

const TrangThaiPhongService = {
  /** Danh sách phân trang phía server (FE-PAG-01). */
  getPage: async (query) => {
    const { items, total } = await TrangThaiPhongModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  /** Tra cứu cho dropdown — không phân trang (§6.5). */
  getAll: async () => TrangThaiPhongModel.getAllForLookup(),

  getById: async (id) => {
    const item = await TrangThaiPhongModel.getById(id);
    if (!item) throw AppError.notFound('Không tìm thấy trạng thái phòng');
    return item;
  },

  create: async (payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const ma = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await TrangThaiPhongModel.insert({ ...payload, ttp_ma: ma }, client);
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
    await TrangThaiPhongService.getById(id);
    assertKhongPhaiMaHeThong(id, 'sửa');
    return TrangThaiPhongModel.update(id, payload);
  },

  delete: async (id) => {
    await TrangThaiPhongService.getById(id);
    assertKhongPhaiMaHeThong(id, 'xoá');
    try {
      return await TrangThaiPhongModel.remove(id);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xóa vì trạng thái đang được chi tiết phòng sử dụng');
      }
      throw error;
    }
  },
};

module.exports = TrangThaiPhongService;
