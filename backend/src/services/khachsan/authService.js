// backend/src/services/authService.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const KhachSanModel = require('../../models/khachsan/khachSanModel');
require('dotenv').config();

const AuthService = {
    // ĐÃ ĐỔI TÊN TỪ loginSan -> loginKhachSan
    loginKhachSan: async (email, password) => {
        console.log("--- BẮT ĐẦU ĐĂNG NHẬP KHÁCH SẠN ---");
        console.log("1. Email nhận được từ Frontend:", email);

        // 1. Tìm user trong Database bằng email
        const khachsan = await KhachSanModel.findByEmail(email);
        if (!khachsan) {
            console.log("=> LỖI: Không tìm thấy email này trong Database!");
            throw new Error('Email hoặc mật khẩu không đúng!');
        }
        
        // SỬ DỤNG CHỮ THƯỜNG VÌ POSTGRESQL TRẢ VỀ KEY CHỮ THƯỜNG
        console.log("2. Đã tìm thấy user trong DB với Mã:", khachsan.ks_ma || khachsan.KS_ma);

        // 2. So sánh mật khẩu (password người dùng nhập với hash trong DB)
        const isMatch = await bcrypt.compare(password, khachsan.ks_hashpass || khachsan.KS_hashpass);
        console.log("3. Kết quả so sánh mật khẩu (bcrypt):", isMatch);
        
        if (!isMatch) {
            console.log("=> LỖI: Mật khẩu không khớp!");
            throw new Error('Email hoặc mật khẩu không đúng!');
        }

        // 3. Tạo JWT Token
        console.log("4. Đăng nhập thành công, đang tạo Token...");
        const payload = { 
            id: khachsan.ks_ma || khachsan.KS_ma, 
            role: 'hotel' // SỬA Ở ĐÂY: Đổi ADMIN thành HOTEL
        };
        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });

        // 4. Trả về cho Frontend
        return {
            token: token,
            user: { 
                KS_Ma: khachsan.ks_ma || khachsan.KS_ma, 
                KS_Ten: khachsan.ks_ten || khachsan.KS_ten, 
                KS_Email: khachsan.ks_email || khachsan.KS_email,
                role: 'hotel' // SỬA Ở ĐÂY: Đổi ADMIN thành HOTEL
            }
        };
    },

    // ĐÃ ĐỔI TÊN TỪ registerSan -> registerKhachSan
    registerKhachSan: async (data) => {
        // 1. Kiểm tra xem email đã tồn tại chưa
        const existing = await KhachSanModel.findByEmail(data.KS_Email);
        if (existing) {
            throw new Error('Email này đã được đăng ký!');
        }

        // 2. Mã hóa mật khẩu
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(data.password, salt);

        // 3. Tự động sinh mã
        let newMa = 'KS000001'; 
        const latestMa = await KhachSanModel.getLatestMa();
        if (latestMa) {
            const currentNumber = parseInt(latestMa.substring(2), 10);
            const nextNumber = currentNumber + 1;
            newMa = 'KS' + nextNumber.toString().padStart(8, '0');
        }

        // 4. Chuẩn bị dữ liệu lưu
        const newKhachSanData = {
            KS_Ma: newMa,
            KS_Ten: data.KS_Ten,
            KS_Email: data.KS_Email,
            KS_SDT: data.KS_SDT,
            KS_HashPass: hashedPassword
        };

        // 5. Lưu vào Database
        return await KhachSanModel.createKhachSan(newKhachSanData);
    },
    updateProfile: async (id, data) => {
        // Nếu người dùng nhập mật khẩu mới, tiến hành hash
        if (data.password) {
            const salt = await bcrypt.genSalt(10);
            data.KS_HashPass = await bcrypt.hash(data.password, salt);
        }
        
        // Gọi Model để lưu
        return await KhachSanModel.updateProfile(id, data);
    }
};

module.exports = AuthService;