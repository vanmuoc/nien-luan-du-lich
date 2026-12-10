const pool = require('../../config/db');

const TangModel = {
  getByKhuMa: async (khuMa) => {
    // ✅ Sắp xếp theo thu_tu tăng dần, nếu trùng thì xếp theo tên
    const result = await pool.query(
      'SELECT * FROM tang WHERE khu_ma = $1 ORDER BY thu_tu ASC, tang_ten ASC',
      [khuMa]
    );
    return result.rows;
  },
  getById: async (id) => {
    const result = await pool.query('SELECT * FROM tang WHERE tang_stt = $1', [id]);
    return result.rows[0];
  },
  getLatestMa: async () => {
    const result = await pool.query(
      "SELECT tang_stt FROM tang WHERE tang_stt LIKE 'TANG%' ORDER BY tang_stt DESC LIMIT 1"
    );
    return result.rows[0]?.tang_stt || null;
  },
  // ✅ Lấy thứ tự lớn nhất hiện tại để thêm tầng mới vào cuối
  getMaxThuTu: async (khuMa) => {
    const result = await pool.query('SELECT MAX(thu_tu) as max_tt FROM tang WHERE khu_ma = $1', [khuMa]);
    return result.rows[0].max_tt || 0;
  },
  create: async (data) => {
    const { tang_stt, tang_ten, khu_ma, thu_tu } = data;
    const query = `INSERT INTO tang (tang_stt, tang_ten, khu_ma, thu_tu) VALUES ($1, $2, $3, $4) RETURNING *;`;
    const result = await pool.query(query, [tang_stt, tang_ten, khu_ma, thu_tu]);
    return result.rows[0];
  },
  update: async (id, data) => {
    const { tang_ten } = data;
    const query = `UPDATE tang SET tang_ten = $1 WHERE tang_stt = $2 RETURNING *;`;
    const result = await pool.query(query, [tang_ten, id]);
    return result.rows[0];
  },
  // ✅ Cập nhật thứ tự (Dùng cho tính năng kéo thả / lên xuống)
  updateOrder: async (id, thu_tu) => {
    const query = `UPDATE tang SET thu_tu = $1 WHERE tang_stt = $2 RETURNING *;`;
    const result = await pool.query(query, [thu_tu, id]);
    return result.rows[0];
  },
  delete: async (id) => {
    const result = await pool.query('DELETE FROM tang WHERE tang_stt = $1 RETURNING *', [id]);
    return result.rows[0];
  },
};

module.exports = TangModel;