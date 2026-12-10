// backend/src/services/khachsan/maGiamGiaKhachSanService.js
const MaGiamGiaKhachSanModel = require('../../models/khachsan/maGiamGiaKhachSanModel');
const fs = require('fs');
const path = require('path');

const MaGiamGiaKhachSanService = {
  getAllByKs: async (ksMa) => {
    if (!ksMa) throw new Error("Thiếu mã khách sạn!");
    return await MaGiamGiaKhachSanModel.getAllByKs(ksMa);
  },

  create: async (data) => {
    return await MaGiamGiaKhachSanModel.create(data);
  },

  update: async (id, data) => {
    const existing = await MaGiamGiaKhachSanModel.getById(id);
    if (!existing) throw new Error("Không tìm thấy mã giảm giá!");

    // Xử lý xóa ảnh cũ nếu có ảnh mới
    if (data.MGG_KS_HinhAnh && existing.MGG_KS_HinhAnh && data.MGG_KS_HinhAnh !== existing.MGG_KS_HinhAnh) {
      try {
        const fileName = path.basename(existing.MGG_KS_HinhAnh);
        const filePath = path.join(__dirname, '../../public/uploads/vouchers', fileName);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch (error) {
        console.error("Lỗi khi xóa ảnh cũ:", error);
      }
    }

    const updateData = {
      ...data,
      MGG_KS_HinhAnh: data.MGG_KS_HinhAnh || existing.MGG_KS_HinhAnh || null
    };
    return await MaGiamGiaKhachSanModel.update(id, updateData);
  },

  delete: async (id) => {
    const existing = await MaGiamGiaKhachSanModel.getById(id);
    if (!existing) throw new Error("Không tìm thấy mã giảm giá!");

    const deleted = await MaGiamGiaKhachSanModel.delete(id);

    // Xóa file ảnh vật lý
    if (existing.MGG_KS_HinhAnh) {
      try {
        const fileName = path.basename(existing.MGG_KS_HinhAnh);
        const filePath = path.join(__dirname, '../../public/uploads/vouchers', fileName);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch (error) {
        console.error("Lỗi khi xóa file ảnh:", error);
      }
    }
    return deleted;
  }
};

module.exports = MaGiamGiaKhachSanService;