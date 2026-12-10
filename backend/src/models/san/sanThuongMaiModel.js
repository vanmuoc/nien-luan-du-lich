// backend/src/models/sanThuongMaiModel.js
const db = require('../../config/db');

const SanThuongMaiModel = {
    // 1. Tìm sàn bằng Email
    findByEmail: async (email) => {
        const query = 'SELECT * FROM SanThuongMaiDienTuDuLich WHERE STMDTL_Email = $1';
        const result = await db.query(query, [email]);
        return result.rows[0];
    },

    /** Tìm sàn theo khóa chính (dùng cho token/ownership). */
    findById: async (id) => {
        const result = await db.query(
            'SELECT stmdtl_ma, stmdtl_ten, stmdtl_email, stmdtl_sdt FROM santhuongmaidientudulich WHERE stmdtl_ma = $1',
            [id]
        );
        return result.rows[0] || null;
    },

    // 2. Lấy mã sàn lớn nhất hiện tại trong Database
    getLatestMa: async () => {
        // Dùng CAST(SUBSTRING(...) AS INTEGER) để sắp xếp theo số (1, 2, 10, 11...)
        // thay vì sắp xếp theo chuỗi chữ cái.
        const query = `
            SELECT STMDTL_Ma FROM SanThuongMaiDienTuDuLich 
            ORDER BY CAST(SUBSTRING(STMDTL_Ma FROM 3) AS INTEGER) DESC 
            LIMIT 1
        `;
        const result = await db.query(query);
        
        // BẮT BUỘC: Phải dùng chữ thường 'stmdtl_ma' vì Postgres trả về chữ thường
        return result.rows[0] ? result.rows[0].stmdtl_ma : null; 
    },

    // 3. Tạo sàn mới
    createSan: async (data) => {
        const query = `
            INSERT INTO SanThuongMaiDienTuDuLich 
            (STMDTL_Ma, STMDTL_Ten, STMDTL_Email, STMDTL_SDT, STMDTL_HashPass) 
            VALUES ($1, $2, $3, $4, $5) 
            RETURNING STMDTL_Ma, STMDTL_Ten, STMDTL_Email, STMDTL_SDT
        `;
        const values = [
            data.STMDTL_Ma,
            data.STMDTL_Ten,
            data.STMDTL_Email,
            data.STMDTL_SDT,
            data.STMDTL_HashPass
        ];
        
        const result = await db.query(query, values);
        return result.rows[0];
    }
};

module.exports = SanThuongMaiModel;