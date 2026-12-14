// src/services/khachsan/tienNghiPhongService.js
const crypto = require('crypto');
const db = require('../../config/db');
const TienNghiPhongModel = require('../../models/khachsan/tienNghiPhongModel');
const { AppError } = require('../../shared/errors/AppError');

const TTDP_CHO_DUYET = 'TTDP02';

/** Mã ảnh ngẫu nhiên 10 ký tự (cột pha_ma varchar(10)). */
const newImageCode = () => `PHA${crypto.randomBytes(4).toString('hex').slice(0, 7).toUpperCase()}`;

/**
 * Phòng vật lý trong nhóm: không có tiện nghi riêng, kế thừa của phòng đại diện.
 * Mọi thao tác ghi tiện nghi phải thực hiện ở phòng đại diện.
 */
function isPhysicalRoom(room) {
  return Boolean(room?.nhom_phong_ma) && !room?.is_dai_dien && Boolean(room?.dai_dien_ma);
}

/** Chặn ghi tiện nghi trên phòng vật lý (409) và trả về phòng được phép ghi. */
async function resolveWritableRoom(client, phongMa) {
  const room = await TienNghiPhongModel.getRoomGroup(client, phongMa);
  if (isPhysicalRoom(room)) {
    throw new AppError(
      'CONFLICT',
      409,
      'Đây là phòng vật lý; chỉ phòng đại diện của nhóm mới được thay đổi tiện nghi'
    );
  }
  return phongMa;
}

/**
 * Cập nhật tiện nghi ⇒ phòng đại diện phải được duyệt lại (BE-BR-05).
 * Chỉ ghi trạng thái mới khi phòng chưa ở trạng thái "chờ duyệt".
 */
async function requestReapproval(client, phongMa, lyDo) {
  const current = await TienNghiPhongModel.getLatestStatus(client, phongMa);
  if (current !== TTDP_CHO_DUYET) {
    await TienNghiPhongModel.insertStatus(client, phongMa, lyDo);
  }
}

const TienNghiPhongService = {
  /** Tiện nghi hiệu lực: phòng vật lý đọc của phòng đại diện cùng nhóm. */
  getAllByPhong: async (ksMa, phongMa) => {
    const room = await TienNghiPhongModel.findOwnedRoom(phongMa, ksMa);
    if (!room) throw AppError.notFound('Không tìm thấy phòng');
    return TienNghiPhongModel.getByPhong(phongMa);
  },

  addImage: async (ksMa, payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const room = await TienNghiPhongModel.findOwnedRoom(payload.phong_ma, ksMa, client);
      if (!room) throw AppError.notFound('Không tìm thấy phòng');

      const target = await resolveWritableRoom(client, payload.phong_ma);
      // Ảnh mới luôn nối sau ảnh hiện có của tiện nghi (giữ đúng thứ tự hiển thị).
      const seq = await TienNghiPhongModel.nextImageSeq(
        target,
        payload.tn_ma,
        client
      );

      const row = await TienNghiPhongModel.insertImage(
        {
          tn_ma: payload.tn_ma,
          phong_ma: target,
          pha_ma: newImageCode(),
          pha_link: payload.pha_link,
          pha_anhchinh: payload.pha_anhchinh,
          pha_mota: payload.pha_mota,
          pha_sothutu: payload.pha_sothutu ?? seq.pha_sothutu,
          tn_sothutu: seq.tn_sothutu,
        },
        client
      );

      await requestReapproval(
        client,
        target,
        'Tự động chuyển sang chờ duyệt do có cập nhật tiện nghi.'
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

  /**
   * Thêm **nhiều tiện nghi** (kèm ảnh đã upload trước) trong một transaction.
   * Phòng vật lý ghi vào phòng đại diện; toàn bộ tiện nghi mới nối sau thứ tự
   * hiện có nên khối tiện nghi không bị nhảy lên đầu.
   */
  addMany: async (ksMa, payload) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const room = await TienNghiPhongModel.findOwnedRoom(payload.phong_ma, ksMa, client);
      if (!room) throw AppError.notFound('Không tìm thấy phòng');

      const target = await resolveWritableRoom(client, payload.phong_ma);
      const existing = await TienNghiPhongModel.listTienNghiMa(target, client);

      const duplicates = payload.amenities
        .map((amenity) => amenity.tn_ma)
        .filter((tnMa) => existing.includes(tnMa));
      if (duplicates.length) {
        throw new AppError(
          'CONFLICT',
          409,
          `Phòng đã có tiện nghi: ${duplicates.join(', ')}`
        );
      }

      let order = existing.length;
      for (const amenity of payload.amenities) {
        const images = amenity.images.length ? amenity.images : [null];
        for (const [imageIndex, image] of images.entries()) {
          await TienNghiPhongModel.insertImage(
            {
              tn_ma: amenity.tn_ma,
              phong_ma: target,
              pha_ma: newImageCode(),
              pha_link: image?.link ?? null,
              pha_anhchinh: image?.anhchinh ?? false,
              pha_mota: image?.mota ?? null,
              pha_sothutu: imageIndex,
              tn_sothutu: order,
            },
            client
          );
        }
        order += 1;
      }

      await requestReapproval(
        client,
        target,
        'Tự động chuyển sang chờ duyệt do có cập nhật tiện nghi.'
      );

      await client.query('COMMIT');
      return TienNghiPhongModel.getByPhong(target);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  removeTienNghi: async (ksMa, phongMa, tnMa) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const room = await TienNghiPhongModel.findOwnedRoom(phongMa, ksMa, client);
      if (!room) throw AppError.notFound('Không tìm thấy phòng');

      const target = await resolveWritableRoom(client, phongMa);
      const removed = await TienNghiPhongModel.removeByTienNghi(target, tnMa, client);
      if (!removed.length) throw AppError.notFound('Phòng không có tiện nghi này');

      await requestReapproval(
        client,
        target,
        'Tự động chuyển sang chờ duyệt do có xóa tiện nghi.'
      );

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  updateAmenityOrder: async (ksMa, phongMa, items) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const room = await TienNghiPhongModel.findOwnedRoom(phongMa, ksMa, client);
      if (!room) throw AppError.notFound('Không tìm thấy phòng');

      const target = await resolveWritableRoom(client, phongMa);
      for (const item of items) {
        await TienNghiPhongModel.updateAmenityOrder(
          client,
          target,
          item.tn_ma,
          item.tn_sothutu
        );
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  updateImageOrder: async (ksMa, phongMa, tnMa, items) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const room = await TienNghiPhongModel.findOwnedRoom(phongMa, ksMa, client);
      if (!room) throw AppError.notFound('Không tìm thấy phòng');

      const target = await resolveWritableRoom(client, phongMa);
      for (const item of items) {
        await TienNghiPhongModel.updateImageOrder(
          client,
          target,
          tnMa,
          item.pha_link,
          item.pha_sothutu,
          Boolean(item.pha_anhchinh)
        );
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
};

module.exports = TienNghiPhongService;
