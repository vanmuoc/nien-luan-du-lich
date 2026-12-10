// src/services/san/duyetPhongService.js
const db = require('../../config/db');
const DuyetPhongModel = require('../../models/san/duyetPhongModel');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');

const APPROVED = DuyetPhongModel.STATUS_APPROVED;
const REJECTED = DuyetPhongModel.STATUS_REJECTED;

/** Chỉ các chuyển trạng thái hợp lệ mới được ghi. */
const ALLOWED_TRANSITIONS = {
  TTDP02: [APPROVED, REJECTED],
  TTDP03: [REJECTED],
  TTDP04: [APPROVED],
};

const DuyetPhongService = {
  getPage: async (query) => {
    const { items, total } = await DuyetPhongModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  /**
   * Duyệt / đình chỉ một phòng. Nếu là phòng đại diện của nhóm thì áp dụng
   * cho toàn bộ phòng con trong cùng nhóm, trong một transaction (BE-TX-03).
   */
  updateStatus: async (phongMa, { ttdp_ma, phan_hoi_san }) => {
    if (![APPROVED, REJECTED].includes(ttdp_ma)) {
      throw AppError.validation([{ field: 'ttdp_ma', message: 'Hành động không hợp lệ' }]);
    }
    if (!(await DuyetPhongModel.statusExists(ttdp_ma))) {
      throw AppError.validation([{ field: 'ttdp_ma', message: 'Trạng thái không tồn tại' }]);
    }

    const room = await DuyetPhongModel.getRoom(phongMa);
    if (!room) throw AppError.notFound('Không tìm thấy phòng');

    const current = await DuyetPhongModel.getLatestStatus(phongMa);
    if (!current || current === 'TTDP01') {
      throw new AppError('CONFLICT', 409, 'Phòng này chưa được khách sạn gửi duyệt');
    }
    if (current === ttdp_ma) {
      throw new AppError('CONFLICT', 409, 'Phòng đang ở trạng thái này rồi');
    }
    const allowed = ALLOWED_TRANSITIONS[current] || [];
    if (!allowed.includes(ttdp_ma)) {
      throw new AppError('CONFLICT', 409, 'Không thể chuyển sang trạng thái đã chọn');
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await DuyetPhongModel.insertStatus({ phong_ma: phongMa, ttdp_ma, phan_hoi_san }, client);

      if (room.is_dai_dien && room.nhom_phong_ma) {
        const children = await DuyetPhongModel.getGroupRooms(room.nhom_phong_ma, client);
        const note = phan_hoi_san
          ? `[Tự động từ Đại diện] ${phan_hoi_san}`
          : '[Tự động từ Đại diện]';
        for (const child of children) {
          await DuyetPhongModel.insertStatus(
            { phong_ma: child.phong_ma, ttdp_ma, phan_hoi_san: note },
            client
          );
        }
      }

      await client.query('COMMIT');
      return { phong_ma: phongMa, ttdp_ma };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
};

module.exports = DuyetPhongService;
