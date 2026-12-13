// src/services/khachsan/tienNghiPhongService.js
const crypto = require('crypto');
const db = require('../../config/db');
const TienNghiPhongModel = require('../../models/khachsan/tienNghiPhongModel');
const { AppError } = require('../../shared/errors/AppError');

const TTDP_CHO_DUYET = 'TTDP02';

/** Mã ảnh ngẫu nhiên 10 ký tự (cột pha_ma varchar(10)). */
const newImageCode = () => `PHA${crypto.randomBytes(4).toString('hex').slice(0, 7).toUpperCase()}`;

/**
 * Phòng đại diện trực tiếp thao tác áp cho cả nhóm phòng con (dữ liệu tiện nghi),
 * ngược lại chỉ phòng đó. Không dùng cho trạng thái duyệt.
 * @returns {Promise<string[]>}
 */
async function resolveTargetRooms(client, phongMa) {
  const room = await TienNghiPhongModel.getRoomGroup(client, phongMa);
  if (room?.is_dai_dien && room?.nhom_phong_ma) {
    return TienNghiPhongModel.getGroupRoomIds(client, room.nhom_phong_ma);
  }
  return [phongMa];
}

/**
 * Phòng đại diện của nhóm (phòng độc lập giữ nguyên) — nơi duy nhất ghi trạng thái.
 * Phòng vật lý kế thừa trạng thái của phòng đại diện nên không ghi riêng.
 * @returns {Promise<string>}
 */
async function resolveStatusTarget(client, phongMa) {
  const room = await TienNghiPhongModel.getRoomGroup(client, phongMa);
  if (!room?.nhom_phong_ma || room.is_dai_dien) return phongMa;
  const representative = await TienNghiPhongModel.getRepresentativeRoomId(
    client,
    room.nhom_phong_ma
  );
  return representative || phongMa;
}

/**
 * Cập nhật tiện nghi ⇒ phòng đại diện phải được duyệt lại (BE-BR-05).
 * Chỉ ghi trạng thái mới khi phòng chưa ở trạng thái "chờ duyệt".
 */
async function requestReapproval(client, roomIds, lyDo) {
  const targets = new Set();
  for (const phongMa of roomIds) {
    targets.add(await resolveStatusTarget(client, phongMa));
  }
  for (const phongMa of targets) {
    const current = await TienNghiPhongModel.getLatestStatus(client, phongMa);
    if (current !== TTDP_CHO_DUYET) {
      await TienNghiPhongModel.insertStatus(client, phongMa, lyDo);
    }
  }
}

const TienNghiPhongService = {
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

      const row = await TienNghiPhongModel.insertImage(
        {
          tn_ma: payload.tn_ma,
          phong_ma: payload.phong_ma,
          pha_ma: newImageCode(),
          pha_link: payload.pha_link,
          pha_anhchinh: payload.pha_anhchinh,
          pha_mota: payload.pha_mota,
          pha_sothutu: payload.pha_sothutu,
        },
        client
      );

      const roomIds = await resolveTargetRooms(client, payload.phong_ma);
      await requestReapproval(
        client,
        roomIds,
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

  removeTienNghi: async (ksMa, phongMa, tnMa) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const room = await TienNghiPhongModel.findOwnedRoom(phongMa, ksMa, client);
      if (!room) throw AppError.notFound('Không tìm thấy phòng');

      const removed = await TienNghiPhongModel.removeByTienNghi(phongMa, tnMa, client);
      if (!removed.length) throw AppError.notFound('Phòng không có tiện nghi này');

      const roomIds = await resolveTargetRooms(client, phongMa);
      await requestReapproval(
        client,
        roomIds,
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

      const roomIds = await resolveTargetRooms(client, phongMa);
      for (const item of items) {
        await TienNghiPhongModel.updateAmenityOrder(
          client,
          roomIds,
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

      const roomIds = await resolveTargetRooms(client, phongMa);
      for (const item of items) {
        await TienNghiPhongModel.updateImageOrder(
          client,
          roomIds,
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
