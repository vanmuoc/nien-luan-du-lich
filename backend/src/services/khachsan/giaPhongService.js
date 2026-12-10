// src/services/khachsan/giaPhongService.js
const db = require('../../config/db');
const GiaPhongModel = require('../../models/khachsan/giaPhongModel');
const { AppError } = require('../../shared/errors/AppError');
const { formatDateOnly, previousDateOnly } = require('../../shared/utils/dateOnly');

/** Đợt giá "mặc định" dùng chung với model; không cho xóa qua API. */
const TEN_DOT_MAC_DINH = 'MẶC ĐỊNH';

/**
 * Sàn thương mại điện tử dùng để tra % chiết khấu của ngành dịch vụ.
 * Hệ thống hiện chỉ có một sàn gốc với mã cố định này.
 */
const STMDTL_MAC_DINH = 'ST00000002';

/** Ngày (YYYY-MM-DD) liền trước `ngay`, dùng để đóng dòng giá cũ. */
function previousDay(ngay) {
  return previousDateOnly(ngay);
}

/** Phòng đại diện thì thao tác áp cho cả nhóm, ngược lại chỉ phòng đó. */
async function resolveTargetRooms(client, phongMa) {
  const room = await GiaPhongModel.getRoomGroup(phongMa, client);
  if (room?.is_dai_dien && room?.nhom_phong_ma) {
    return GiaPhongModel.getGroupRoomIds(room.nhom_phong_ma, client);
  }
  return [phongMa];
}

async function requireOwnedRoom(ksMa, phongMa, client = db) {
  const room = await GiaPhongModel.findOwnedRoom(phongMa, ksMa, client);
  if (!room) throw AppError.notFound('Không tìm thấy phòng');
  return room;
}

const GiaPhongService = {
  /** Cấu hình giá của một phòng: giá mặc định, đợt giá, lịch sử và % chiết khấu sàn. */
  getCauHinhGia: async (ksMa, phongMa) => {
    const room = await requireOwnedRoom(ksMa, phongMa);

    const [giaMacDinh, lichSuGia, chiecKhauPhanTram] = await Promise.all([
      GiaPhongModel.getGiaMacDinh(phongMa, formatDateOnly()),
      GiaPhongModel.getLichSuGia(phongMa),
      GiaPhongModel.getChiecKhauPhanTram(room.ndv_ma, STMDTL_MAC_DINH),
    ]);

    const soLuongMacDinh =
      room.is_dai_dien && room.nhom_phong_ma
        ? Math.max((await GiaPhongModel.getGroupRoomIds(room.nhom_phong_ma)).length - 1, 1)
        : 1;

    return {
      giaMacDinh: giaMacDinh.map((row) => ({ ...row, so_luong: soLuongMacDinh })),
      cacDotGia: lichSuGia.filter((row) => row.gp_ten_dot !== TEN_DOT_MAC_DINH),
      lichSuGia,
      chiecKhauPhanTram,
    };
  },

  /** Lưu bảng giá mặc định mới, đóng bảng giá cũ từ ngày liền trước ngày áp dụng. */
  saveGiaMacDinh: async (ksMa, phongMa, dataArray, ngayBatDau) => {
    await requireOwnedRoom(ksMa, phongMa);

    const ngayKetThucCu = previousDay(ngayBatDau);

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const targetRooms = await resolveTargetRooms(client, phongMa);
      const soLuongMacDinh = Math.max(targetRooms.length - 1, 1);

      for (const currentPhongMa of targetRooms) {
        const openStart = await GiaPhongModel.getOpenMacDinhStart(client, currentPhongMa);
        if (openStart && formatDateOnly(openStart) >= ngayBatDau) {
          throw AppError.validation([
            {
              field: 'ngayBatDau',
              message: `Ngày áp dụng phải sau ngày bắt đầu của giá hiện tại (${formatDateOnly(openStart)})`,
            },
          ]);
        }

        await GiaPhongModel.closeOpenMacDinh(client, currentPhongMa, ngayKetThucCu);

        for (const item of dataArray) {
          await GiaPhongModel.insertMacDinh(client, {
            phong_ma: currentPhongMa,
            kg_ma: item.kg_ma,
            gp_giathue: item.gp_giathue,
            ngay_bat_dau: ngayBatDau,
            so_luong: currentPhongMa === phongMa ? soLuongMacDinh : 1,
          });
        }
      }

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /** Lưu một đợt giá đặc biệt cho phòng (và các phòng cùng nhóm nếu là đại diện). */
  saveDotGia: async (ksMa, phongMa, data) => {
    await requireOwnedRoom(ksMa, phongMa);

    const { ten_dot, ngay_bat_dau, ngay_ket_thuc, chi_tiet } = data;
    if (!chi_tiet.length) {
      throw AppError.validation([{ field: 'data.chi_tiet', message: 'Cần ít nhất một mức giá' }]);
    }
    if (new Date(ngay_ket_thuc) < new Date(ngay_bat_dau)) {
      throw AppError.validation([
        { field: 'data.ngay_ket_thuc', message: 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu' },
      ]);
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const targetRooms = await resolveTargetRooms(client, phongMa);

      for (const currentPhongMa of targetRooms) {
        const overlap = await GiaPhongModel.checkOverlapDotGia(
          client,
          currentPhongMa,
          ngay_bat_dau,
          ngay_ket_thuc
        );
        if (overlap) {
          throw new AppError(
            'DUPLICATE_RESOURCE',
            409,
            'Đã có đợt giá trùng ngày cho phòng này, vui lòng chọn ngày khác'
          );
        }
      }

      if (await GiaPhongModel.checkTrungTenDot(client, phongMa, ten_dot)) {
        throw AppError.duplicate(`Đã tồn tại đợt giá tên "${ten_dot}"`);
      }

      for (const currentPhongMa of targetRooms) {
        for (const item of chi_tiet) {
          await GiaPhongModel.insertDotGia(client, {
            phong_ma: currentPhongMa,
            kg_ma: item.kg_ma,
            gp_giathue: item.gp_giathue,
            ten_dot,
            ngay_bat_dau,
            ngay_ket_thuc,
          });
        }
      }

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /** Xóa một đợt giá theo tên (không cho xóa giá mặc định). */
  deleteDotGia: async (ksMa, phongMa, tenDot) => {
    await requireOwnedRoom(ksMa, phongMa);
    if (tenDot === TEN_DOT_MAC_DINH) {
      throw AppError.validation([
        { field: 'tenDot', message: 'Không thể xóa giá mặc định, hãy lưu bảng giá mới' },
      ]);
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const targetRooms = await resolveTargetRooms(client, phongMa);
      const deleted = await GiaPhongModel.deleteByTenDot(client, targetRooms, tenDot);
      if (!deleted) throw AppError.notFound('Không tìm thấy đợt giá cần xóa');
      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
};

module.exports = GiaPhongService;
