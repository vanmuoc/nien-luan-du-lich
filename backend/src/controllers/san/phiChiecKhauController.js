const NganhDichVuModel = require('../../models/san/nganhDichVuModel');
const PhiChiecKhauModel = require('../../models/san/phiChiecKhauModel');

const PhiChiecKhauController = {
  getTableData: async (req, res) => {
    try {
      const data = await PhiChiecKhauModel.getTreeWithLatestFee(req.query.stmdtl_ma);
      res.status(200).json(data);
    } catch (error) { 
      res.status(500).json({ message: error.message }); 
    }
  },
  createCategory: async (req, res) => {
    try { res.status(201).json(await NganhDichVuModel.create(req.body)); } 
    catch (error) { res.status(500).json({ message: error.message }); }
  },
  updateCategory: async (req, res) => {
    try { res.status(200).json(await NganhDichVuModel.update(req.params.id, req.body)); } 
    catch (error) { res.status(500).json({ message: error.message }); }
  },
  deleteCategory: async (req, res) => {
    try { await NganhDichVuModel.delete(req.params.id); res.status(200).json({ message: "Đã xóa" }); } 
    catch (error) { res.status(500).json({ message: error.message }); }
  },
  updateFee: async (req, res) => {
    try { res.status(200).json(await PhiChiecKhauModel.updateFee(req.body)); } 
    catch (error) { res.status(500).json({ message: error.message }); }
  }
};

module.exports = PhiChiecKhauController;