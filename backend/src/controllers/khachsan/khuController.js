const KhuService = require('../../services/khachsan/khuService');
const { getHotelId } = require('../../middlewares/auth');

const KhuController = {
  getAll: async (req, res, next) => {
    try {
      // ks_ma lấy từ token, không tin query (BE-AUTH-10, SEC-10)
      const data = await KhuService.getAll(getHotelId(req));
      res.json(data);
    } catch (error) {
      next(error);
    }
  },
  create: async (req, res) => {
    try {
      res.status(201).json(await KhuService.create(req.body));
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
  update: async (req, res) => {
    try {
      res.json(await KhuService.update(req.params.id, req.body));
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
  delete: async (req, res) => {
    try {
      await KhuService.delete(req.params.id);
      res.json({ message: 'Đã xóa Khu và toàn bộ Tầng trực thuộc.' });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
};

module.exports = KhuController;