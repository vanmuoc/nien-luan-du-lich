// src/services/khachsan/hinhAnhPhongService.js
const db = require('../../config/db');
const HinhAnhPhongModel = require('../../models/khachsan/hinhAnhPhongModel');
const { AppError } = require('../../shared/errors/AppError');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { removeUploadedFile } = require('../../shared/utils/fileStorage');
const { phaiDuyetLai } = require('../../shared/utils/duyetPhongTrangThai');

const MAX_IMAGES_PER_ROOM = 20;
const PREFIX = 'HP';
const TABLE = 'hinhanhphong';
const COLUMN = 'haphong_ma';
const PAD = 7;

const LY_DO_DOI_ANH = 'Tự động chuyển sang chờ duyệt do có cập nhật ảnh phòng.';

/**
 * Phòng vật lý trong nhóm: không có ảnh riêng, kế thừa của phòng đại diện.
 * Mọi thao tác ghi ảnh phải thực hiện ở phòng đại diện.
 */
function isPhysicalRoom(room) {
  return Boolean(room?.nhom_phong_ma) && !room?.is_dai_dien && Boolean(room?.dai_dien_ma);
}

/** Chặn ghi ảnh trên phòng vật lý (409) và trả về phòng được phép ghi. */
async function resolveWritableRoom(client, phongMa) {
  const room = await HinhAnhPhongModel.getRoomGroup(client, phongMa);
  if (isPhysicalRoom(room)) {
    throw new AppError(
      'CONFLICT',
      409,
      'Đây là phòng vật lý; chỉ phòng đại diện của nhóm mới được thay đổi ảnh phòng'
    );
  }
  return phongMa;
}

/**
 * Cập nhật ảnh phòng ⇒ chỉ phòng **Đã duyệt** mới phải duyệt lại (`BE-BR-05`).
 * Phòng chưa gửi duyệt / đang chờ duyệt / bị đình chỉ / chưa có dòng trạng thái
 * giữ nguyên (chốt 17/12/2026).
 */
async function requestReapproval(client, phongMa) {
  const current = await HinhAnhPhongModel.getLatestStatus(client, phongMa);
  if (!phaiDuyetLai(current)) return;
  await HinhAnhPhongModel.insertStatus(client, phongMa, LY_DO_DOI_ANH);
}

/** Mã ảnh phòng kế tiếp: HP0000001 (cột varchar(10)). */
const newImageCode = (client) => nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);

/** Kiểm tra danh sách ảnh đầu vào của một lần thêm. */
function assertImages(images) {
  if (!Array.isArray(images) || images.length === 0) {
    throw AppError.validation([{ field: 'images', message: 'Vui lòng chọn ít nhất một ảnh' }]);
  }
}

