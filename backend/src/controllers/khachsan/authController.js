//Nhận Request, Trả Response
const AuthService = require('../../services/khachsan/authService');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
// THÊM DÒNG NÀY VÀO NẾU BỊ THIẾU:
const KhachSanModel = require('../../models/khachsan/khachSanModel'); 
const DiaChiModel = require('../../models/san/DiaChiModel');
const AuthController = {
    // Xử lý API Đăng ký
    register: async (req, res) => {
        try {
            const result = await AuthService.registerKhachSan(req.body);
            res.status(201).json({
                message: 'Đăng ký tài khoản khách sạn thành công!',
                data: result
            });
        } catch (error) {
            // Bắt lỗi constraint từ PostgreSQL (ví dụ: sai định dạng email regex, SĐT quá dài)
            if (error.code === '23514') { 
                return res.status(400).json({ message: 'Dữ liệu không hợp lệ (Sai định dạng email hoặc số điện thoại).' });
            }
            res.status(400).json({ message: error.message });
        }
    },

    // Xử lý API Đăng nhập
    login: async (req, res) => {
        try {
            const {KS_Email, password } = req.body;
            
            if (!KS_Email || !password) {
                return res.status(400).json({ message: 'Vui lòng nhập đầy đủ Email và Mật khẩu.' });
            }

            const result = await AuthService.loginKhachSan(KS_Email, password);
            res.status(200).json(result);
        } catch (error) {
            res.status(401).json({ message: error.message });
        }
    },
    getProfile: async (req, res) => {
        try {
            // Đổi KhachSanModel.getById thành KhachSanModel.getProfileWithAddress
            const data = await KhachSanModel.getProfileWithAddress(req.params.id);
            if (!data) return res.status(404).json({ message: "Không tìm thấy khách sạn" });
            
            // Loại bỏ mật khẩu hash trước khi trả về
            delete data.ks_hashpass;
            res.status(200).json(data);
        } catch (error) {
            res.status(500).json({ message: error.message });
        }
    },

    updateProfile: async (req, res) => {
        try {
            const result = await AuthService.updateProfile(req.params.id, req.body);
            res.status(200).json(result);
        } catch (error) {
            res.status(500).json({ message: error.message });
        }
        
    },
    getAddress: async (req, res) => {
        try {
            const khachsan = await KhachSanModel.getById(req.params.id);
            if (!khachsan) return res.status(404).json({ message: "Không tìm thấy khách sạn" });
            if (!khachsan.dc_ma) {
            return res.status(200).json(null);
        }

            const diaChi = await DiaChiModel.getById(khachsan.dc_ma);
            res.status(200).json(diaChi || null);
        } catch (error) {
            res.status(500).json({ message: error.message });
        }
    },
        updateAddress: async (req, res) => {
        try {
            const ks_id = req.params.id;
            const khachsan = await KhachSanModel.getById(ks_id);
            if (!khachsan) return res.status(404).json({ message: "Không tìm thấy khách sạn" });

            let updatedDiaChi;

            // NẾU KHÁCH SẠN ĐÃ CÓ ĐỊA CHỈ -> UPDATE
            if (khachsan.dc_ma) {
                updatedDiaChi = await DiaChiModel.update(khachsan.dc_ma, req.body);
            } 
            // NẾU CHƯA CÓ -> TẠO MỚI ĐỊA CHỈ VÀ GẮN VÀO KHÁCH SẠN
            else {
                updatedDiaChi = await DiaChiModel.create(req.body);
                await KhachSanModel.updateAddressId(ks_id, updatedDiaChi.dc_ma);
            }

            res.status(200).json(updatedDiaChi);
        } catch (error) {
            console.error("Lỗi cập nhật địa chỉ:", error);
            res.status(500).json({ message: error.message });
        }
    },
}
module.exports = AuthController;