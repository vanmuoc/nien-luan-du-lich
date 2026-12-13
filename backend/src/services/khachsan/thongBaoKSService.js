// src/services/khachsan/thongBaoKSService.js
const ThongBaoKSModel = require('../../models/khachsan/thongBaoKSModel');
const ThongBaoAdminModel = require('../../models/san/thongBaoAdminModel');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');

const ThongBaoKSService = {
  getPage: async (ksMa, query) => {
    const { items, total } = await ThongBaoKSModel.getPageForHotel(ksMa, query);
    return { items, meta: buildMeta(query, total) };
  },

  getDetail: async (ksMa, tbaMa) => {
    const item = await ThongBaoKSModel.getDetail(ksMa, tbaMa);
    if (!item) throw AppError.notFound('Không tìm thấy thông báo');

    const [hinhAnh, tepDinhKem] = await Promise.all([
      ThongBaoAdminModel.getImages(tbaMa),
      ThongBaoAdminModel.getFiles(tbaMa),
    ]);

    return { ...item, hinh_anh: hinhAnh, tep_dinh_kem: tepDinhKem };
  },

  /** Đánh dấu một thông báo đã đọc (chỉ bản ghi của chính khách sạn). */
  markRead: async (ksMa, tbaMa) => {
    const row = await ThongBaoKSModel.markRead(ksMa, tbaMa);
    if (!row) throw AppError.notFound('Không tìm thấy thông báo');
    return row;
  },

  markAllRead: async (ksMa) => {
    const updated = await ThongBaoKSModel.markAllRead(ksMa);
    return { so_da_cap_nhat: updated };
  },

  getUnreadCount: async (ksMa) => ({ so_chua_doc: await ThongBaoKSModel.countUnread(ksMa) }),
};

module.exports = ThongBaoKSService;
