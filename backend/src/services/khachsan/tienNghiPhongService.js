// src/services/khachsan/tienNghiPhongService.js
const crypto = require('crypto');
const db = require('../../config/db');
const TienNghiPhongModel = require('../../models/khachsan/tienNghiPhongModel');
const PhongModel = require('../../models/khachsan/phongModel');
const { AppError } = require('../../shared/errors/AppError');
const { phaiDuyetLaiKhiSuaTienNghi } = require('../../shared/utils/duyetPhongTrangThai');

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
 * Cập nhật tiện nghi ⇒ chỉ phòng đang **Đã duyệt** mới phải duyệt lại (BE-BR-05).
 * Phòng chưa gửi duyệt / đang chờ duyệt / bị đình chỉ / chưa có dòng trạng thái
 * giữ nguyên (chốt 17/12/2026, xem `shared/utils/duyetPhongTrangThai`).
 */
async function requestReapproval(client, phongMa, lyDo) {
  const current = await TienNghiPhongModel.getLatestStatus(client, phongMa);
  if (!phaiDuyetLaiKhiSuaTienNghi(current)) return;
  await TienNghiPhongModel.insertStatus(client, phongMa, lyDo);
}

const TienNghiPhongService = {
  /** Tiện nghi hiệu lực: phòng vật lý đọc của phòng đại diện cùng nhóm. */
  getAllByPhong: async (ksMa, phongMa) => {
    const room = await TienNghiPhongModel.findOwnedRoom(phongMa, ksMa);
    if (!room) throw AppError.notFound('Không tìm thấy phòng');
    return TienNghiPhongModel.getByPhong(phongMa);
  },

  /**
   * Tổng hợp tiện nghi của nhiều phòng (nhãn "x/N phòng" của hộp thoại hàng loạt).
   * Phòng vật lý được tính theo phòng đại diện nhưng vẫn đếm theo phòng được chọn.
   */
  getSummaryByRooms: async (ksMa, phongMas) => {
    const unique = [...new Set(phongMas)];
    const owned = await PhongModel.filterOwned(unique, ksMa);
    if (owned.length !== unique.length) throw AppError.notFound('Không tìm thấy phòng');

    const map = await PhongModel.mapRepresentatives(unique);
    const pairs = await TienNghiPhongModel.listPairsByRooms([
      ...new Set(map.map((row) => row.dai_dien_ma)),
    ]);
    const has = new Set(pairs.map((row) => `${row.phong_ma}|${row.tn_ma}`));
    const tnMas = [...new Set(pairs.map((row) => row.tn_ma))];

    // Mỗi tiện nghi kèm danh sách phòng đã có (mã phòng được chọn, không phải
    // mã phòng đại diện) để FE vẽ "Đã có / Chưa có" trong popup chi tiết.
    const tienNghi = tnMas.map((tnMa) => {
      const phongMasCo = map
        .filter((row) => has.has(`${row.dai_dien_ma}|${tnMa}`))
        .map((row) => row.phong_ma);
      return { tn_ma: tnMa, so_phong: phongMasCo.length, phong_mas: phongMasCo };
    });

    return {
      tong_phong: unique.length,
      phong: map.map((row) => ({
        phong_ma: row.phong_ma,
        phong_ten: row.phong_ten,
      })),
      tien_nghi: tienNghi,
    };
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

  /**
   * Thêm nhiều tiện nghi cho **nhiều phòng** trong một transaction (UC-KS-PHONG-02).
   * Phòng vật lý ghi vào phòng đại diện; tiện nghi đã có ở phòng nào thì bỏ qua
   * phòng đó (không báo lỗi) và chỉ chèn cho phòng còn thiếu.
   * Trả về số phòng được thêm mới / đã có sẵn để hiển thị thông báo.
   */
  bulkAddMany: async (ksMa, phongMas, amenities) => {
    const unique = [...new Set(phongMas)];
    const tnMas = amenities.map((amenity) => amenity.tn_ma);
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const owned = await PhongModel.filterOwned(unique, ksMa, client);
      if (owned.length !== unique.length) throw AppError.notFound('Không tìm thấy phòng');

      const map = await PhongModel.mapRepresentatives(unique, client);
      const reps = [...new Set(map.map((row) => row.dai_dien_ma))];
      const state = await TienNghiPhongModel.getBulkOrderState(reps, tnMas, client);

      const has = new Set(state.images.map((row) => `${row.phong_ma}|${row.tn_ma}`));
      const nextOrder = new Map(
        reps.map((rep) => {
          const row = state.rooms.find((item) => item.phong_ma === rep);
          return [rep, (row?.max_tn ?? -1) + 1];
        })
      );

      const touched = new Set();
      for (const rep of reps) {
        for (const amenity of amenities) {
          if (has.has(`${rep}|${amenity.tn_ma}`)) continue;

          const order = nextOrder.get(rep);
          const images = amenity.images.length ? amenity.images : [null];
          for (const [imageIndex, image] of images.entries()) {
            await TienNghiPhongModel.insertImage(
              {
                tn_ma: amenity.tn_ma,
                phong_ma: rep,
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
          nextOrder.set(rep, order + 1);
          touched.add(rep);
        }
      }

      for (const rep of touched) {
        await requestReapproval(
          client,
          rep,
          'Tự động chuyển sang chờ duyệt do có cập nhật tiện nghi.'
        );
      }

      // Thống kê theo phòng được chọn (mỗi phòng đọc tiện nghi của đại diện).
      const chiTiet = new Map(
        tnMas.map((tnMa) => [tnMa, { tn_ma: tnMa, so_phong_them: 0, so_phong_da_co: 0 }])
      );
      let themMoi = 0;
      for (const room of map) {
        let addedAny = false;
        for (const tnMa of tnMas) {
          const existed = has.has(`${room.dai_dien_ma}|${tnMa}`);
          if (!existed) addedAny = true;
          const entry = chiTiet.get(tnMa);
          if (existed) entry.so_phong_da_co += 1;
          else entry.so_phong_them += 1;
        }
        if (addedAny) themMoi += 1;
      }

      await client.query('COMMIT');
      return {
        tong_phong: unique.length,
        tong_tien_nghi: tnMas.length,
        them_moi: themMoi,
        da_co: unique.length - themMoi,
        chi_tiet: [...chiTiet.values()],
      };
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
