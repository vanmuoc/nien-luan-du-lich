// backend/src/controllers/maGiamGiaSanController.js
const MaGiamGiaSanService = require('../../services/san/maGiamGiaSanService');

const MaGiamGiaSanController = {
  getAll: async (req, res) => {
    try {
      const data = await MaGiamGiaSanService.getAll();
      res.status(200).json(data);
    } catch (error) {
      // IN LỖI RA TERMINAL ĐỂ DEBUG
      console.error("LỖI GET ALL MÃ GIẢM GIÁ:", error);
      // TRẢ VỀ CHI TIẾT LỖI CHO FRONTEND
      res.status(500).json({ 
        message: "Lỗi server khi lấy danh sách", 
        chi_tiet_loi: error.message 
      });
    }
  },

  getById: async (req, res) => {
    try {
      const data = await MaGiamGiaSanService.getById(req.params.id);
      if (!data) return res.status(404).json({ message: "Không tìm thấy" });
      res.status(200).json(data);
    } catch (error) {
      console.error("LỖI GET BY ID:", error);
      res.status(500).json({ message: "Lỗi server", chi_tiet_loi: error.message });
    }
  },

  create: async (req, res) => {
    try {
      const data = { ...req.body };

      // NẾU CÓ FILE ĐƯỢC UPLOAD LÊN
      if (req.file) {
        data.MGG_San_HinhAnh = `/uploads/vouchers/${req.file.filename}`;
      }

      const newData = await MaGiamGiaSanService.create(data);
      res.status(201).json(newData);
    } catch (error) {
      console.error("LỖI CREATE MÃ GIẢM GIÁ:", error);
      res.status(400).json({ message: error.message });
    }
  },

  update: async (req, res) => {
    try {
      const data = { ...req.body };

      // NẾU CÓ FILE MỚI UPLOAD LÊN
      if (req.file) {
        data.MGG_San_HinhAnh = `/uploads/vouchers/${req.file.filename}`;
      }

      const updatedData = await MaGiamGiaSanService.update(req.params.id, data);
      res.status(200).json(updatedData);
    } catch (error) {
      console.error("LỖI UPDATE MÃ GIẢM GIÁ:", error);
      res.status(400).json({ message: error.message });
    }
  },

  delete: async (req, res) => {
    try {
      await MaGiamGiaSanService.delete(req.params.id);
      res.status(200).json({ message: "Xóa thành công" });
    } catch (error) {
      console.error("LỖI DELETE MÃ GIẢM GIÁ:", error);
      res.status(400).json({ message: error.message });
    }
  }
};

module.exports = MaGiamGiaSanController;