const db = require('../../config/db');

const DiaChiModel = {
    getById: async (id) => {
        if (!id) return null; 
        const result = await db.query('SELECT * FROM DIA_CHI WHERE DC_Ma = $1', [id]);
        return result.rows[0];
    },
    /** Địa chỉ kèm mã tỉnh của xã, để FE chọn sẵn Tỉnh/Xã trên form. */
    getByIdWithTinh: async (id) => {
        if (!id) return null;
        const result = await db.query(
            `SELECT dc.dc_ma, dc.dc_mota, dc.dc_gps, dc.xa_ma, xa.th_ma
               FROM dia_chi dc
               JOIN xa ON xa.xa_ma = dc.xa_ma
              WHERE dc.dc_ma = $1`,
            [id]
        );
        return result.rows[0];
    },
    create: async (data) => {
        const newId = "DC_" + Math.floor(Math.random() * 1000000); // Sinh mã DC_xxx
        const query = 'INSERT INTO DIA_CHI (DC_Ma, DC_MoTa, DC_GPS, XA_Ma) VALUES ($1, $2, $3, $4) RETURNING *';
        const values = [newId, data.DC_MoTa, data.DC_GPS || null, data.XA_Ma];
        const result = await db.query(query, values);
        return result.rows[0];
    },
    /**
     * Thêm địa chỉ với mã đã sinh sẵn (dùng `nextCodeWithLock` trong transaction).
     * Luồng khách hàng (UC-KH-TAIKHOAN-02) dùng hàm này để mã `dc_ma` không trùng;
     * `create` phía trên giữ nguyên cho luồng khách sạn đang chạy.
     */
    insertWithId: async (dcMa, data, client = db) => {
        const result = await client.query(
            'INSERT INTO DIA_CHI (DC_Ma, DC_MoTa, DC_GPS, XA_Ma) VALUES ($1, $2, $3, $4) RETURNING dc_ma, dc_mota, dc_gps, xa_ma',
            [dcMa, data.DC_MoTa ?? null, data.DC_GPS ?? null, data.XA_Ma]
        );
        return result.rows[0];
    },
    update: async (id, data) => {
        const query = 'UPDATE DIA_CHI SET DC_MoTa = $1, DC_GPS = $2, XA_Ma = $3 WHERE DC_Ma = $4 RETURNING *';
        const values = [data.DC_MoTa, data.DC_GPS, data.XA_Ma, id];
        const result = await db.query(query, values);
        return result.rows[0];
    }
};

module.exports = DiaChiModel;