const HinhAnhPhongService = {
  /** Ảnh hiệu lực: phòng vật lý đọc của phòng đại diện cùng nhóm. */
  getAllByPhong: async (ksMa, phongMa) => {
    const room = await HinhAnhPhongModel.findOwnedRoom(phongMa, ksMa);
    if (!room) throw AppError.notFound('Không tìm thấy phòng');
    return HinhAnhPhongModel.getByPhong(phongMa);
  },

  /**
   * Thêm nhiều ảnh cho một phòng. Ảnh đầu tiên tự thành ảnh chính nếu phòng
   * chưa có ảnh chính; nếu client chỉ định ảnh chính thì ảnh cũ mất cờ.
   */
  addImages: async (ksMa, { phong_ma: phongMa, images }) => {
    assertImages(images);

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const room = await HinhAnhPhongModel.findOwnedRoom(phongMa, ksMa, client);
      if (!room) throw AppError.notFound('Không tìm thấy phòng');

      const target = await resolveWritableRoom(client, phongMa);
      const existing = await HinhAnhPhongModel.listByPhong(target, client);

      if (existing.length + images.length > MAX_IMAGES_PER_ROOM) {
        throw new AppError(
          'CONFLICT',
          409,
          `Mỗi phòng chỉ được tối đa ${MAX_IMAGES_PER_ROOM} ảnh`
        );
      }

      const requestedMain = images.findIndex((image) => image.anhchinh === true);
      if (requestedMain >= 0) await HinhAnhPhongModel.clearMain(target, client);

      let hasMain = existing.some((row) => row.haphong_anhchinh === true);
      let nextOrder =
        existing.reduce((max, row) => Math.max(max, Number(row.haphong_sothutu) || 0), -1) + 1;

      const results = [];
      for (const [index, image] of images.entries()) {
        const isMain = requestedMain >= 0 ? index === requestedMain : !hasMain && index === 0;
        if (isMain) hasMain = true;

        const row = await HinhAnhPhongModel.insert(
          {
            haphong_ma: await newImageCode(client),
            phong_ma: target,
            haphong_link: image.link,
            haphong_mota: image.mota,
            haphong_anhchinh: isMain,
            haphong_sothutu: nextOrder,
          },
          client
        );
        results.push(row);
        nextOrder += 1;
      }

      await requestReapproval(client, target);
      await client.query('COMMIT');
      return results;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /** Sửa mô tả hoặc đặt ảnh chính. */
  updateImage: async (ksMa, haphongMa, payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const image = await HinhAnhPhongModel.findOwnedImage(haphongMa, ksMa, client);
      if (!image) throw AppError.notFound('Không tìm thấy ảnh phòng');

      const target = await resolveWritableRoom(client, image.phong_ma);
      if (payload.haphong_anhchinh === true) {
        await HinhAnhPhongModel.clearMain(target, client, haphongMa);
      }

      const row = await HinhAnhPhongModel.update(client, haphongMa, payload);
      await requestReapproval(client, target);
      await client.query('COMMIT');
      return row;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /** Đổi thứ tự ảnh trong thư viện của phòng đại diện. */
  updateOrder: async (ksMa, phongMa, items) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const room = await HinhAnhPhongModel.findOwnedRoom(phongMa, ksMa, client);
      if (!room) throw AppError.notFound('Không tìm thấy phòng');

      const target = await resolveWritableRoom(client, phongMa);
      const existing = await HinhAnhPhongModel.listByPhong(target, client);
      const ownedIds = new Set(existing.map((row) => row.haphong_ma));
      const invalid = items.find((item) => !ownedIds.has(item.haphong_ma));
      if (invalid) {
        throw AppError.validation([
          { field: 'items', message: `Ảnh ${invalid.haphong_ma} không thuộc phòng này` },
        ]);
      }

      for (const item of items) {
        await HinhAnhPhongModel.updateOrder(client, target, item.haphong_ma, item.haphong_sothutu);
      }

      await requestReapproval(client, target);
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
  removeImage: async (ksMa, haphongMa) => {
    const client = await db.connect();
    let removed = null;
    let target = null;

    try {
      await client.query('BEGIN');

      const image = await HinhAnhPhongModel.findOwnedImage(haphongMa, ksMa, client);
      if (!image) throw AppError.notFound('Không tìm thấy ảnh phòng');

      target = await resolveWritableRoom(client, image.phong_ma);
      removed = await HinhAnhPhongModel.remove(client, haphongMa);

      if (removed?.haphong_anhchinh) {
        await HinhAnhPhongModel.setFirstAsMain(client, target);
      }

      await requestReapproval(client, target);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    // Dọn file vật lý sau khi transaction đã commit (không I/O trong transaction).
    if (removed?.haphong_link) {
      const references = await HinhAnhPhongModel.countLinkReferences(removed.haphong_link);
      if (references === 0) removeUploadedFile(removed.haphong_link);
    }

    return removed;
  },
};

module.exports = HinhAnhPhongService;
module.exports.MAX_IMAGES_PER_ROOM = MAX_IMAGES_PER_ROOM;
