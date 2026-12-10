const PhongService = require('../../services/khachsan/phongService');
const { getHotelId } = require('../../middlewares/auth');

const PhongController = {
  getAll: async (req, res, next) => {
    try {
      const data = await PhongService.getAll(req.query.tangStt, getHotelId(req));
      res.json(data);
    } catch (error) {
      next(error);
    }
  },

  getAllRooms: async (req, res, next) => {
    try {
      const data = await PhongService.getAllRooms(getHotelId(req));
      res.json(data);
    } catch (error) {
      next(error);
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
  getByKhachSan: async (req, res, next) => {
    try {
      // Admin xem phòng của khách sạn bất kỳ; khách sạn chỉ xem của mình (BE-AUTH-10)
      const ksMa = req.auth?.role === 'admin' ? req.params.ksMa : getHotelId(req);
      const data = await PhongService.getByKhachSan(ksMa);
      res.json(data);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = PhongController;