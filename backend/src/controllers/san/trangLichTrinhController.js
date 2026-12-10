const TrangThaiLichTrinhService = require('../../services/san/trangThaiLichTrinhService');

const TrangThaiLichTrinhController = {
    getAll: async (req, res) => {
        try {
            const data = await TrangThaiLichTrinhService.getAll();
            res.status(200).json(data);
        } catch (error) {
            res.status(500).json({ message: error.message });
        }
    },

    create: async (req, res) => {
        try {
            // 1. Copy dữ liệu text
            const data = { ...req.body };

            // 2. Lấy file ảnh nếu có (ĐÂY LÀ ĐOẠN BẠN ĐANG THIẾU)
            if (req.file) {
                data.TTLT_Icon = `/uploads/icons/${req.file.filename}`;
            }

            const result = await TrangThaiLichTrinhService.create(data);
            res.status(201).json({ message: 'Thêm thành công!', data: result });
        } catch (error) {
            res.status(400).json({ message: error.message });
        }
    },

    update: async (req, res) => {
        try {
            const data = { ...req.body };

            // Tương tự, nếu có chọn ảnh mới thì gán đường dẫn mới
            if (req.file) {
                data.TTLT_Icon = `/uploads/icons/${req.file.filename}`;
            }

            const result = await TrangThaiLichTrinhService.update(req.params.id, data);
            res.status(200).json({ message: 'Cập nhật thành công!', data: result });
        } catch (error) {
            res.status(400).json({ message: error.message });
        }
    },

    delete: async (req, res) => {
        try {
            await TrangThaiLichTrinhService.delete(req.params.id);
            res.status(200).json({ message: 'Xóa thành công!' });
        } catch (error) {
            res.status(400).json({ message: error.message });
        }
    }
};

module.exports = TrangThaiLichTrinhController;