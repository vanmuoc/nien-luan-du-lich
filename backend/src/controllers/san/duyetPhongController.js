const DuyetPhongService = require('../../services/san/duyetPhongService');

const DuyetPhongController = {
  getAll: async (req, res) => {
    try {
      res.json(await DuyetPhongService.getAll());
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  },
  updateStatus: async (req, res) => {
    try {
      const result = await DuyetPhongService.updateStatus(req.params.id, req.body);
      res.json(result);
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }
};

module.exports = DuyetPhongController;