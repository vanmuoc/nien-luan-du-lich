const KhachSanService = require('../../services/khachsan/khachSanService');

const KhachSanController = {
  getAllForAdmin: async (req, res) => {
    try {
      const data = await KhachSanService.getAllForAdmin();
      res.json(data);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
};

module.exports = KhachSanController;