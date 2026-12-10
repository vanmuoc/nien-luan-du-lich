// src/services/san/nganhDichVuService.js
const db = require('../../config/db');
const NganhDichVuModel = require('../../models/san/nganhDichVuModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');

const TABLE = 'nganhdichvu';
const COLUMN = 'ndv_ma';
const PREFIX = 'NDV_';
const PAD = 4; // NDV_ + 4 chữ số = 10 ký tự (đúng varchar(10))
const MAX_LEVEL = 5;

const NganhDichVuService = {
  /** Cây ngành hàng kèm phí gần nhất của sàn đang đăng nhập. */
  getTree: async (stmdtlMa) => NganhDichVuModel.getTreeBySan(stmdtlMa),

  /** Tra cứu phẳng cho dropdown (không phân trang, trần 1000 dòng). */
  getLookup: async () => NganhDichVuModel.getAllForLookup(),

  getLeafNodes: async () => NganhDichVuModel.getLeafNodes(),

  getById: async (id) => {
    const item = await NganhDichVuModel.getById(id);
    if (!item) throw AppError.notFound('Không tìm thấy ngành dịch vụ');
    return item;
  },

  create: async (payload) => {
    if (payload.ndv_cha) {
      const parent = await NganhDichVuModel.getById(payload.ndv_cha);
      if (!parent) {
        throw AppError.validation([{ field: 'ndv_cha', message: 'Ngành cha không tồn tại' }]);
      }
      const parentLevel = await NganhDichVuModel.getLevel(parent.ndv_ma);
      if (parentLevel >= MAX_LEVEL) {
        throw AppError.validation([
          { field: 'ndv_cha', message: `Chỉ cho phép tối đa ${MAX_LEVEL} cấp ngành hàng` },
        ]);
      }
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const ma = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await NganhDichVuModel.insert({ ...payload, ndv_ma: ma }, client);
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
    const current = await NganhDichVuService.getById(id);

    if (payload.ndv_cha) {
      if (payload.ndv_cha === id) {
        throw AppError.validation([{ field: 'ndv_cha', message: 'Không thể chọn chính nó làm ngành cha' }]);
      }
      const parent = await NganhDichVuModel.getById(payload.ndv_cha);
      if (!parent) {
        throw AppError.validation([{ field: 'ndv_cha', message: 'Ngành cha không tồn tại' }]);
      }
      if (await NganhDichVuModel.isDescendant(id, payload.ndv_cha)) {
        throw AppError.validation([{ field: 'ndv_cha', message: 'Không thể chuyển vào cây con của chính nó' }]);
      }

      const parentLevel = await NganhDichVuModel.getLevel(parent.ndv_ma);
      const height = await NganhDichVuModel.getSubtreeHeight(id);
      if (parentLevel + height > MAX_LEVEL) {
        throw AppError.validation([
          { field: 'ndv_cha', message: `Cây ngành hàng vượt quá ${MAX_LEVEL} cấp` },
        ]);
      }
    }

    return NganhDichVuModel.update(id, {
      ndv_ten: payload.ndv_ten ?? current.ndv_ten,
      ndv_mota: payload.ndv_mota !== undefined ? payload.ndv_mota : current.ndv_mota,
      ndv_icon: payload.ndv_icon !== undefined ? payload.ndv_icon : current.ndv_icon,
      ndv_cha: payload.ndv_cha !== undefined ? payload.ndv_cha : current.ndv_cha,
    });
  },

  delete: async (id) => {
    await NganhDichVuService.getById(id);

    if (await NganhDichVuModel.hasChildren(id)) {
      throw new AppError('CONFLICT', 409, 'Ngành hàng còn cấp con, không thể xoá');
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const row = await NganhDichVuModel.remove(id, client);
      await client.query('COMMIT');
      return row;
    } catch (error) {
      await client.query('ROLLBACK');
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Ngành hàng đang được sử dụng, không thể xoá');
      }
      throw error;
    } finally {
      client.release();
    }
  },
};

module.exports = NganhDichVuService;
