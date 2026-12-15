// src/services/khachhang/accountService.js
const bcrypt = require('bcryptjs');

const db = require('../../config/db');
const KhachHangModel = require('../../models/khachhang/khachHangModel');
const DiaChiModel = require('../../models/san/DiaChiModel');
const XaModel = require('../../models/san/xaModel');
const { AppError } = require('../../shared/errors/AppError');
const { formatDateOnly } = require('../../shared/utils/dateOnly');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');

const BCRYPT_ROUNDS = 10;
const SAI_MAT_KHAU = 'Mật khẩu hiện tại không đúng';
const XA_KHONG_TON_TAI = 'Xã/phường không tồn tại';

/** Map row (đã JOIN địa chỉ) → payload FE. Không trả `kh_hashpass` (BE-AUTH-09). */
function toProfile(row) {
  return {
    KH_Ma: row.kh_ma,
    KH_Ten: row.kh_ten,
    KH_Email: row.kh_email,
    KH_SDT: row.kh_sdt,
    KH_GioiTinh: row.kh_gioitinh,
    KH_NgaySinh: row.kh_ngaysinh ? formatDateOnly(row.kh_ngaysinh) : null,
    diaChi: row.dc_ma
      ? {
          DC_Ma: row.dc_ma,
          DC_MoTa: row.dc_mota,
          DC_GPS: row.dc_gps,
          XA_Ma: row.xa_ma,
          XA_Ten: row.xa_ten,
          TH_Ma: row.th_ma,
          TH_Ten: row.th_ten,
        }
      : null,
  };
}

const AccountService = {
  /**
   * Hồ sơ của chính khách đang đăng nhập (id lấy từ token, BE-AUTH-10).
   * @param {string} khMa
   */
  getProfile: async (khMa) => {
    const row = await KhachHangModel.findProfileById(khMa);
    if (!row) {
      throw AppError.notFound('Không tìm thấy tài khoản');
    }
    return toProfile(row);
  },

  /**
   * Cập nhật họ tên / SĐT / giới tính / ngày sinh. Email là tài khoản đăng nhập nên không sửa.
   * @param {string} khMa
   * @param {{KH_Ten:string, KH_SDT:string|null, KH_GioiTinh:boolean|null, KH_NgaySinh:string|null}} data
   */
  updateProfile: async (khMa, data) => {
    const updated = await KhachHangModel.updateProfile(khMa, {
      kh_ten: data.KH_Ten,
      kh_sdt: data.KH_SDT,
      kh_gioitinh: data.KH_GioiTinh,
      kh_ngaysinh: data.KH_NgaySinh,
    });
    if (!updated) {
      throw AppError.notFound('Không tìm thấy tài khoản');
    }
    return AccountService.getProfile(khMa);
  },

  /**
   * Đổi mật khẩu: kiểm mật khẩu hiện tại bằng bcrypt rồi ghi hash mới.
   * Sai mật khẩu hiện tại trả 422 (không phải 401 — phiên đăng nhập vẫn hợp lệ).
   * @param {string} khMa
   * @param {{currentPassword:string, newPassword:string}} data
   */
  changePassword: async (khMa, data) => {
    const row = await KhachHangModel.findById(khMa);
    if (!row) {
      throw AppError.notFound('Không tìm thấy tài khoản');
    }

    const isMatch = await bcrypt.compare(data.currentPassword, row.kh_hashpass);
    if (!isMatch) {
      throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', [
        { field: 'currentPassword', message: SAI_MAT_KHAU },
      ]);
    }

    const kh_hashpass = await bcrypt.hash(data.newPassword, BCRYPT_ROUNDS);
    await KhachHangModel.updatePassword(khMa, kh_hashpass);
    return null;
  },

  /**
   * Tạo mới hoặc cập nhật địa chỉ của khách.
   * Lần đầu: sinh `dc_ma` tuần tự trong transaction (BE-GEN-04) rồi gán vào `khachhang.dc_ma`;
   * các lần sau: sửa đúng dòng `dia_chi` đang dùng, không tạo rác.
   * @param {string} khMa
   * @param {{XA_Ma:string, DC_MoTa:string|null, DC_GPS:string|null}} data
   */
  updateAddress: async (khMa, data) => {
    const khach = await KhachHangModel.findById(khMa);
    if (!khach) {
      throw AppError.notFound('Không tìm thấy tài khoản');
    }

    const xa = await XaModel.getById(data.XA_Ma);
    if (!xa) {
      throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', [
        { field: 'XA_Ma', message: XA_KHONG_TON_TAI },
      ]);
    }

    const payload = {
      DC_MoTa: data.DC_MoTa,
      DC_GPS: data.DC_GPS,
      XA_Ma: data.XA_Ma,
    };

    if (khach.dc_ma) {
      await DiaChiModel.update(khach.dc_ma, payload);
    } else {
      const client = await db.connect();
      try {
        await client.query('BEGIN');
        const dcMa = await nextCodeWithLock(client, 'DC_', 'dia_chi', 'dc_ma', 6);
        await DiaChiModel.insertWithId(dcMa, payload, client);
        await KhachHangModel.updateAddressId(khMa, dcMa, client);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }

    const row = await KhachHangModel.findProfileById(khMa);
    return toProfile(row).diaChi;
  },
};

module.exports = AccountService;
