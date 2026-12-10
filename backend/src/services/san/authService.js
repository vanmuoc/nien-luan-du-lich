// src/services/san/authService.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const SanThuongMaiModel = require('../../models/san/sanThuongMaiModel');
const { AppError } = require('../../shared/errors/AppError');
const { ROLE_BY_ACCOUNT } = require('../../shared/constants/roles');

/** Role suy ra từ bảng đăng nhập, không hard-code theo từng tài khoản. */
const ACCOUNT_ROLE = ROLE_BY_ACCOUNT.santhuongmaidientudulich;
const TOKEN_TTL = '1d';

/**
 * Map payload PascalCase của client sang key lowercase dùng trong model (BE-MD §6.4).
 * @param {{STMDTL_Ten?:string, STMDTL_Email:string, STMDTL_SDT?:string}} input
 */
function toAccountData(input) {
  return {
    ten: input.STMDTL_Ten,
    email: input.STMDTL_Email,
    sdt: input.STMDTL_SDT,
  };
}

const AuthService = {
  /**
   * Đăng nhập tài khoản sàn.
   * @param {string} email
   * @param {string} password
   */
  loginSan: async (email, password) => {
    const san = await SanThuongMaiModel.findByEmail(email);

    // Cùng một message cho sai email và sai mật khẩu (BE-AUTH-08)
    if (!san) {
      throw new AppError('UNAUTHORIZED', 401, 'Email hoặc mật khẩu không đúng!');
    }

    const isMatch = await bcrypt.compare(password, san.stmdtl_hashpass);
    if (!isMatch) {
      throw new AppError('UNAUTHORIZED', 401, 'Email hoặc mật khẩu không đúng!');
    }

    const token = jwt.sign({ id: san.stmdtl_ma, role: ACCOUNT_ROLE }, process.env.JWT_SECRET, {
      expiresIn: TOKEN_TTL,
    });

    return {
      token,
      user: {
        STMDTL_Ma: san.stmdtl_ma,
        STMDTL_Ten: san.stmdtl_ten,
        STMDTL_Email: san.stmdtl_email,
        role: ACCOUNT_ROLE,
      },
    };
  },

  /**
   * Đăng ký tài khoản sàn.
   * @param {{STMDTL_Ten:string, STMDTL_Email:string, STMDTL_SDT?:string, password:string}} input
   */
  registerSan: async (input) => {
    const data = toAccountData(input);

    const existing = await SanThuongMaiModel.findByEmail(data.email);
    if (existing) {
      throw AppError.duplicate('Email này đã được đăng ký!');
    }

    const hashedPassword = await bcrypt.hash(input.password, 10);

    let newMa = 'ST00000001';
    const latestMa = await SanThuongMaiModel.getLatestMa();
    if (latestMa) {
      const currentNumber = parseInt(latestMa.substring(2), 10);
      newMa = `ST${String(currentNumber + 1).padStart(8, '0')}`;
    }

    return SanThuongMaiModel.createSan({
      STMDTL_Ma: newMa,
      STMDTL_Ten: data.ten,
      STMDTL_Email: data.email,
      STMDTL_SDT: data.sdt,
      STMDTL_HashPass: hashedPassword,
    });
  },
};

module.exports = AuthService;
