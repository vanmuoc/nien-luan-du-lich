const TangService = require('../../services/khachsan/tangService');

const TangController = {
  getAll: async (req, res) => {
    try {
      const data = await TangService.getAll(req.query.khuMa);
      res.json(data);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  },
  create: async (req, res) => {
    try {
      res.status(201).json(await TangService.create(req.body));
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
  // THÊM MỚI: Controller cho Bulk Insert
  createBulk: async (req, res) => {
    try {
      const data = await TangService.createBulk(req.body);
      res.status(201).json({ message: `Đã thêm ${data.length} tầng thành công!`, data });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
  update: async (req, res) => {
    try {
      res.json(await TangService.update(req.params.id, req.body));
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
  delete: async (req, res) => {
    try {
      await TangService.delete(req.params.id);
      res.json({ message: 'Đã xóa Tầng.' });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
  updateOrder: async (req, res) => {
    try {
      const { thu_tu } = req.body;
      const data = await TangService.updateOrder(req.params.id, thu_tu);
      res.json({ message: 'Cập nhật thứ tự thành công', data });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
};

module.exports = TangController;