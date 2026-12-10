const KhuService = require('../../services/khachsan/khuService');

const KhuController = {
  getAll: async (req, res) => {
    try {
      const data = await KhuService.getAll(req.query.ksMa);
      res.json(data);
    } catch (error) {
      res.status(500).json({ message: error.message });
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