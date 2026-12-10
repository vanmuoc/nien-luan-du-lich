// backend/src/controllers/khachsan/danhMucPhongController.js
const DanhMucPhongService = require('../../services/khachsan/danhMucPhongService');
const { getHotelId } = require('../../middlewares/auth');

const DanhMucPhongController = {
  getAllDanhMucPhong: async (req, res, next) => {
    try {
      // ks_ma lấy từ token, không tin query (BE-AUTH-10, SEC-10)
      const data = await DanhMucPhongService.getAll(getHotelId(req));
      res.json(data);
    } catch (error) {
      next(error);
    }
  },

  createDanhMucPhong: async (req, res) => {
    try {
      // Multer đã đẩy text fields vào req.body, file vào req.file
      const iconUrl = req.file ? `/uploads/icons/${req.file.filename}` : null;

      const data = {
        dmp_ten: req.body.dmp_ten,
        dmp_mota: req.body.dmp_mota,
        dmp_icon: iconUrl,   // null nếu user không upload
        ks_ma: getHotelId(req),
      };

      const result = await DanhMucPhongService.create(data);
      res.status(201).json(result);
    } catch (error) {
      // Multer errors (file quá lớn, sai định dạng) có code riêng
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'File ảnh vượt quá 2MB.' });
      }
      res.status(400).json({ message: error.message });
    }
  },

  updateDanhMucPhong: async (req, res) => {
    try {
      let iconUrl = null;

      if (req.file) {
        // User chọn ảnh mới → dùng URL file mới
        iconUrl = `/uploads/icons/${req.file.filename}`;
      } else if (req.body.dmp_icon) {
        // User không đổi ảnh → giữ URL cũ (FE gửi kèm)
        iconUrl = req.body.dmp_icon;
      }
      // Nếu cả 2 đều không có → iconUrl = null (xóa icon)

      const data = {
        dmp_ten: req.body.dmp_ten,
        dmp_mota: req.body.dmp_mota,
        dmp_icon: iconUrl,
      };

      const result = await DanhMucPhongService.update(req.params.id, data);
      res.json(result);
    } catch (error) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'File ảnh vượt quá 2MB.' });
      }
      res.status(400).json({ message: error.message });
    }
  },

  deleteDanhMucPhong: async (req, res) => {
    try {
      await DanhMucPhongService.delete(req.params.id);
      res.json({ message: 'Đã xóa danh mục phòng.' });
    } catch (error) {
      // Mã 23503 = FK violation (đang có phòng/dữ liệu liên quan)
      if (error.code === '23503') {
        return res.status(400).json({
          message: 'Không thể xóa: đang có dữ liệu liên quan (phòng, lịch trình...) thuộc danh mục này.',
        });
      }
      res.status(400).json({ message: error.message });
    }
  },
};

module.exports = DanhMucPhongController;