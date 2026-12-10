const NganhDichVuModel = require('../../models/san/nganhDichVuModel');

const NganhDichVuController = {
  getLeafNodes: async (req, res) => {
    try {
      const data = await NganhDichVuModel.getLeafNodes();
      res.status(200).json(data);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
};

module.exports = NganhDichVuController;