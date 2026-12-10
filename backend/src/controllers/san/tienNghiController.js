const TienNghiModel = require('../../models/san/tienNghiModel');

const Controller = {
  getAllTienNghi: async (req, res) => {
    try {
      res.json(await TienNghiModel.getAll());
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  },

  // ✅ FIX #7: Dùng sequence TN0000001 (không còn Math.random collide)
  createTienNghi: async (req, res) => {
    try {
      const latest = await TienNghiModel.getLatestMa();
      let nextNum = 1;
      if (latest) {
        const numPart = latest.replace(/\D/g, '');
        nextNum = (parseInt(numPart, 10) || 0) + 1;
      }
      const newId = 'TN' + nextNum.toString().padStart(7, '0');

      const data = { ...req.body, TN_MA: newId };
      res.status(201).json(await TienNghiModel.create(data));
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  },

  updateTienNghi: async (req, res) => {
    try {
      res.json(await TienNghiModel.update(req.params.id, req.body));
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  },

  deleteTienNghi: async (req, res) => {
    try {
      await TienNghiModel.delete(req.params.id);
      res.json({ message: 'Đã xóa' });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  },
};

module.exports = Controller;