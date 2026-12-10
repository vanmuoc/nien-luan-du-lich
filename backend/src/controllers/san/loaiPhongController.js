// backend/src/controllers/san/tienNghiController.js
const LoaiPhongModel = require('../../models/san/loaiPhongModel');

const Controller = {
  getAllLoaiPhong: async (req, res) => {
    try { 
      res.json(await LoaiPhongModel.getAll()); 
    } catch (error) { 
      res.status(500).json({ message: error.message }); 
    }
  },
  
  createLoaiPhong: async (req, res) => {
    try { 
      const newId = "LP_" + Math.floor(Math.random() * 10000);
      const data = { ...req.body, LP_Ma: newId };
      res.status(201).json(await LoaiPhongModel.create(data)); 
    } catch (error) { 
      res.status(500).json({ message: error.message }); 
    }
  },
  
  updateLoaiPhong: async (req, res) => {
    try { 
      res.json(await LoaiPhongModel.update(req.params.id, req.body)); 
    } catch (error) { 
      res.status(500).json({ message: error.message }); 
    }
  },
  
  deleteLoaiPhong: async (req, res) => {
    try { 
      await LoaiPhongModel.delete(req.params.id); 
      res.json({ message: "Đã xóa" }); 
    } catch (error) { 
      res.status(500).json({ message: error.message }); 
    }
  }
};

module.exports = Controller;