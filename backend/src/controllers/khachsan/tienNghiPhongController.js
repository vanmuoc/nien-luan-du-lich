const TienNghiPhongService = require('../../services/khachsan/tienNghiPhongService');

const TienNghiPhongController = {
  getByPhong: async (req, res) => {
    try {
      const data = await TienNghiPhongService.getAllByPhong(req.query.phongMa);
      res.json(data);
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },

  addImages: async (req, res) => {
    try {
      const { tn_ma, phong_ma, pha_mota, pha_anhchinh, metadata } = req.body;
      
      if (!tn_ma || !phong_ma) {
        throw new Error('Thiếu thông tin bắt buộc (mã tiện nghi, mã phòng).');
      }

      const files = req.files || [];
      let parsedMetadata = [];
      
      // Parse metadata JSON từ Frontend gửi lên (chứa mô tả và ảnh chính cho từng file)
      if (metadata) {
        try {
           parsedMetadata = JSON.parse(metadata);
        } catch(e) { 
           console.error("Lỗi parse metadata:", e); 
        }
      }

      const results = [];

      // Trường hợp không có ảnh nào được chọn (chỉ lưu mô tả text)
      if (files.length === 0) {
         const data = { 
           tn_ma, phong_ma, 
           pha_mota: pha_mota || "", 
           pha_anhchinh: pha_anhchinh === 'true' || pha_anhchinh === true 
         };
         const result = await TienNghiPhongService.addImage(data);
         results.push(result);
      } else {
         // Trường hợp có ảnh: Lặp qua từng file và lưu với mô tả/ảnh chính tương ứng
         for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const meta = parsedMetadata[i] || {};
            const data = {
               tn_ma,
               phong_ma,
               pha_mota: meta.mota || "",
               pha_anhchinh: meta.anhchinh === true || meta.anhchinh === 'true',
               pha_link: `/uploads/tiennghi_phong/${file.filename}`
            };
            const result = await TienNghiPhongService.addImage(data);
            results.push(result);
         }
      }
      
      res.status(201).json({ message: 'Lưu tiện nghi thành công!', data: results });
    } catch (error) {
      console.error("Lỗi thêm ảnh tiện nghi:", error);
      res.status(400).json({ message: error.message });
    }
  },

  removeTienNghi: async (req, res) => {
    try {
      await TienNghiPhongService.removeTienNghi(req.query.phongMa, req.query.tnMa);
      res.json({ message: 'Đã gỡ tiện nghi khỏi phòng.' });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
  updateAmenityOrder: async (req, res) => {
    try {
      const { phongMa, items } = req.body;
      await TienNghiPhongService.updateAmenityOrder(phongMa, items);
      res.json({ message: 'Cập nhật thứ tự tiện nghi thành công!' });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },

  updateImageOrder: async (req, res) => {
    try {
      const { phongMa, tnMa, items } = req.body;
      await TienNghiPhongService.updateImageOrder(phongMa, tnMa, items);
      res.json({ message: 'Cập nhật thứ tự ảnh thành công!' });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }
};

module.exports = TienNghiPhongController;