// src/models/khachhang/khachHangModel.js
const db = require('../../config/db');

const TABLE = 'khachhang';

/**
 * Hồ sơ + địa chỉ trong một truy vấn. Dùng LEFT JOIN vì khách có thể chưa có
 * địa chỉ (`dc_ma` NULL) hoặc địa chỉ chưa chọn xã.
 */
const PROFILE_SELECT = `
  SELECT k.kh_ma, k.kh_ten, k.kh_sdt, k.kh_email,
         k.kh_gioitinh, k.kh_ngaysinh, k.dc_ma,
         dc.dc_mota, dc.dc_gps, dc.xa_ma,
         xa.xa_ten, t.th_ma, t.th_ten
    FROM khachhang k
    LEFT JOIN dia_chi dc ON dc.dc_ma = k.dc_ma
    LEFT JOIN xa ON xa.xa_ma = dc.xa_ma
    LEFT JOIN tinh t ON t.th_ma = xa.th_ma
`;

/**
 * Tài khoản khách hàng (UC-KH-TAIKHOAN-01, UC-KH-TAIKHOAN-02). Chỉ SQL + map row (BE-MD-01).
 * `kh_hashpass` chỉ rời khỏi model để service so bcrypt, không trả ra response.
 */
const KhachHangModel = {
  /**
   * Tìm theo email, không phân biệt hoa/thường
   * (DB có unique index `LOWER(kh_email)` nên chỉ có tối đa 1 dòng).
   */
  findByEmail: async (email, client = db) => {
    const { rows } = await client.query(
      `SELECT kh_ma, kh_ten, kh_sdt, kh_email, kh_hashpass, dc_ma
         FROM ${TABLE}
        WHERE LOWER(kh_email) = LOWER($1)
        LIMIT 1`,
      [email]
    );
    return rows[0] || null;
  },

  /**
   * Thêm tài khoản mới. `dc_ma` để NULL vì đăng ký không bắt buộc địa chỉ
   * (migration 007 đã bỏ NOT NULL).
   */
  insert: async (data, client = db) => {
    const { rows } = await client.query(
      `INSERT INTO ${TABLE} (kh_ma, kh_ten, kh_sdt, kh_email, kh_hashpass)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING kh_ma, kh_ten, kh_sdt, kh_email`,
      [data.kh_ma, data.kh_ten, data.kh_sdt ?? null, data.kh_email, data.kh_hashpass]
    );
    return rows[0];
  },

  /** Một dòng theo khoá chính, kèm hash để service so mật khẩu (UC-KH-TAIKHOAN-02). */
  findById: async (id, client = db) => {
    const { rows } = await client.query(
      `SELECT kh_ma, kh_ten, kh_sdt, kh_email, kh_hashpass,
              kh_gioitinh, kh_ngaysinh, dc_ma
         FROM ${TABLE}
        WHERE kh_ma = $1
        LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  /** Hồ sơ kèm địa chỉ đã ghép tên xã/tỉnh — dùng cho trang tài khoản. */
  findProfileById: async (id) => {
    const { rows } = await db.query(`${PROFILE_SELECT} WHERE k.kh_ma = $1 LIMIT 1`, [id]);
    return rows[0] || null;
  },

  /** Cập nhật 4 trường hồ sơ cho phép sửa (không đụng email/mật khẩu). */
  updateProfile: async (id, data, client = db) => {
    const { rows } = await client.query(
      `UPDATE ${TABLE}
          SET kh_ten = $1,
              kh_sdt = $2,
              kh_gioitinh = $3,
              kh_ngaysinh = $4
        WHERE kh_ma = $5
        RETURNING kh_ma, kh_ten, kh_sdt, kh_gioitinh, kh_ngaysinh`,
      [data.kh_ten, data.kh_sdt, data.kh_gioitinh, data.kh_ngaysinh, id]
    );
    return rows[0] || null;
  },

  updatePassword: async (id, khHashpass, client = db) => {
    const { rows } = await client.query(
      `UPDATE ${TABLE}
          SET kh_hashpass = $1
        WHERE kh_ma = $2
        RETURNING kh_ma`,
      [khHashpass, id]
    );
    return rows[0] || null;
  },

  updateAddressId: async (id, dcMa, client = db) => {
    const { rows } = await client.query(
      `UPDATE ${TABLE}
          SET dc_ma = $1
        WHERE kh_ma = $2
        RETURNING kh_ma, dc_ma`,
      [dcMa, id]
    );
    return rows[0] || null;
  },
};

module.exports = KhachHangModel;
