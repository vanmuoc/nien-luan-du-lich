const KhungGioService = require('../../services/san/khungGioService');
const { getHotelId } = require('../../middlewares/auth');

const KhungGioController = {
  getAll: async (req, res, next) => {
    try {
      // ks_ma lấy từ token, không tin query (BE-AUTH-10, SEC-10)
      const data = await KhungGioService.getAll(getHotelId(req));
      res.json(data);
    } catch (error) {
      next(error);
    }
  },
  create: async (req, res) => {
    try {
      res.status(201).json(await KhungGioService.create(req.body));
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
  update: async (req, res) => {
    try {
      res.json(await KhungGioService.update(req.params.id, req.body));
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
  delete: async (req, res) => {
    try {
      await KhungGioService.delete(req.params.id);
      res.json({ message: 'Đã xóa khung giờ.' });
    } catch (error) {
      // Bắt lỗi FK nếu khung giờ đã được dùng trong bảng giá
      if (error.code === '23503') {
         return res.status(400).json({ message: 'Không thể xóa: Khung giờ đang được sử dụng trong bảng giá.' });
      }
      res.status(400).json({ message: error.message });
    }
  }
};

module.exports = KhungGioController;