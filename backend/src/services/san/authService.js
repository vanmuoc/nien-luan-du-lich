// backend/src/services/authService.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const SanThuongMaiModel = require('../../models/san/sanThuongMaiModel');
require('dotenv').config();

const AuthService = {
    loginSan: async (email, password) => {
        console.log("--- BẮT ĐẦU ĐĂNG NHẬP ---");
        console.log("1. Email nhận được từ Frontend:", email);

        // 1. Tìm user trong Database bằng email
        const san = await SanThuongMaiModel.findByEmail(email);
        if (!san) {
            console.log("=> LỖI: Không tìm thấy email này trong Database!");
            throw new Error('Email hoặc mật khẩu không đúng!');
        }
        
        // SỬ DỤNG CHỮ THƯỜNG VÌ POSTGRESQL TRẢ VỀ KEY CHỮ THƯỜNG
        console.log("2. Đã tìm thấy user trong DB với Mã:", san.stmdtl_ma);

        // 2. So sánh mật khẩu (password người dùng nhập với hash trong DB)
        const isMatch = await bcrypt.compare(password, san.stmdtl_hashpass);
        console.log("3. Kết quả so sánh mật khẩu (bcrypt):", isMatch);
        
        if (!isMatch) {
            console.log("=> LỖI: Mật khẩu không khớp!");
            console.log("- Mật khẩu bạn vừa nhập:", password);
            console.log("- Mật khẩu Hash trong DB:", san.stmdtl_hashpass);
            throw new Error('Email hoặc mật khẩu không đúng!');
        }

        // 3. Tạo JWT Token
        console.log("4. Đăng nhập thành công, đang tạo Token...");
        const payload = { 
            id: san.stmdtl_ma, 
            role: 'admin' 
        };
        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });

        // 4. Trả về cho Frontend
        // Lưu ý: Ở đây mình map lại thành chữ HOA (STMDTL_Ma, STMDTL_Ten) 
        // để khớp với những gì Frontend (AuthContext) đang mong đợi.
        return {
            token: token,
            user: { 
                STMDTL_Ma: san.stmdtl_ma, 
                STMDTL_Ten: san.stmdtl_ten, 
                STMDTL_Email: san.stmdtl_email,
                role: 'admin' 
            }
        };
    },
    registerSan: async (data) => {
        // 1. Kiểm tra xem email đã tồn tại chưa
        const existingSan = await SanThuongMaiModel.findByEmail(data.STMDTL_Email);
        if (existingSan) {
            throw new Error('Email này đã được đăng ký!');
        }

        // 2. Mã hóa mật khẩu
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(data.password, salt);

        // 3. Tự động sinh mã (Vì CSDL chưa có tính năng tự tăng)
        let newMa = 'ST00000001'; 
        const latestMa = await SanThuongMaiModel.getLatestMa();
        if (latestMa) {
            const currentNumber = parseInt(latestMa.substring(2), 10);
            const nextNumber = currentNumber + 1;
            newMa = 'ST' + nextNumber.toString().padStart(8, '0');
        }

        // 4. Chuẩn bị dữ liệu lưu
        const newSanData = {
            STMDTL_Ma: newMa,
            STMDTL_Ten: data.STMDTL_Ten,
            STMDTL_Email: data.STMDTL_Email,
            STMDTL_SDT: data.STMDTL_SDT,
            STMDTL_HashPass: hashedPassword
        };

        // 5. Lưu vào Database
        return await SanThuongMaiModel.createSan(newSanData);
    },
};

module.exports = AuthService;