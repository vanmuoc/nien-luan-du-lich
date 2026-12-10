const db = require('../../config/db');

const XaModel = {
    getAll: async () => {
        const result = await db.query('SELECT * FROM XA ORDER BY XA_Ma ASC');
        return result.rows;
    },

    getById: async (id) => {
        const result = await db.query('SELECT * FROM XA WHERE XA_Ma = $1', [id]);
        return result.rows[0];
    },

    create: async (data) => {
        // Thêm TH_Ma vào câu lệnh INSERT
        const query = 'INSERT INTO XA (XA_Ma, XA_Ten, Xa_GPS, TH_Ma) VALUES ($1, $2, $3, $4) RETURNING *';
        const values = [data.XA_Ma, data.XA_Ten, data.Xa_GPS, data.TH_Ma];
        const result = await db.query(query, values);
        return result.rows[0];
    },

    update: async (id, data) => {
        // Thêm TH_Ma vào câu lệnh UPDATE
        const query = 'UPDATE XA SET XA_Ten = $1, Xa_GPS = $2, TH_Ma = $3 WHERE XA_Ma = $4 RETURNING *';
        const values = [data.XA_Ten, data.Xa_GPS, data.TH_Ma, id];
        const result = await db.query(query, values);
        return result.rows[0];
    },

    delete: async (id) => {
        const query = 'DELETE FROM XA WHERE XA_Ma = $1 RETURNING *';
        const result = await db.query(query, [id]);
        return result.rows[0];
    }
};

module.exports = XaModel;