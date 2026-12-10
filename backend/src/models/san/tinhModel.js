const db = require('../../config/db');

const TinhModel = {
    getAll: async () => {
        const result = await db.query('SELECT * FROM TINH ORDER BY TH_Ma ASC');
        return result.rows;
    },

    getById: async (id) => {
        const result = await db.query('SELECT * FROM TINH WHERE TH_Ma = $1', [id]);
        return result.rows[0];
    },

    create: async (data) => {
        const query = 'INSERT INTO TINH (TH_Ma, TH_Ten, TH_GPS) VALUES ($1, $2, $3) RETURNING *';
        const values = [data.TH_Ma, data.TH_Ten, data.TH_GPS];
        const result = await db.query(query, values);
        return result.rows[0];
    },

    update: async (id, data) => {
        const query = 'UPDATE TINH SET TH_Ten = $1, TH_GPS = $2 WHERE TH_Ma = $3 RETURNING *';
        // Đã sửa data.TH_MoTa thành data.TH_GPS
        const values = [data.TH_Ten, data.TH_GPS, id]; 
        const result = await db.query(query, values);
        return result.rows[0];
    },

    delete: async (id) => {
        const query = 'DELETE FROM TINH WHERE TH_Ma = $1 RETURNING *';
        const result = await db.query(query, [id]);
        return result.rows[0];
    }
};

module.exports = TinhModel;