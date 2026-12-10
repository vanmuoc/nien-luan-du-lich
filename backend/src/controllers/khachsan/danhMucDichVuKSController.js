// backend/src/controllers/khachsan/danhMucDichVuKSController.js
const DanhMucDichVuKSService = require('../../services/khachsan/danhMucDichVuKSService');
const { getHotelId } = require('../../middlewares/auth');

const DanhMucDichVuKSController = {
  getAllDanhMucDichVuKS: async (req, res, next) => {
    try {
      // ks_ma lấy từ token, không tin query (BE-AUTH-10, SEC-10)
      const data = await DanhMucDichVuKSService.getAll(getHotelId(req));
      res.json(data);
    } catch (error) {
      next(error);
    }
  },

  createDanhMucDichVuKS: async (req, res) => {
    try {
      // Multer đã đẩy text fields vào req.body, file vào req.file
      const iconUrl = req.file ? `/uploads/icons/${req.file.filename}` : null;

      const data = {
        dmdvks_ten: req.body.dmdvks_ten,
        dmdvks_mota: req.body.dmdvks_mota,
        dmdvks_icon: iconUrl,
        ks_ma: getHotelId(req),
      };

      const result = await DanhMucDichVuKSService.create(data);
      res.status(201).json(result);
    } catch (error) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'File ảnh vượt quá 2MB.' });
      }
      res.status(400).json({ message: error.message });
    }
  },

  updateDanhMucDichVuKS: async (req, res) => {
    try {
      let iconUrl = null;

      if (req.file) {
        iconUrl = `/uploads/icons/${req.file.filename}`;
      } else if (req.body.dmdvks_icon) {
        iconUrl = req.body.dmdvks_icon;
      }

      const data = {
        dmdvks_ten: req.body.dmdvks_ten,
        dmdvks_mota: req.body.dmdvks_mota,
        dmdvks_icon: iconUrl,
      };

      const result = await DanhMucDichVuKSService.update(req.params.id, data);
      res.json(result);
    } catch (error) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'File ảnh vượt quá 2MB.' });
      }
      res.status(400).json({ message: error.message });
    }
  },

  deleteDanhMucDichVuKS: async (req, res) => {
    try {
      await DanhMucDichVuKSService.delete(req.params.id);
      res.json({ message: 'Đã xóa danh mục dịch vụ.' });
    } catch (error) {
      if (error.code === '23503') {
        return res.status(400).json({
          message: 'Không thể xóa: đang có dữ liệu liên quan thuộc danh mục này.',
        });
      }
      res.status(400).json({ message: error.message });
    }
  },
};

module.exports = DanhMucDichVuKSController;