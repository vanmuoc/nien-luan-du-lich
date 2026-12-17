// src/services/khachsan/hinhAnhKhachSanService.js
const db = require('../../config/db');
const HinhAnhKhachSanModel = require('../../models/khachsan/hinhAnhKhachSanModel');
const { AppError } = require('../../shared/errors/AppError');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { removeUploadedFile } = require('../../shared/utils/fileStorage');

/** Trần ảnh giới thiệu của một khách sạn (UC-KS-HINHANHKS-01 §4). */
const MAX_IMAGES_PER_HOTEL = 20;
const PREFIX = 'HKS';
const TABLE = 'hinhanhkhachsan';
const COLUMN = 'haks_ma';
const PAD = 7;

/** Mã ảnh khách sạn kế tiếp: HKS0000001 (cột varchar(10)). */
const newImageCode = (client) => nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);

/** Kiểm tra danh sách ảnh đầu vào của một lần thêm. */
function assertImages(images) {
  if (!Array.isArray(images) || images.length === 0) {
    throw AppError.validation([{ field: 'images', message: 'Vui lòng chọn ít nhất một ảnh' }]);
  }
}

/**
 * Thư viện ảnh giới thiệu của khách sạn (UC-KS-HINHANHKS-01).
 *
 * Khác ảnh phòng (UC-KS-PHONG-04): đổi ảnh khách sạn **không cần duyệt lại** — ảnh hiện ngay trên
 * trang công khai (chốt 17/12/2026). Mọi thao tác ghi đi qua transaction và chỉ trên ảnh của chính
 * khách sạn đang đăng nhập (`ks_ma` lấy từ token, không nhận từ client).
 */
const HinhAnhKhachSanService = {
  /** Toàn bộ ảnh giới thiệu của khách sạn đang đăng nhập. */
  getAll: async (ksMa) => HinhAnhKhachSanModel.listByHotel(ksMa),

  /**
   * Thêm nhiều ảnh. Ảnh đầu tiên tự thành ảnh chính nếu khách sạn chưa có ảnh chính; nếu client chỉ
   * định ảnh chính thì ảnh cũ mất cờ (một ảnh chính duy nhất — BE-BR-05 tinh thần chung).
   */
  addImages: async (ksMa, { images }) => {
    assertImages(images);

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await HinhAnhKhachSanModel.lockHotel(ksMa, client);

      const existing = await HinhAnhKhachSanModel.listByHotel(ksMa, client);
      if (existing.length + images.length > MAX_IMAGES_PER_HOTEL) {
        throw new AppError(
          'CONFLICT',
          409,
          `Mỗi khách sạn chỉ được tối đa ${MAX_IMAGES_PER_HOTEL} ảnh giới thiệu`
        );
      }

      const requestedMain = images.findIndex((image) => image.anhchinh === true);
      if (requestedMain >= 0) await HinhAnhKhachSanModel.clearMain(ksMa, client);

      let hasMain = existing.some((row) => row.haks_anhchinh === true);
      let nextOrder =
        existing.reduce((max, row) => Math.max(max, Number(row.haks_sothutu) || 0), -1) + 1;

      const results = [];
      for (const [index, image] of images.entries()) {
        const isMain = requestedMain >= 0 ? index === requestedMain : !hasMain && index === 0;
        if (isMain) hasMain = true;

        const row = await HinhAnhKhachSanModel.insert(
          {
            haks_ma: await newImageCode(client),
            ks_ma: ksMa,
            haks_link: image.link,
            haks_mota: image.mota,
            haks_anhchinh: isMain,
            haks_sothutu: nextOrder,
          },
          client
        );
        results.push(row);
        nextOrder += 1;
      }

      await client.query('COMMIT');
      return results;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /** Sửa mô tả hoặc đặt ảnh chính (một ảnh chính duy nhất). */
  updateImage: async (ksMa, haksMa, payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await HinhAnhKhachSanModel.lockHotel(ksMa, client);

      const image = await HinhAnhKhachSanModel.findOwnedImage(haksMa, ksMa, client);
      if (!image) throw AppError.notFound('Không tìm thấy ảnh khách sạn');

      if (payload.haks_anhchinh === true) {
        await HinhAnhKhachSanModel.clearMain(ksMa, client, haksMa);
      }

      const row = await HinhAnhKhachSanModel.update(client, haksMa, payload);
      await client.query('COMMIT');
      return row;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /** Đổi thứ tự ảnh trong thư viện của khách sạn. */
  updateOrder: async (ksMa, items) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await HinhAnhKhachSanModel.lockHotel(ksMa, client);

      const existing = await HinhAnhKhachSanModel.listByHotel(ksMa, client);
      const ownedIds = new Set(existing.map((row) => row.haks_ma));
      const invalid = items.find((item) => !ownedIds.has(item.haks_ma));
      if (invalid) {
        throw AppError.validation([
          { field: 'items', message: `Ảnh ${invalid.haks_ma} không thuộc khách sạn này` },
        ]);
      }

      for (const item of items) {
        await HinhAnhKhachSanModel.updateOrder(client, ksMa, item.haks_ma, item.haks_sothutu);
      }

      await client.query('COMMIT');
      return { message: 'Cập nhật thứ tự ảnh thành công' };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /** Xoá một ảnh; nếu là ảnh chính thì ảnh đầu còn lại nhận cờ chính. */
  removeImage: async (ksMa, haksMa) => {
    const client = await db.connect();
    let removed = null;

    try {
      await client.query('BEGIN');
      await HinhAnhKhachSanModel.lockHotel(ksMa, client);

      const image = await HinhAnhKhachSanModel.findOwnedImage(haksMa, ksMa, client);
      if (!image) throw AppError.notFound('Không tìm thấy ảnh khách sạn');

      removed = await HinhAnhKhachSanModel.remove(client, haksMa);
      if (removed?.haks_anhchinh) {
        await HinhAnhKhachSanModel.setFirstAsMain(client, ksMa);
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    // Dọn file vật lý sau khi transaction đã commit (không I/O trong transaction).
    if (removed?.haks_link) {
      const references = await HinhAnhKhachSanModel.countLinkReferences(removed.haks_link);
      if (references === 0) removeUploadedFile(removed.haks_link);
    }

    return removed;
  },
};

module.exports = HinhAnhKhachSanService;
