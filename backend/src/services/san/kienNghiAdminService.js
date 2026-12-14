// src/services/san/kienNghiAdminService.js
const db = require('../../config/db');
const KienNghiModel = require('../../models/san/kienNghiModel');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { insertAttachments, removeUploadedByFiles } = require('../../shared/utils/kienNghiAttachments');
const { buildDetail } = require('../../shared/utils/kienNghiDetail');

const FOLDER = 'kiennghi';
const MESSAGE_TABLE = 'kiennghi_traodoi';
const MESSAGE_COLUMN = 'kntd_ma';
const MESSAGE_PREFIX = 'KNTD';
const MESSAGE_PAD = 6;

const STATUS = {
  DA_TRA_LOI: 'TTKN03',
  DA_DONG: 'TTKN04',
};

const closedError = () =>
  new AppError('CONFLICT', 409, 'Kiến nghị đã đóng, không thể thay đổi');

const KienNghiAdminService = {
  getPage: async (query) => {
    const { items, total } = await KienNghiModel.getPageForAdmin(query);
    return { items, meta: buildMeta(query, total) };
  },

  getUnreadCount: async () => ({
    so_chua_doc: await KienNghiModel.countUnreadForAdmin(),
  }),

  /** Mở chi tiết: trả hội thoại và đặt mốc đã xem của quản trị sàn. */
  getDetail: async (knMa) => {
    const ticket = await KienNghiModel.getTicket(knMa);
    if (!ticket) throw AppError.notFound('Không tìm thấy kiến nghị');

    const detail = await buildDetail(ticket, {
      doiPhuong: 'khachsan',
      cotLanXem: 'kn_lanxem_admin',
    });
    await KienNghiModel.markSeenByAdmin(knMa);

    return { ...detail, co_tin_moi: false, kn_lanxem_admin: new Date().toISOString() };
  },

  /** Trả lời khách sạn; phiếu đã đóng thì chặn. */
  reply: async (adminId, knMa, payload, files = {}) => {
    const client = await db.connect();

    try {
      await client.query('BEGIN');

      const ticket = await KienNghiModel.getTicketForUpdate(client, knMa);
      if (!ticket) throw AppError.notFound('Không tìm thấy kiến nghị');
      if (ticket.ttkn_ma === STATUS.DA_DONG) throw closedError();

      const kntdMa = await nextCodeWithLock(
        client,
        MESSAGE_PREFIX,
        MESSAGE_TABLE,
        MESSAGE_COLUMN,
        MESSAGE_PAD
      );
      await KienNghiModel.insertMessage(
        {
          kntd_ma: kntdMa,
          kntd_noidung: payload.noidung,
          kntd_nguoigui: 'admin',
          kn_ma: knMa,
          ks_ma: null,
          stmdtl_ma: adminId,
        },
        client
      );

      await insertAttachments(client, kntdMa, files, FOLDER);
      await KienNghiModel.setStatus(knMa, STATUS.DA_TRA_LOI, client);

      await client.query('COMMIT');
      return { kn_ma: knMa, kntd_ma: kntdMa, ttkn_ma: STATUS.DA_TRA_LOI };
    } catch (error) {
      await client.query('ROLLBACK');
      removeUploadedByFiles(files, FOLDER);
      throw error;
    } finally {
      client.release();
    }
  },

  /** Đóng phiếu một chiều; không mở lại được. */
  close: async (knMa) => {
    const client = await db.connect();

    try {
      await client.query('BEGIN');

      const ticket = await KienNghiModel.getTicketForUpdate(client, knMa);
      if (!ticket) throw AppError.notFound('Không tìm thấy kiến nghị');
      if (ticket.ttkn_ma === STATUS.DA_DONG) throw closedError();

      const row = await KienNghiModel.setStatus(knMa, STATUS.DA_DONG, client);

      await client.query('COMMIT');
      return row;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
};

module.exports = KienNghiAdminService;
