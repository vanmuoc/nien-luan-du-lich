// src/services/khachsan/maGiamGiaKhachSanService.js
const db = require('../../config/db');
const MaGiamGiaKhachSanModel = require('../../models/khachsan/maGiamGiaKhachSanModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { buildMeta } = require('../../shared/utils/paging');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { removeUploadedFile } = require('../../shared/utils/fileStorage');

const TABLE = 'magiamgiakhachsan';
const COLUMN = 'mgg_ks_ma';
const PREFIX = 'MGG';
const PAD = 7;

const CREATE_DEFAULTS = {
  mgg_ks_mota: null,
  mgg_ks_hinhanh: null,
  mgg_ks_trangthai: true,
  mgg_ks_thoigianbatdau: null,
  mgg_ks_thoigianketthuc: null,
  mgg_ks_soluongbandau: null,
  mgg_ks_giatritoithieu: 0,
  mgg_ks_tiengiamtoidamoilan: 0,
  mgg_ks_phantram: 0,
  mgg_ks_soluongconlai: null,
};

/** Chặn dữ liệu vô lý trước khi ghi DB (DB chỉ có CHECK cho từng cột). */
function assertBusinessRules(data) {
  const banDau = data.mgg_ks_soluongbandau;
  const conLai = data.mgg_ks_soluongconlai ?? 0;

  // magiamgiakhachsan_mgg_ks_soluongbandau_check: số lượng ban đầu phải > 0
  if (banDau !== null && banDau !== undefined && Number(banDau) <= 0) {
    throw AppError.validation([
      { field: 'mgg_ks_soluongbandau', message: 'Số lượng ban đầu phải lớn hơn 0' },
    ]);
  }
  if (banDau !== null && banDau !== undefined && Number(conLai) > Number(banDau)) {
    throw AppError.validation([
      {
        field: 'mgg_ks_soluongconlai',
        message: 'Số lượng còn lại không được lớn hơn số lượng ban đầu',
      },
    ]);
  }

  const batDau = data.mgg_ks_thoigianbatdau ? new Date(data.mgg_ks_thoigianbatdau) : null;
  const ketThuc = data.mgg_ks_thoigianketthuc ? new Date(data.mgg_ks_thoigianketthuc) : null;
  if (batDau && ketThuc && batDau > ketThuc) {
    throw AppError.validation([
      {
        field: 'mgg_ks_thoigianketthuc',
        message: 'Thời gian kết thúc phải sau thời gian bắt đầu',
      },
    ]);
  }
}

const MaGiamGiaKhachSanService = {
  getPage: async (ksMa, query) => {
    const { items, total } = await MaGiamGiaKhachSanModel.getPage({ ...query, ksMa });
    return { items, meta: buildMeta(query, total) };
  },

  create: async (ksMa, payload) => {
    const data = { ...CREATE_DEFAULTS, ...payload };
    // Không gửi số lượng còn lại thì mặc định bằng số lượng ban đầu.
    if (data.mgg_ks_soluongconlai === null || data.mgg_ks_soluongconlai === undefined) {
      data.mgg_ks_soluongconlai = data.mgg_ks_soluongbandau;
    }
    assertBusinessRules(data);

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const ma = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);
      const row = await MaGiamGiaKhachSanModel.insert(
        { ...data, mgg_ks_ma: ma, ks_ma: ksMa },
        client
      );
      await client.query('COMMIT');
      return row;
    } catch (error) {
      await client.query('ROLLBACK');
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Khách sạn không tồn tại');
      }
      throw error;
    } finally {
      client.release();
    }
  },

  update: async (ksMa, id, payload) => {
    const current = await MaGiamGiaKhachSanModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy mã giảm giá');

    const data = { ...current, ...payload };
    assertBusinessRules(data);

    const row = await MaGiamGiaKhachSanModel.update(id, data);

    // Thay ảnh mới thì xoá file cũ để không rác trong public/uploads (BE-UP-05)
    if (payload.mgg_ks_hinhanh && current.mgg_ks_hinhanh !== payload.mgg_ks_hinhanh) {
      removeUploadedFile(current.mgg_ks_hinhanh);
    }
    return row;
  },

  delete: async (ksMa, id) => {
    const current = await MaGiamGiaKhachSanModel.findOwned(id, ksMa);
    if (!current) throw AppError.notFound('Không tìm thấy mã giảm giá');

    try {
      const row = await MaGiamGiaKhachSanModel.remove(id);
      removeUploadedFile(current.mgg_ks_hinhanh);
      return row;
    } catch (error) {
      if (isForeignKeyError(error)) {
        throw new AppError('FK_CONSTRAINT', 409, 'Không thể xoá vì mã giảm giá đang được sử dụng');
      }
      throw error;
    }
  },
};

module.exports = MaGiamGiaKhachSanService;
