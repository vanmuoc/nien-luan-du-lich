// src/services/san/khungGioService.js
const db = require('../../config/db');
const KhungGioModel = require('../../models/san/khungGioModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { buildMeta } = require('../../shared/utils/paging');
const {
  timKhungGioChongNhau,
  gioNgan,
} = require('../../shared/utils/khungGioChongNhau');

const TABLE = 'phong_khung_gio';
const COLUMN = 'kg_ma';
const PREFIX = 'KG';
const PAD = 8;

/**
 * Cảnh báo khung giờ chồng lấn (UC-KS-KHUNGGIO-01): chặn lưu và chỉ rõ khung giờ
 * đang có bị đè, để khách sạn sửa ngay chứ không tạo hai giá cho cùng một khoảng giờ.
 */
const baoChongNhau = (moi, trung) =>
  new AppError('CONFLICT', 409, 'Khung giờ bị chồng lấn', [
    {
      field: 'kg_checkin',
      message:
        `Khung giờ ${gioNgan(moi.kg_checkin)}–${gioNgan(moi.kg_checkout)} chồng lên ` +
        `khung giờ "${trung.kg_ten}" (${gioNgan(trung.kg_checkin)}–${gioNgan(trung.kg_checkout)}). ` +
        'Chọn giờ khác hoặc sửa khung giờ đang có.',
    },
  ]);

/**
 * Chặn khi khung giờ mới chồng lên khung giờ khác của **cùng khách sạn**.
 * @param {string} ksMa
 * @param {{kg_checkin:string, kg_checkout:string}} payload
 * @param {string|null} boQuaKgMa mã đang sửa (bỏ qua chính nó)
 */
const assertKhongChongNhau = async (ksMa, payload, boQuaKgMa = null) => {
  const danhSach = await KhungGioModel.getByKs(ksMa);
  const trung = timKhungGioChongNhau(payload, danhSach, boQuaKgMa);
  if (trung) throw baoChongNhau(payload, trung);
};

const KhungGioService = {
  getAll: async (ksMa) => KhungGioModel.getByKs(ksMa),

  /** Danh sách phân trang phía server (PERF-07). */
  getPage: async (ksMa, query) => {
    const { items, total } = await KhungGioModel.getPage({ ...query, ksMa });
    return { items, meta: buildMeta(query, total) };
  },

  create: async (ksMa, payload) => {
    await assertKhongChongNhau(ksMa, payload);
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const kgMa = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await KhungGioModel.insert({ ...payload, kg_ma: kgMa, ks_ma: ksMa }, client);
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
    const current = await KhungGioModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy khung giờ');
    await assertKhongChongNhau(ksMa, payload, id);
    return KhungGioModel.update(id, payload);
  },

  delete: async (ksMa, id) => {
    const current = await KhungGioModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy khung giờ');

    try {
      await KhungGioModel.remove(id);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError(
          'FK_CONSTRAINT',
          409,
          'Không thể xóa khung giờ vì đang được dùng trong bảng giá hoặc trạng thái vô hiệu phòng'
        );
      }
      throw error;
    }
  },
};

module.exports = KhungGioService;
