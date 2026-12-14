// src/shared/utils/kienNghiDetail.js
const KienNghiModel = require('../../models/san/kienNghiModel');

/** Gom ảnh/tệp theo từng tin nhắn để tránh N+1 khi mở hội thoại. */
function groupByMessage(rows, key) {
  const map = new Map();
  rows.forEach((row) => {
    const list = map.get(row[key]) || [];
    list.push(row);
    map.set(row[key], list);
  });
  return map;
}

/**
 * Ghép phiếu + toàn bộ tin nhắn + ảnh/tệp thành payload chi tiết.
 *
 * @param {object} ticket dòng `kiennghi` (kèm `ttkn_ten`, `ks_ten`)
 * @param {{doiPhuong:'admin'|'khachsan', cotLanXem:'kn_lanxem_ks'|'kn_lanxem_admin'}} view
 */
async function buildDetail(ticket, view) {
  const [thread, images, files] = await Promise.all([
    KienNghiModel.getThread(ticket.kn_ma),
    KienNghiModel.getImagesForTicket(ticket.kn_ma),
    KienNghiModel.getFilesForTicket(ticket.kn_ma),
  ]);

  const imagesByMessage = groupByMessage(images, 'kntd_ma');
  const filesByMessage = groupByMessage(files, 'kntd_ma');
  const mocDoc = ticket[view.cotLanXem] ? new Date(ticket[view.cotLanXem]) : null;

  const coTinMoi = thread.some((message) => {
    if (message.kntd_nguoigui !== view.doiPhuong) return false;
    return !mocDoc || new Date(message.kntd_thoidiem) > mocDoc;
  });

  const coTheSua = ticket.ttkn_ma === 'TTKN01' && thread.length === 1;

  return {
    ...ticket,
    so_tin: thread.length,
    so_hinh: images.length,
    so_tep: files.length,
    co_tin_moi: coTinMoi,
    co_the_sua: coTheSua,
    co_the_xoa: coTheSua,
    thread: thread.map((message) => ({
      ...message,
      hinh_anh: imagesByMessage.get(message.kntd_ma) || [],
      tep_dinh_kem: filesByMessage.get(message.kntd_ma) || [],
    })),
  };
}

module.exports = { buildDetail };
