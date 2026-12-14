// src/services/khachsan/kienNghiKSService.js
const db = require('../../config/db');
const KienNghiModel = require('../../models/san/kienNghiModel');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { removeUploadedFile } = require('../../shared/utils/fileStorage');
const { insertAttachments, removeUploadedByFiles } = require('../../shared/utils/kienNghiAttachments');
const { buildDetail } = require('../../shared/utils/kienNghiDetail');

const FOLDER = 'kiennghi';
const TICKET_TABLE = 'kiennghi';
const TICKET_COLUMN = 'kn_ma';
const TICKET_PREFIX = 'KN';
const TICKET_PAD = 7;
const MESSAGE_TABLE = 'kiennghi_traodoi';
const MESSAGE_COLUMN = 'kntd_ma';
const MESSAGE_PREFIX = 'KNTD';
const MESSAGE_PAD = 6;

const STATUS = {
  CHO_XU_LY: 'TTKN01',
  DANG_XU_LY: 'TTKN02',
  DA_DONG: 'TTKN04',
};

const closedError = () =>
  new AppError('CONFLICT', 409, 'Kiến nghị đã đóng, không thể thay đổi');
const repliedError = () =>
  new AppError('CONFLICT', 409, 'Kiến nghị đã có phản hồi, không thể sửa hoặc xóa');

/** Ảnh/tệp mới trong request (dùng để quyết định thay bộ tệp khi sửa). */
const hasNewFiles = (files = {}) =>
  (files.hinhAnh || []).length > 0 || (files.tepDinhKem || []).length > 0;

/** Xóa các file cũ đã thay thế (sau khi transaction đã commit). */
const removeLinks = (links = {}) =>
  [...(links.images || []), ...(links.files || [])].forEach((link) => removeUploadedFile(link));

const KienNghiKSService = {
  getPage: async (ksMa, query) => {
    const { items, total } = await KienNghiModel.getPageForHotel(ksMa, query);
    return { items, meta: buildMeta(query, total) };
  },

  getUnreadCount: async (ksMa) => ({
    so_chua_doc: await KienNghiModel.countUnreadForHotel(ksMa),
  }),

  /** Mở chi tiết: trả hội thoại và đặt mốc đã xem của khách sạn. */
  getDetail: async (ksMa, knMa) => {
    const ticket = await KienNghiModel.getTicket(knMa, ksMa);
    if (!ticket) throw AppError.notFound('Không tìm thấy kiến nghị');

    const detail = await buildDetail(ticket, {
      doiPhuong: 'admin',
      cotLanXem: 'kn_lanxem_ks',
    });
    await KienNghiModel.markSeenByHotel(knMa);

    return { ...detail, co_tin_moi: false, kn_lanxem_ks: new Date().toISOString() };
  },

  /** Tạo phiếu + tin nhắn đầu tiên + ảnh/tệp trong một transaction. */
  create: async (ksMa, payload, files = {}) => {
    const client = await db.connect();

    try {
      await client.query('BEGIN');

      const knMa = await nextCodeWithLock(
        client,
        TICKET_PREFIX,
        TICKET_TABLE,
        TICKET_COLUMN,
        TICKET_PAD
      );
      await KienNghiModel.insertTicket(
        {
          kn_ma: knMa,
          kn_tieude: payload.tieude,
          ttkn_ma: STATUS.CHO_XU_LY,
          ks_ma: ksMa,
        },
        client
      );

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
          kntd_nguoigui: 'khachsan',
          kn_ma: knMa,
          ks_ma: ksMa,
          stmdtl_ma: null,
        },
        client
      );

      await insertAttachments(client, kntdMa, files, FOLDER);

      await client.query('COMMIT');
      return {
        kn_ma: knMa,
        kn_tieude: payload.tieude,
        kntd_ma: kntdMa,
        ttkn_ma: STATUS.CHO_XU_LY,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      removeUploadedByFiles(files, FOLDER);
      throw error;
    } finally {
      client.release();
    }
  },

  /** Sửa phiếu khi chưa ai phản hồi; có tệp mới thì thay cả bộ ảnh/tệp. */
  update: async (ksMa, knMa, payload, files = {}) => {
    const client = await db.connect();

    try {
      await client.query('BEGIN');

      const ticket = await KienNghiModel.getTicketForUpdate(client, knMa, ksMa);
      if (!ticket) throw AppError.notFound('Không tìm thấy kiến nghị');
      if (ticket.ttkn_ma === STATUS.DA_DONG) throw closedError();
      if (ticket.ttkn_ma !== STATUS.CHO_XU_LY || ticket.so_tin !== 1) throw repliedError();

      const firstMessage = await KienNghiModel.getFirstMessage(client, knMa);
      if (!firstMessage) throw AppError.notFound('Không tìm thấy kiến nghị');

      await KienNghiModel.updateTitle(knMa, payload.tieude, client);
      await KienNghiModel.updateMessageContent(firstMessage.kntd_ma, payload.noidung, client);

      let oldLinks = null;
      if (hasNewFiles(files)) {
        oldLinks = await KienNghiModel.getAttachmentLinks(knMa);
        await KienNghiModel.clearAttachments(knMa, client);
        await insertAttachments(client, firstMessage.kntd_ma, files, FOLDER);
      }

      await client.query('COMMIT');
      if (oldLinks) removeLinks(oldLinks);

      return {
        kn_ma: knMa,
        kn_tieude: payload.tieude,
        kntd_ma: firstMessage.kntd_ma,
        ttkn_ma: ticket.ttkn_ma,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      removeUploadedByFiles(files, FOLDER);
      throw error;
    } finally {
      client.release();
    }
  },

  /** Trả lời tiếp; phiếu đã đóng thì chặn. */
  reply: async (ksMa, knMa, payload, files = {}) => {
    const client = await db.connect();

    try {
      await client.query('BEGIN');

      const ticket = await KienNghiModel.getTicketForUpdate(client, knMa, ksMa);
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
          kntd_nguoigui: 'khachsan',
          kn_ma: knMa,
          ks_ma: ksMa,
          stmdtl_ma: null,
        },
        client
      );

      await insertAttachments(client, kntdMa, files, FOLDER);
      await KienNghiModel.setStatus(knMa, STATUS.DANG_XU_LY, client);

      await client.query('COMMIT');
      return { kn_ma: knMa, kntd_ma: kntdMa, ttkn_ma: STATUS.DANG_XU_LY };
    } catch (error) {
      await client.query('ROLLBACK');
      removeUploadedByFiles(files, FOLDER);
      throw error;
    } finally {
      client.release();
    }
  },

  /** Xóa phiếu chưa có phản hồi, kèm file vật lý. */
  remove: async (ksMa, knMa) => {
    const client = await db.connect();

    try {
      await client.query('BEGIN');

      const ticket = await KienNghiModel.getTicketForUpdate(client, knMa, ksMa);
      if (!ticket) throw AppError.notFound('Không tìm thấy kiến nghị');
      if (ticket.ttkn_ma === STATUS.DA_DONG) throw closedError();
      if (ticket.ttkn_ma !== STATUS.CHO_XU_LY || ticket.so_tin !== 1) throw repliedError();

      const links = await KienNghiModel.getAttachmentLinks(knMa);
      await KienNghiModel.removeTicket(knMa, client);

      await client.query('COMMIT');
      removeLinks(links);

      return { kn_ma: knMa };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
};

module.exports = KienNghiKSService;
