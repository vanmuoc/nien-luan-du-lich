// src/services/khachsan/tangService.js
const db = require('../../config/db');
const TangModel = require('../../models/khachsan/tangModel');
const KhuModel = require('../../models/khachsan/khuModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { buildMeta } = require('../../shared/utils/paging');

const TABLE = 'tang';
const COLUMN = 'tang_stt';
const PREFIX = 'TANG';
const PAD = 6;

/** Kiểm tra khu thuộc khách sạn đang đăng nhập. */
async function requireOwnedKhu(ksMa, khuMa) {
  const khu = await KhuModel.findOwned(khuMa, ksMa);
  if (!khu) throw AppError.notFound('Không tìm thấy khu');
  return khu;
}

const TangService = {
  getAll: async (ksMa, khuMa) => {
    await requireOwnedKhu(ksMa, khuMa);
    return TangModel.getByKhuMa(khuMa);
  },

  /** Danh sách phân trang phía server theo khu (PERF-07). */
  getPage: async (ksMa, query) => {
    await requireOwnedKhu(ksMa, query.khuMa);
    const { items, total } = await TangModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  /** Chi tiết một tầng kèm tên khu (dùng cho breadcrumb trang phòng). */
  getById: async (ksMa, id) => {
    const current = await TangModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy tầng');
    const khu = await KhuModel.findOwned(current.khu_ma, ksMa);
    return { ...current, khu_ten: khu?.khu_ten ?? '' };
  },

  create: async (ksMa, payload) => {
    await requireOwnedKhu(ksMa, payload.khu_ma);

    if (await TangModel.existsName(payload.khu_ma, payload.tang_ten)) {
      throw AppError.duplicate(`Tên tầng "${payload.tang_ten}" đã tồn tại trong khu`);
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const tangStt = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const thuTu = (await TangModel.getMaxThuTu(payload.khu_ma)) + 1;
      const row = await TangModel.insert(
        { tang_stt: tangStt, tang_ten: payload.tang_ten, khu_ma: payload.khu_ma, thu_tu: thuTu },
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

  /** Tạo nhanh dải tầng "Từ X đến Y" (tối đa max - min + 1 <= 200 tầng). */
  createBulk: async (ksMa, payload) => {
    await requireOwnedKhu(ksMa, payload.khu_ma);

    const from = payload.tu_tang;
    const to = payload.den_tang;
    const prefix = payload.tien_to || '';
    const suffix = payload.hau_to || '';

    const items = [];
    for (let index = from; index <= to; index += 1) {
      const ten = prefix || suffix ? `${prefix}${index}${suffix}` : String(index);
      if (await TangModel.existsName(payload.khu_ma, ten)) {
        throw AppError.duplicate(`Tầng "${ten}" đã tồn tại trong khu, vui lòng chọn khoảng khác`);
      }
      items.push({ ten });
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const baseThuTu = await TangModel.getMaxThuTu(payload.khu_ma);

      // Sinh mã một lần rồi tăng dần: trong cùng transaction bản ghi chưa ghi nên
      // gọi lại nextCode sẽ trả cùng một mã (BE-GEN-04).
      const firstCode = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const firstNumber = Number(firstCode.slice(PREFIX.length));

      const rows = items.map((item, index) => ({
        tang_stt: `${PREFIX}${String(firstNumber + index).padStart(PAD, '0')}`,
        tang_ten: item.ten,
        khu_ma: payload.khu_ma,
        thu_tu: baseThuTu + index + 1,
      }));

      const data = await TangModel.insertMany(rows, client);
      await client.query('COMMIT');
      return data;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  update: async (ksMa, id, payload) => {
    const current = await TangModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy tầng');

    if (await TangModel.existsName(current.khu_ma, payload.tang_ten, id)) {
      throw AppError.duplicate(`Tên tầng "${payload.tang_ten}" đã tồn tại trong khu`);
    }
    return TangModel.update(id, payload);
  },

  updateOrder: async (ksMa, id, thuTu) => {
    const current = await TangModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy tầng');
    return TangModel.updateOrder(id, thuTu);
  },

  delete: async (ksMa, id) => {
    const current = await TangModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy tầng');

    try {
      await TangModel.remove(id);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xóa tầng vì còn sảnh hoặc dữ liệu liên quan');
      }
      throw error;
    }
  },
};

module.exports = TangService;
