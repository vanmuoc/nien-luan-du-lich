const db = require('../../config/db');

const TrangThaiPhongModel = {
    // 1. Lấy tất cả
    getAll: async () => {
        const result = await db.query('SELECT * FROM trang_thai_phong ORDER BY ttp_ma ASC');
        return result.rows;
    },

    // 2. Lấy 1 theo mã
    getById: async (id) => {
        const result = await db.query('SELECT * FROM trang_thai_phong WHERE ttp_ma = $1', [id]);
        return result.rows[0];
    },

    // 3. Thêm mới (Nhận mã đã được tính toán từ Service)
    create: async (data) => {
        const query = 'INSERT INTO trang_thai_phong (ttp_ma, ttp_ten, ttp_mota) VALUES ($1, $2, $3) RETURNING *';
        const values = [data.ttp_ma, data.ttp_ten, data.ttp_mota];
        const result = await db.query(query, values);
        return result.rows[0];
    },

    // 4. Cập nhật (Không sửa mã)
    update: async (id, data) => {
        const query = 'UPDATE trang_thai_phong SET ttp_ten = $1, ttp_mota = $2 WHERE ttp_ma = $3 RETURNING *';
        const values = [data.ttp_ma, data.ttp_mota, id];
        const result = await db.query(query, values);
        return result.rows[0];
    },

    // 5. Xóa
    delete: async (id) => {
        const query = 'DELETE FROM trang_thai_phong WHERE ttp_ma = $1 RETURNING *';
        const result = await db.query(query, [id]);
        return result.rows[0];
    }
};

module.exports = TrangThaiPhongModel;