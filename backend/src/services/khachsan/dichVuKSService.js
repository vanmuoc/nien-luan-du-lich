// src/services/khachsan/dichVuKSService.js
const db = require('../../config/db');
const DichVuKSModel = require('../../models/khachsan/dichVuKSModel');
const DichVuKSHinhAnhModel = require('../../models/khachsan/dichVuKSHinhAnhModel');
const DichVuKSGiaModel = require('../../models/khachsan/dichVuKSGiaModel');
const DanhMucDichVuKSModel = require('../../models/khachsan/danhMucDichVuKSModel');
const NganhDichVuModel = require('../../models/san/nganhDichVuModel');
const LoaiDichVuKSModel = require('../../models/san/loaiDichVuKSModel');
const KhuModel = require('../../models/khachsan/khuModel');
const TonDichVuModel = require('../../models/shared/tonDichVuModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { removeUploadedFile } = require('../../shared/utils/fileStorage');
const { buildMeta } = require('../../shared/utils/paging');
const { formatDateOnly } = require('../../shared/utils/dateOnly');
const { dsNgay } = require('../../shared/utils/lichGiaCongKhai');
const { buildTonTheoNgay, gomTonTheoDichVu } = require('../../shared/utils/tonDichVu');

const TABLE = 'dichvuks';
const COLUMN = 'dvks_ma';
const PREFIX = 'DVS';
const PAD = 7;

const GIA_TABLE = 'gia_dich_vu';
const GIA_COLUMN = 'gdv_ma';
const GIA_PREFIX = 'GDV';
const GIA_PAD = 7;

/**
 * Kiểm tra mọi khoá ngoại do client gửi có thật và thuộc quyền khách sạn
 * (BE-AUTH-10): danh mục thuộc khách sạn, ngành là ngành lá, khu thuộc khách sạn.
 */
async function assertReferences(ksMa, payload) {
  const danhMuc = await DanhMucDichVuKSModel.findOwned(payload.dmdvks_ma, ksMa);
  if (!danhMuc) {
    throw AppError.validation([
      { field: 'dmdvks_ma', message: 'Danh mục dịch vụ không thuộc khách sạn' },
    ]);
  }

  const level = await NganhDichVuModel.getLevel(payload.ndv_ma);
  if (!level) {
    throw AppError.validation([{ field: 'ndv_ma', message: 'Ngành dịch vụ không hợp lệ' }]);
  }
  if (await NganhDichVuModel.hasChildren(payload.ndv_ma)) {
    throw AppError.validation([{ field: 'ndv_ma', message: 'Phải chọn ngành dịch vụ lá' }]);
  }

  if (payload.ldvdl_ma) {
    const loai = await LoaiDichVuKSModel.getById(payload.ldvdl_ma);
    if (!loai) {
      throw AppError.validation([{ field: 'ldvdl_ma', message: 'Loại dịch vụ không hợp lệ' }]);
    }
  }

  const owned = await KhuModel.findOwnedMany(payload.khuMa, ksMa);
  if (owned.length !== payload.khuMa.length) {
    throw AppError.validation([{ field: 'khuMa', message: 'Khu không thuộc khách sạn' }]);
  }
}

/** Chạy một khối ghi trong transaction (BE-TX-01). */
async function inTransaction(work) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

const DichVuKSService = {
  /** Danh sách phân trang phía server (PERF-07). */
  getPage: async (ksMa, query) => {
    const { items, total } = await DichVuKSModel.getPage({ ...query, ksMa });
    return { items, meta: buildMeta(query, total) };
  },

  getById: async (ksMa, id) => {
    const item = await DichVuKSModel.findOwned(id, ksMa);
    if (!item) throw AppError.notFound('Không tìm thấy dịch vụ');
    return item;
  },

  /**
   * Tồn theo ngày của một dịch vụ (UC-KH-DATPHONG-02) — **chỉ đọc**.
   * Cùng công thức với trang khách: trần đọc từ `dichvuks`, thiếu dòng `dichvutonngay` ⇒ còn đủ trần.
   *
   * @param {string} ksMa
   * @param {string} id `dvks_ma`
   * @param {number} soNgay 1..30
   */
  getTon: async (ksMa, id, soNgay = 7) => {
    const item = await DichVuKSModel.findOwned(id, ksMa);
    if (!item) throw AppError.notFound('Không tìm thấy dịch vụ');

    const tuNgay = formatDateOnly(new Date());
    const ngayList = dsNgay(tuNgay, soNgay);
    const denNgay = ngayList[ngayList.length - 1];
    const rows = await TonDichVuModel.getTheoKhoang([item.dvks_ma], tuNgay, denNgay);

    return {
      dvks_ma: item.dvks_ma,
      dvks_ten: item.dvks_ten,
      toi_da: Number(item.dvks_soluotphucphutoidatrongngay) || 0,
      tu_ngay: tuNgay,
      den_ngay: denNgay,
      ton_theo_ngay: buildTonTheoNgay({
        cap: item.dvks_soluotphucphutoidatrongngay,
        ngayList,
        conLaiTheoNgay: gomTonTheoDichVu(rows).get(item.dvks_ma),
      }),
    };
  },

  create: async (ksMa, payload) => {
    await assertReferences(ksMa, payload);

    const ma = await inTransaction(async (client) => {
      const code = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      await DichVuKSModel.insert({ ...payload, dvks_ma: code }, client);
      await DichVuKSModel.replaceKhu(code, payload.khuMa, client);

      // Mốc giá đầu tiên bắt buộc khi tạo (UC-KS-DICHVUKS-01 §4):
      // khách không thấy dịch vụ "chưa có giá" mới phát sinh.
      const giaMa = await nextCodeWithLock(client, GIA_PREFIX, GIA_TABLE, GIA_COLUMN, GIA_PAD);
      await DichVuKSGiaModel.insert(
        { gdv_ma: giaMa, dvks_ma: code, gdv_gia: payload.gdv_gia, gdv_thoidiem: null },
        client
      );

      return code;
    });

    return DichVuKSModel.findOwned(ma, ksMa);
  },

  update: async (ksMa, id, payload) => {
    const current = await DichVuKSModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy dịch vụ');
    await assertReferences(ksMa, payload);

    await inTransaction(async (client) => {
      await DichVuKSModel.update(id, payload, client);
      await DichVuKSModel.replaceKhu(id, payload.khuMa, client);
    });

    return DichVuKSModel.findOwned(id, ksMa);
  },

  delete: async (ksMa, id) => {
    const current = await DichVuKSModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy dịch vụ');

    // Ảnh CASCADE theo dịch vụ ⇒ dọn file vật lý trước khi xoá bản ghi.
    const images = await DichVuKSHinhAnhModel.getByDvks(id);

    try {
      await DichVuKSModel.remove(id);
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError(
          'FK_CONSTRAINT',
          409,
          'Không thể xóa dịch vụ vì đã được sử dụng'
        );
      }
      throw error;
    }

    images.forEach((image) => removeUploadedFile(image.dvksha_link));
  },
};

module.exports = DichVuKSService;
