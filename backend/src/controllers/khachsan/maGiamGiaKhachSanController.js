// backend/src/controllers/khachsan/maGiamGiaKhachSanController.js
const MaGiamGiaKhachSanService = require('../../services/khachsan/maGiamGiaKhachSanService');

const MaGiamGiaKhachSanController = {
  getAll: async (req, res) => {
    try {
      const { ksMa } = req.query;
      const data = await MaGiamGiaKhachSanService.getAllByKs(ksMa);
      res.status(200).json(data);
    } catch (error) {
      console.error("LỖI GET ALL MGG KHÁCH SẠN:", error);
      res.status(500).json({ message: error.message });
    }
  },

  create: async (req, res) => {
    try {
      const data = { ...req.body };
      if (req.file) {
        data.MGG_KS_HinhAnh = `/uploads/vouchers/${req.file.filename}`;
      }
      const newData = await MaGiamGiaKhachSanService.create(data);
      res.status(201).json(newData);
    } catch (error) {
      console.error("LỖI CREATE MGG KHÁCH SẠN:", error);
      res.status(400).json({ message: error.message });
    }
  },

  update: async (req, res) => {
    try {
      const data = { ...req.body };
      if (req.file) {
        data.MGG_KS_HinhAnh = `/uploads/vouchers/${req.file.filename}`;
      }
      const updatedData = await MaGiamGiaKhachSanService.update(req.params.id, data);
      res.status(200).json(updatedData);
    } catch (error) {
      console.error("LỖI UPDATE MGG KHÁCH SẠN:", error);
      res.status(400).json({ message: error.message });
    }
  },

  delete: async (req, res) => {
    try {
      await MaGiamGiaKhachSanService.delete(req.params.id);
      res.status(200).json({ message: "Xóa thành công" });
    } catch (error) {
      console.error("LỖI DELETE MGG KHÁCH SẠN:", error);
      res.status(400).json({ message: error.message });
    }
  }
};

module.exports = MaGiamGiaKhachSanController;