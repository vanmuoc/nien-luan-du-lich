const db = require('../../config/db');

const TrangThaiDonModel = {
    // 1. Lấy tất cả
    getAll: async () => {
        const result = await db.query('SELECT * FROM TrangThaiDon ORDER BY TTD_Ma ASC');
        return result.rows;
    },

    // 2. Lấy 1 theo mã
    getById: async (id) => {
        const result = await db.query('SELECT * FROM TrangThaiDon WHERE TTD_Ma = $1', [id]);
        return result.rows[0];
    },

    // 3. Thêm mới (Nhận mã đã được tính toán từ Service)
    create: async (data) => {
        const query = 'INSERT INTO TrangThaiDon (TTD_Ma, TTD_Ten, TTD_MoTa) VALUES ($1, $2, $3) RETURNING *';
        const values = [data.TTD_Ma, data.TTD_Ten, data.TTD_MoTa];
        const result = await db.query(query, values);
        return result.rows[0];
    },

    // 4. Cập nhật (Không sửa mã)
    update: async (id, data) => {
        const query = 'UPDATE TrangThaiDon SET TTD_Ten = $1, TTD_MoTa = $2 WHERE TTD_Ma = $3 RETURNING *';
        const values = [data.TTD_Ten, data.TTD_MoTa, id];
        const result = await db.query(query, values);
        return result.rows[0];
    },

    // 5. Xóa
    delete: async (id) => {
        const query = 'DELETE FROM TrangThaiDon WHERE TTD_Ma = $1 RETURNING *';
        const result = await db.query(query, [id]);
        return result.rows[0];
    }
};

module.exports = TrangThaiDonModel;