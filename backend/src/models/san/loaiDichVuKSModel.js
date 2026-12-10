const db = require('../../config/db');

const LoaiDichVuKSModel = {
    getAll: async () => {
        const result = await db.query('SELECT * FROM LoaiDichVuKS ORDER BY ldvks_ma ASC');
        return result.rows;
    },

    getById: async (id) => {
        const result = await db.query('SELECT * FROM LoaiDichVuKS WHERE ldvks_ma = $1', [id]);
        return result.rows[0];
    },

    create: async (data) => {
        const query = 'INSERT INTO LoaiDichVuKS (ldvks_ma, ldvks_ten, ldvks_mota) VALUES ($1, $2, $3) RETURNING *';
        // data.ldvks_ma đã được sinh tự động từ Service
        const values = [data.ldvks_ma, data.ldvks_ten, data.ldvks_mota || null];
        const result = await db.query(query, values);
        return result.rows[0];
    },

    update: async (id, data) => {
        const query = 'UPDATE LoaiDichVuKS SET ldvks_ten = $1, ldvks_mota = $2 WHERE ldvks_ma = $3 RETURNING *';
        // Đảm bảo đúng thứ tự: Tên, Mô tả, ID
        const values = [data.ldvks_ten, data.ldvks_mota || null, id];
        const result = await db.query(query, values);
        return result.rows[0];
    },

    delete: async (id) => {
        const query = 'DELETE FROM LoaiDichVuKS WHERE ldvks_ma = $1 RETURNING *';
        const result = await db.query(query, [id]);
        return result.rows[0];
    }
};

module.exports = LoaiDichVuKSModel;