const db = require('../../config/db');

const NganHangModel = {
    // 1. Lấy tất cả
    getAll: async () => {
        const result = await db.query('SELECT * FROM nganhang ORDER BY NHG_Ma ASC');
        return result.rows;
    },

    // 2. Lấy 1 theo mã
    getById: async (id) => {
        const result = await db.query('SELECT * FROM nganhang WHERE NHG_Ma = $1', [id]);
        return result.rows[0];
    },

    // 3. Thêm mới (Nhận mã đã được tính toán t`ừ Service)
    create: async (data) => {
        const query = 'INSERT INTO nganhang (NHG_Ma, NHG_Ten) VALUES ($1, $2, $3) RETURNING *';
        const values = [data.NHG_Ma, data.NHG_Ten, data.TTD_MoTa];
        const result = await db.query(query, values);
        return result.rows[0];
    },

    // 4. Cập nhật (Không sửa mã)
    update: async (id, data) => {
        const query = 'UPDATE nganhang SET NHG_Ten = $1 WHERE NHG_Ma = $2 RETURNING *';
        const values = [data.NHG_Ten, id];
        const result = await db.query(query, values);
        return result.rows[0];
    },

    // 5. Xóa
    delete: async (id) => {
        const query = 'DELETE FROM nganhang WHERE NHG_Ma = $1 RETURNING *';
        const result = await db.query(query, [id]);
        return result.rows[0];
    }
};

module.exports = NganHangModel;