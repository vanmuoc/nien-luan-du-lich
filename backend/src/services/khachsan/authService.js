// src/services/khachsan/authService.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const KhachSanModel = require('../../models/khachsan/khachSanModel');
const DiaChiModel = require('../../models/san/DiaChiModel');
const { AppError } = require('../../shared/errors/AppError');
const { ROLE_BY_ACCOUNT } = require('../../shared/constants/roles');

/** Role suy ra từ bảng đăng nhập, không hard-code theo từng tài khoản. */
const ACCOUNT_ROLE = ROLE_BY_ACCOUNT.khachsan;
const TOKEN_TTL = '1d';

/**
 * Map payload của client sang key lowercase dùng trong model (§6.4).
 * @param {{KS_Ten?:string, KS_Email:string, KS_SDT?:string}} input
 */
function toHotelData(input) {
  return {
    ten: input.KS_Ten,
    email: input.KS_Email,
    sdt: input.KS_SDT,
  };
}

const AuthService = {
  /**
   * Đăng nhập tài khoản khách sạn.
   * @param {string} email
   * @param {string} password
   */
  loginKhachSan: async (email, password) => {
    const khachsan = await KhachSanModel.findByEmail(email);

    // Cùng một message cho sai email và sai mật khẩu (BE-AUTH-08)
    if (!khachsan) {
      throw new AppError('UNAUTHORIZED', 401, 'Email hoặc mật khẩu không đúng!');
    }

    const isMatch = await bcrypt.compare(password, khachsan.ks_hashpass);
    if (!isMatch) {
      throw new AppError('UNAUTHORIZED', 401, 'Email hoặc mật khẩu không đúng!');
    }

    const token = jwt.sign({ id: khachsan.ks_ma, role: ACCOUNT_ROLE }, process.env.JWT_SECRET, {
      expiresIn: TOKEN_TTL,
    });

    return {
      token,
      user: {
        KS_Ma: khachsan.ks_ma,
        KS_Ten: khachsan.ks_ten,
        KS_Email: khachsan.ks_email,
        role: ACCOUNT_ROLE,
      },
    };
  },

  /**
   * Đăng ký tài khoản khách sạn.
   * @param {{KS_Ten:string, KS_Email:string, KS_SDT?:string, password:string}} input
   */
  registerKhachSan: async (input) => {
    const data = toHotelData(input);

    const existing = await KhachSanModel.findByEmail(data.email);
    if (existing) {
      throw AppError.duplicate('Email này đã được đăng ký!');
    }

    const hashedPassword = await bcrypt.hash(input.password, 10);

    let newMa = 'KS00000001';
    const latestMa = await KhachSanModel.getLatestMa();
    if (latestMa) {
      const currentNumber = parseInt(latestMa.substring(2), 10);
      newMa = `KS${String(currentNumber + 1).padStart(8, '0')}`;
    }

    // Model dùng key lowercase theo cột thật của bảng khachsan (§6.4)
    return KhachSanModel.createSan({
      ks_ma: newMa,
      ks_ten: data.ten,
      ks_email: data.email,
      ks_sdt: data.sdt,
      ks_hashpass: hashedPassword,
    });
  },

  /**
   * Cập nhật hồ sơ khách sạn.
   * Chỉ nhận tên/email/sđt/mật khẩu (whitelist); `ks_danhgia` do hệ thống tự tính
   * (UC-KS-DANHGIA-01) nên không nằm trong payload gửi xuống model.
   * @param {string} id
   * @param {object} data
   */
  updateProfile: async (id, data) => {
    const payload = {
      ks_ten: data.KS_Ten,
      ks_email: data.KS_Email,
      ks_sdt: data.KS_SDT,
    };
    if (data.password) {
      payload.ks_hashpass = await bcrypt.hash(data.password, 10);
    }
    return KhachSanModel.updateProfile(id, payload);
  },

  /**
   * Hồ sơ khách sạn kèm địa chỉ. Không trả hash mật khẩu (BE-AUTH-09).
   * @param {string} ksMa
   */
  getProfile: async (ksMa) => {
    const data = await KhachSanModel.getProfileWithAddress(ksMa);
    if (!data) {
      throw AppError.notFound('Không tìm thấy khách sạn');
    }
    delete data.ks_hashpass;
    return data;
  },

  /**
   * Địa chỉ của khách sạn; `null` nếu chưa khai báo.
   * @param {string} ksMa
   */
  getAddress: async (ksMa) => {
    const khachsan = await KhachSanModel.getById(ksMa);
    if (!khachsan) {
      throw AppError.notFound('Không tìm thấy khách sạn');
    }
    if (!khachsan.dc_ma) return null;
    return (await DiaChiModel.getByIdWithTinh(khachsan.dc_ma)) || null;
  },

  /**
   * Tạo mới hoặc cập nhật địa chỉ của khách sạn.
   * @param {string} ksMa
   * @param {object} body
   */
  updateAddress: async (ksMa, body) => {
    const khachsan = await KhachSanModel.getById(ksMa);
    if (!khachsan) {
      throw AppError.notFound('Không tìm thấy khách sạn');
    }

    if (khachsan.dc_ma) {
      return DiaChiModel.update(khachsan.dc_ma, body);
    }

    const diaChi = await DiaChiModel.create(body);
    await KhachSanModel.updateAddressId(ksMa, diaChi.dc_ma);
    return diaChi;
  },
};

module.exports = AuthService;
