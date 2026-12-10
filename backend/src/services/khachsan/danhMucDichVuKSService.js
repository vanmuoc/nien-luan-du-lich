// backend/src/services/khachsan/danhMucDichVuKSService.js
const DanhMucDichVuKSModel = require('../../models/khachsan/danhMucDichVuKSModel');

const DanhMucDichVuKSService = {
  getAll: async (ksMa) => {
    if (!ksMa || !ksMa.trim()) {
      throw new Error('Thiếu mã khách sạn (ksMa).');
    }
    return await DanhMucDichVuKSModel.getByKsMa(ksMa.trim());
  },

  // Tạo mới — tự sinh dmdvks_ma dạng DVKS000001
  create: async (data) => {
    const { dmdvks_ten, dmdvks_mota, dmdvks_icon, ks_ma } = data;

    if (!ks_ma || !ks_ma.trim()) {
      throw new Error('Thiếu mã khách sạn (ks_ma).');
    }
    if (!dmdvks_ten || !dmdvks_ten.trim()) {
      throw new Error('Vui lòng nhập tên danh mục dịch vụ.');
    }
    if (dmdvks_ten.trim().length > 50) {
      throw new Error('Tên danh mục dịch vụ không được quá 50 ký tự.');
    }

    // Sinh mã tự động: DVKS + 6 số (4 + 6 = 10 ký tự)
    let newMa = 'DVKS000001';
    const latestMa = await DanhMucDichVuKSModel.getLatestMa();
    if (latestMa) {
      const currentNumber = parseInt(latestMa.substring(4), 10);
      const nextNumber = currentNumber + 1;
      newMa = 'DVKS' + nextNumber.toString().padStart(6, '0');
    }

    const newData = {
      dmdvks_ma: newMa,
      dmdvks_ten: dmdvks_ten.trim(),
      dmdvks_mota: dmdvks_mota?.trim() || null,
      dmdvks_icon: dmdvks_icon?.trim() || null,
      ks_ma: ks_ma.trim(),
    };

    return await DanhMucDichVuKSModel.create(newData);
  },

  update: async (id, data) => {
    if (!id) throw new Error('Thiếu mã danh mục dịch vụ.');
    if (!data.dmdvks_ten || !data.dmdvks_ten.trim()) {
      throw new Error('Vui lòng nhập tên danh mục dịch vụ.');
    }
    if (data.dmdvks_ten.trim().length > 50) {
      throw new Error('Tên danh mục dịch vụ không được quá 50 ký tự.');
    }

    const existing = await DanhMucDichVuKSModel.getById(id);
    if (!existing) {
      throw new Error('Không tìm thấy danh mục dịch vụ cần cập nhật.');
    }

    const updateData = {
      dmdvks_ten: data.dmdvks_ten.trim(),
      dmdvks_mota: data.dmdvks_mota?.trim() || null,
      dmdvks_icon: data.dmdvks_icon?.trim() || null,
    };

    return await DanhMucDichVuKSModel.update(id, updateData);
  },

  delete: async (id) => {
    if (!id) throw new Error('Thiếu mã danh mục dịch vụ.');
    const existing = await DanhMucDichVuKSModel.getById(id);
    if (!existing) {
      throw new Error('Không tìm thấy danh mục dịch vụ cần xóa.');
    }
    return await DanhMucDichVuKSModel.delete(id);
  },
};

module.exports = DanhMucDichVuKSService;