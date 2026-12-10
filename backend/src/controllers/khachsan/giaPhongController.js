const GiaPhongService = require('../../services/khachsan/giaPhongService');

const GiaPhongController = {
  getCauHinhGia: async (req, res) => {
    try {
      const data = await GiaPhongService.getCauHinhGia(req.query.phongMa);
      res.json(data);
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },

  // ✅ FIX #1: Nhận phongMa từ body (giống pattern saveDotGia)
  saveGiaMacDinh: async (req, res) => {
    try {
      const { phongMa, dataArray, ngayBatDau } = req.body;
      await GiaPhongService.saveGiaMacDinh(phongMa, dataArray, ngayBatDau);
      res.json({ message: 'Lưu giá mặc định thành công' });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },

  saveDotGia: async (req, res) => {
    try {
      await GiaPhongService.saveDotGia(req.body.phongMa, req.body.data);
      res.json({ message: 'Lưu đợt giá thành công!' });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },

  deleteDotGia: async (req, res) => {
    try {
      await GiaPhongService.deleteDotGia(req.query.phongMa, req.query.tenDot);
      res.json({ message: 'Đã xóa đợt giá.' });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
};

module.exports = GiaPhongController;