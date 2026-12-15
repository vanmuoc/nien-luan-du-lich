// src/services/khachhang/authService.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const db = require('../../config/db');
const KhachHangModel = require('../../models/khachhang/khachHangModel');
const { AppError } = require('../../shared/errors/AppError');
const { ROLES } = require('../../shared/constants/roles');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');

const TOKEN_TTL = '1d';
const BCRYPT_ROUNDS = 10;

// Cùng một message cho email sai và mật khẩu sai (BE-AUTH-08) — không lộ tài khoản có tồn tại.
const SAI_DANG_NHAP = 'Email hoặc mật khẩu không đúng!';
const EMAIL_DA_DANG_KY = 'Email này đã được đăng ký';

/** Payload an toàn trả về FE — không có hash, không có dc_ma (BE-AUTH-09). */
function toPublicUser(row) {
  return {
    KH_Ma: row.kh_ma,
    KH_Ten: row.kh_ten,
    KH_Email: row.kh_email,
    KH_SDT: row.kh_sdt,
    role: ROLES.CUSTOMER,
  };
}

const AuthService = {
  /**
   * Đăng ký tài khoản khách hàng.
   * Mã `kh_ma` sinh trong transaction + advisory lock để 2 người đăng ký cùng lúc
   * không ra trùng mã (BE-GEN-04).
   *
   * @param {{KH_Ten:string, KH_Email:string, KH_SDT?:string|null, password:string}} input
   */
  registerKhachHang: async (input) => {
    const existing = await KhachHangModel.findByEmail(input.KH_Email);
    if (existing) {
      throw AppError.duplicate(EMAIL_DA_DANG_KY);
    }

    const kh_hashpass = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const client = await db.connect();

    try {
      await client.query('BEGIN');
      const khMa = await nextCodeWithLock(client, 'KH', 'khachhang', 'kh_ma', 8);
      const row = await KhachHangModel.insert(
        {
          kh_ma: khMa,
          kh_ten: input.KH_Ten,
          kh_sdt: input.KH_SDT,
          kh_email: input.KH_Email,
          kh_hashpass,
        },
        client
      );
      await client.query('COMMIT');

      const { role, ...user } = toPublicUser(row);
      return user;
    } catch (error) {
      await client.query('ROLLBACK');
      // 23505: hai request cùng email lọt qua bước kiểm phía trên → vẫn trả 409
      if (error && error.code === '23505') {
        throw AppError.duplicate(EMAIL_DA_DANG_KY);
      }
      throw error;
    } finally {
      client.release();
    }
  },

  /**
   * Đăng nhập khách hàng bằng email.
   * @param {string} email email đã chuẩn hoá lowercase
   * @param {string} password
   */
  loginKhachHang: async (email, password) => {
    const khachhang = await KhachHangModel.findByEmail(email);
    if (!khachhang) {
      throw new AppError('UNAUTHORIZED', 401, SAI_DANG_NHAP);
    }

    const isMatch = await bcrypt.compare(password, khachhang.kh_hashpass);
    if (!isMatch) {
      throw new AppError('UNAUTHORIZED', 401, SAI_DANG_NHAP);
    }

    const token = jwt.sign(
      { id: khachhang.kh_ma, role: ROLES.CUSTOMER },
      process.env.JWT_SECRET,
      { expiresIn: TOKEN_TTL }
    );

    return { token, user: toPublicUser(khachhang) };
  },
};

module.exports = AuthService;
