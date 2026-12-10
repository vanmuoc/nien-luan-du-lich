const db = require('../../config/db');

const TrangThaiLichTrinhModel = {
    // 1. Lấy tất cả
    getAll: async () => {
        const result = await db.query('SELECT * FROM trangthailichtrinh ORDER BY TTLT_Ma ASC');
        return result.rows;
    },

    // 2. Lấy 1 theo mã
    getById: async (id) => {
        const result = await db.query('SELECT * FROM trangthailichtrinh WHERE TTLT_Ma = $1', [id]);
        return result.rows[0];
    },

    // 3. Thêm mới
    create: async (data) => {
        const query = `
            INSERT INTO trangthailichtrinh (TTLT_Ma, TTLT_Ten, TTLT_MoTa, TTLT_Icon) 
            VALUES ($1, $2, $3, $4) 
            RETURNING *
        `;
        // Dùng || null để nếu không có ảnh, nó sẽ lưu là null thay vì undefined
        const values = [
            data.TTLT_Ma, 
            data.TTLT_Ten, 
            data.TTLT_MoTa || null, 
            data.TTLT_Icon || null 
        ];
        const result = await db.query(query, values);
        return result.rows[0];
    },

    // 4. Cập nhật (Không sửa mã)
    update: async (id, data) => {
        const query = `
            UPDATE trangthailichtrinh 
            SET TTLT_Ten = $1, TTLT_MoTa = $2, TTLT_Icon = $3 
            WHERE TTLT_Ma = $4 
            RETURNING *
        `;
        const values = [
            data.TTLT_Ten, 
            data.TTLT_MoTa || null, 
            data.TTLT_Icon || null, 
            id
        ];
        const result = await db.query(query, values);
        return result.rows[0];
    },

    // 5. Xóa
    delete: async (id) => {
        const query = 'DELETE FROM trangthailichtrinh WHERE TTLT_Ma = $1 RETURNING *';
        const result = await db.query(query, [id]);
        return result.rows[0];
    }
};

module.exports = TrangThaiLichTrinhModel;