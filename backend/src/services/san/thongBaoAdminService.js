// src/services/san/thongBaoAdminService.js
const db = require('../../config/db');
const ThongBaoAdminModel = require('../../models/san/thongBaoAdminModel');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { removeUploadedFile } = require('../../shared/utils/fileStorage');

const TABLE = 'thongbao_admin';
const COLUMN = 'tba_ma';
const PREFIX = 'TBA';
const PAD = 7;

const RECIPIENT_TABLE = 'thongbao_admin_ks';
const RECIPIENT_COLUMN = 'tbaks_ma';
const RECIPIENT_PREFIX = 'TBAKS';
const RECIPIENT_PAD = 5;

const IMAGE_TABLE = 'thongbao_admin_hinhanh';
const IMAGE_COLUMN = 'tbah_ma';
const IMAGE_PREFIX = 'TBAH';
const IMAGE_PAD = 6;

const FILE_TABLE = 'thongbao_admin_tepdinhkem';
const FILE_COLUMN = 'tbat_ma';
const FILE_PREFIX = 'TBAT';
const FILE_PAD = 6;

/** Danh sách khách sạn nhận không tồn tại trong DB ⇒ lỗi 422 theo đúng trường. */
async function assertHotelsExist(ksMas) {
  const existing = await ThongBaoAdminModel.findExistingHotelIds(ksMas);
  const missing = ksMas.filter((ma) => !existing.includes(ma));
  if (missing.length) {
    throw AppError.validation([
      { field: 'ksMas', message: `Khách sạn không tồn tại: ${missing.join(', ')}` },
    ]);
  }
}

const ThongBaoAdminService = {
  getPage: async (query) => {
    const { items, total } = await ThongBaoAdminModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  getById: async (id) => {
    const item = await ThongBaoAdminModel.getById(id);
    if (!item) throw AppError.notFound('Không tìm thấy thông báo');

    const [khachSan, hinhAnh, tepDinhKem] = await Promise.all([
      ThongBaoAdminModel.getRecipients(id),
      ThongBaoAdminModel.getImages(id),
      ThongBaoAdminModel.getFiles(id),
    ]);

    return {
      ...item,
      so_khach_san: khachSan.length,
      so_da_xem: khachSan.filter((row) => row.tbaks_daxem).length,
      khach_san: khachSan,
      hinh_anh: hinhAnh,
      tep_dinh_kem: tepDinhKem,
    };
  },

  /**
   * Tạo phiếu và gửi cho nhiều khách sạn (mỗi khách sạn một bản ghi
   * để trạng thái đã đọc độc lập).
   *
   * @param {{tba_tieude:string,tba_noidung:string,ksMas:string[]}} payload
   * @param {string} adminId `stmdtl_ma` lấy từ token
   * @param {{hinhAnh?:Array,tepDinhKem?:Array}} files
   */
  create: async (payload, adminId, files = {}) => {
    const hinhAnh = files.hinhAnh || [];
    const tepDinhKem = files.tepDinhKem || [];

    try {
      await assertHotelsExist(payload.ksMas);
    } catch (error) {
      // Chưa mở transaction: xoá file vừa upload để không rác (BE-UP-05).
      [...hinhAnh, ...tepDinhKem].forEach((file) =>
        removeUploadedFile(`/uploads/thongbao/${file.filename}`)
      );
      throw error;
    }

    const client = await db.connect();

    try {
      await client.query('BEGIN');

      const tbaMa = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const phieu = await ThongBaoAdminModel.insert(
        {
          tba_ma: tbaMa,
          tba_tieude: payload.tba_tieude,
          tba_noidung: payload.tba_noidung,
          stmdtl_ma: adminId,
        },
        client
      );

      for (const ksMa of payload.ksMas) {
        const tbaksMa = await nextCodeWithLock(
          client,
          RECIPIENT_PREFIX,
          RECIPIENT_TABLE,
          RECIPIENT_COLUMN,
          RECIPIENT_PAD
        );
        await ThongBaoAdminModel.insertRecipient(
          { tbaks_ma: tbaksMa, tba_ma: tbaMa, ks_ma: ksMa },
          client
        );
      }

      for (let index = 0; index < hinhAnh.length; index += 1) {
        const file = hinhAnh[index];
        const tbahMa = await nextCodeWithLock(
          client,
          IMAGE_PREFIX,
          IMAGE_TABLE,
          IMAGE_COLUMN,
          IMAGE_PAD
        );
        await ThongBaoAdminModel.insertImage(
          {
            tbah_ma: tbahMa,
            tbah_link: `/uploads/thongbao/${file.filename}`,
            tbah_mota: file.originalname || null,
            tbah_sothutu: index + 1,
            tba_ma: tbaMa,
          },
          client
        );
      }

      for (const file of tepDinhKem) {
        const tbatMa = await nextCodeWithLock(
          client,
          FILE_PREFIX,
          FILE_TABLE,
          FILE_COLUMN,
          FILE_PAD
        );
        await ThongBaoAdminModel.insertFile(
          {
            tbat_ma: tbatMa,
            tbat_ten: file.originalname || file.filename,
            tbat_link: `/uploads/thongbao/${file.filename}`,
            tbat_mime: file.mimetype || null,
            tbat_kichthuoc: file.size || null,
            tba_ma: tbaMa,
          },
          client
        );
      }

      await client.query('COMMIT');
      return { ...phieu, so_khach_san: payload.ksMas.length };
    } catch (error) {
      await client.query('ROLLBACK');
      [...hinhAnh, ...tepDinhKem].forEach((file) =>
        removeUploadedFile(`/uploads/thongbao/${file.filename}`)
      );
      throw error;
    } finally {
      client.release();
    }
  },

  delete: async (id) => {
    const item = await ThongBaoAdminService.getById(id);
    const row = await ThongBaoAdminModel.remove(id);

    // Bảng con bị xoá theo CASCADE; xoá tệp vật lý để không rác (BE-UP-05).
    [...item.hinh_anh.map((anh) => anh.tbah_link), ...item.tep_dinh_kem.map((tep) => tep.tbat_link)]
      .forEach((link) => removeUploadedFile(link));

    return row;
  },
};

module.exports = ThongBaoAdminService;
