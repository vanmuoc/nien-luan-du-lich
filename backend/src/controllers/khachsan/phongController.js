const PhongService = require('../../services/khachsan/phongService');

const PhongController = {
  getAll: async (req, res) => {
    try {
      const data = await PhongService.getAll(req.query.tangStt);
      res.json(data);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  },

  getAllRooms: async (req, res) => {
    try {
      const data = await PhongService.getAllRooms();
      res.json(data);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  },

  create: async (req, res) => {
    try {
      console.log("Dữ liệu nhận được từ Frontend:", JSON.stringify(req.body, null, 2)); 

      // Gọi thẳng hàm create tổng hợp ở Service
      const result = await PhongService.create(req.body);
      
      const message = req.body.mode === 'bulk' 
        ? `Đã thêm ${result.length} phòng thành công!` 
        : 'Thêm phòng thành công!';
        
      res.status(201).json({ message, data: result });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },

  update: async (req, res) => {
    try {
      const result = await PhongService.update(req.params.id, req.body);
      res.json({ message: 'Cập nhật thành công', data: result });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },

  delete: async (req, res) => {
    try {
      await PhongService.delete(req.params.id);
      res.json({ message: 'Đã xóa phòng.' });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },

  submitForApproval: async (req, res) => {
    try {
      const result = await PhongService.submitForApproval(req.params.id, req.body.yeu_cau_ks);
      res.json(result);
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
  bulkUpdateGia: async (req, res) => {
    try {
      const { phongMas, dataArray, ngayApDung } = req.body;
      if (!phongMas || !phongMas.length) throw new Error('Chưa chọn phòng.');
      
      const count = await PhongService.bulkUpdateGia(phongMas, dataArray, ngayApDung);
      res.json({ message: `Đã cập nhật bảng giá cho ${count} phòng.` });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },

  bulkUpdateTienNghi: async (req, res) => {
    try {
      const { phongMas, tn_ma, mota, anhchinh } = req.body;
      const parsedPhongMas = JSON.parse(phongMas); // Gửi qua FormData nên phải parse
      
      if (!parsedPhongMas || !parsedPhongMas.length) throw new Error('Chưa chọn phòng.');
      
      const count = await PhongService.bulkUpdateTienNghi(
        parsedPhongMas, 
        tn_ma, 
        mota, 
        anhchinh === 'true', 
        req.file
      );
      res.json({ message: `Đã thêm tiện nghi cho ${count} phòng.` });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
  getByKhachSan: async (req, res) => {
    try {
      const data = await PhongService.getByKhachSan(req.params.ksMa);
      res.json(data);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  },
};

module.exports = PhongController;