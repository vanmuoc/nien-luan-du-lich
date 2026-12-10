const db = require('../../config/db');

const TrangThaiSanhModel = {
    getAll: async () => {
        const result = await db.query('SELECT * FROM trangthaisanh ORDER BY tts_ma ASC');
        return result.rows;
    },

    getById: async (id) => {
        const result = await db.query('SELECT * FROM trangthaisanh WHERE tts_ma = $1', [id]);
        return result.rows[0];
    },

    create: async (data) => {
        const query = 'INSERT INTO trangthaisanh (tts_ma, tts_ten, tts_mota) VALUES ($1, $2, $3) RETURNING *';
        // data.tts_ma sẽ được sinh ra từ Service
        const values = [data.tts_ma, data.tts_ten, data.tts_mota];
        const result = await db.query(query, values);
        return result.rows[0];
    },

    update: async (id, data) => {
        const query = 'UPDATE trangthaisanh SET tts_ten = $1, tts_mota = $2 WHERE tts_ma = $3 RETURNING *';
        // ĐÃ SỬA: $1 là data.tts_ten, $2 là data.tts_mota, $3 là id
        const values = [data.tts_ten, data.tts_mota, id];
        const result = await db.query(query, values);
        return result.rows[0];
    },

    delete: async (id) => {
        const query = 'DELETE FROM trangthaisanh WHERE tts_ma = $1 RETURNING *';
        const result = await db.query(query, [id]);
        return result.rows[0];
    }
};

module.exports = TrangThaiSanhModel;