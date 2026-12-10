const pool = require('../../config/db');

const NganhDichVuModel = {
  // ✅ Hàm lấy mã lớn nhất để sinh mã tiếp theo
  getLatestMa: async () => {
    // Tìm các mã có tiền tố NDV_
    const result = await pool.query(
      "SELECT ndv_ma FROM NganhDichVu WHERE ndv_ma LIKE 'NDV_%' ORDER BY ndv_ma DESC LIMIT 1"
    );
    return result.rows[0]?.ndv_ma || null;
  },

  // ✅ Sửa hàm create để tự động sinh mã (bỏ qua NDV_Ma từ Frontend)
  create: async (data) => {
    const { NDV_Ten, NDV_MoTa, NDV_Cha } = data;
    
    // Sinh mã tự động
    let newMa = 'NDV_000001';
    const latest = await NganhDichVuModel.getLatestMa();
    if (latest) {
      const currentNum = parseInt(latest.substring(4), 10);
      const nextNum = currentNum + 1;
      newMa = 'NDV_' + nextNum.toString().padStart(6, '0');
    }

    // Nếu NDV_Cha là chuỗi rỗng thì chuyển thành null (để thành cấp gốc)
    const finalParent = (NDV_Cha === "" || NDV_Cha === undefined) ? null : NDV_Cha;
    
    const query = `
      INSERT INTO NganhDichVu (ndv_ma, ndv_ten, ndv_mota, ndv_cha) 
      VALUES ($1, $2, $3, $4) 
      RETURNING 
        ndv_ma AS "NDV_Ma", 
        ndv_ten AS "NDV_Ten", 
        ndv_mota AS "NDV_MoTa", 
        ndv_cha AS "NDV_Cha";
    `;
    const result = await pool.query(query, [newMa, NDV_Ten, NDV_MoTa || null, finalParent]);
    return result.rows[0];
  },

  update: async (id, data) => {
    const { NDV_Ten, NDV_MoTa } = data;
    const query = `
      UPDATE NganhDichVu 
      SET ndv_ten = $1, ndv_mota = $2 
      WHERE ndv_ma = $3 
      RETURNING 
        ndv_ma AS "NDV_Ma", 
        ndv_ten AS "NDV_Ten", 
        ndv_mota AS "NDV_MoTa", 
        ndv_cha AS "NDV_Cha";
    `;
    const result = await pool.query(query, [NDV_Ten, NDV_MoTa || null, id]);
    return result.rows[0];
  },

  delete: async (id) => {
    await pool.query('DELETE FROM PhiChiecKhauSan WHERE ndv_ma = $1', [id]);
    const result = await pool.query('DELETE FROM NganhDichVu WHERE ndv_ma = $1 RETURNING *', [id]);
    return result.rows[0];
  },
  getLeafNodes: async () => {
    const query = `
      SELECT ndv_ma AS "NDV_Ma", ndv_ten AS "NDV_Ten"
      FROM NganhDichVu
      WHERE ndv_ma NOT IN (
          SELECT DISTINCT ndv_cha FROM NganhDichVu WHERE ndv_cha IS NOT NULL
      )
      ORDER BY ndv_ten ASC;
    `;
    const result = await pool.query(query);
    return result.rows;
  }
};

module.exports = NganhDichVuModel;