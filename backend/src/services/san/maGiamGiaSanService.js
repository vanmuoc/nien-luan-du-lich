// src/services/san/maGiamGiaSanService.js
const db = require('../../config/db');
const MaGiamGiaSanModel = require('../../models/san/maGiamGiaSanModel');
const SanThuongMaiModel = require('../../models/san/sanThuongMaiModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { removeUploadedFile } = require('../../shared/utils/fileStorage');

const TABLE = 'magiamgiasan';
const COLUMN = 'mgg_san_ma';
const PREFIX = 'VCH';
const PAD = 7;

const CREATE_DEFAULTS = {
  mgg_san_mota: null,
  mgg_san_hinhanh: null,
  mgg_san_trangthai: true,
  mgg_san_thoidiembatdau: null,
  mgg_san_thoidiemketthuc: null,
  mgg_san_giatridontoithieu: 0,
  mgg_san_soluongconlai: null,
  mgg_san_soluongbandau: null,
  mgg_san_phantramgiam: 0,
  mgg_san_sotiengiamtoidamoilan: 0,
};

/** Chặn dữ liệu vô lý trước khi ghi DB (DB chỉ có CHECK cho từng cột). */
function assertBusinessRules(data) {
  const conLai = data.mgg_san_soluongconlai ?? 0;
  const banDau = data.mgg_san_soluongbandau;

  // magiamgiasan_mgg_san_soluongbandau_check: số lượng ban đầu phải > 0
  if (banDau !== null && banDau !== undefined && Number(banDau) <= 0) {
    throw AppError.validation([
      { field: 'mgg_san_soluongbandau', message: 'Số lượng ban đầu phải lớn hơn 0' },
    ]);
  }
  if (banDau !== null && banDau !== undefined && Number(conLai) > Number(banDau)) {
    throw AppError.validation([
      { field: 'mgg_san_soluongconlai', message: 'Số lượng còn lại không được lớn hơn số lượng ban đầu' },
    ]);
  }

  const batDau = data.mgg_san_thoidiembatdau ? new Date(data.mgg_san_thoidiembatdau) : null;
  const ketThuc = data.mgg_san_thoidiemketthuc ? new Date(data.mgg_san_thoidiemketthuc) : null;
  if (batDau && ketThuc && batDau > ketThuc) {
    throw AppError.validation([
      { field: 'mgg_san_thoidiemketthuc', message: 'Thời gian kết thúc phải sau thời gian bắt đầu' },
    ]);
  }
}

const MaGiamGiaSanService = {
  getPage: async (query) => {
    const { items, total } = await MaGiamGiaSanModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  getById: async (id) => {
    const item = await MaGiamGiaSanModel.getById(id);
    if (!item) throw AppError.notFound('Không tìm thấy mã giảm giá');
    return item;
  },

  /**
   * Tạo voucher cho sàn đang đăng nhập.
   * `stmdtl_ma` lấy từ token, không nhận từ body (BE-AUTH-02/10).
   */
  create: async (payload, stmdtlMa) => {
    const san = await SanThuongMaiModel.findById(stmdtlMa);
    if (!san) {
      throw new AppError('UNAUTHORIZED', 401, 'Tài khoản sàn không hợp lệ');
    }

    const data = { ...CREATE_DEFAULTS, ...payload };
    // Không gửi số lượng còn lại thì mặc định bằng số lượng ban đầu.
    if (data.mgg_san_soluongconlai === null || data.mgg_san_soluongconlai === undefined) {
      data.mgg_san_soluongconlai = data.mgg_san_soluongbandau;
    }
    assertBusinessRules(data);

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const ma = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await MaGiamGiaSanModel.insert({ ...data, mgg_san_ma: ma, stmdtl_ma: stmdtlMa }, client);
      await client.query('COMMIT');
      return row;
    } catch (error) {
      await client.query('ROLLBACK');
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Sàn không tồn tại');
      }
      throw error;
    } finally {
      client.release();
    }
  },

  update: async (id, payload) => {
    const current = await MaGiamGiaSanService.getById(id);
    const data = { ...current, ...payload };
    assertBusinessRules(data);

    const row = await MaGiamGiaSanModel.update(id, data);

    // Thay ảnh mới thì xoá file cũ để không rác trong public/uploads (BE-UP-05)
    if (payload.mgg_san_hinhanh && current.mgg_san_hinhanh !== payload.mgg_san_hinhanh) {
      removeUploadedFile(current.mgg_san_hinhanh);
    }
    return row;
  },

  delete: async (id) => {
    const current = await MaGiamGiaSanService.getById(id);
    try {
      const row = await MaGiamGiaSanModel.remove(id);
      removeUploadedFile(current.mgg_san_hinhanh);
      return row;
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xoá vì mã giảm giá đang được sử dụng');
      }
      throw error;
    }
  },
};

module.exports = MaGiamGiaSanService;
