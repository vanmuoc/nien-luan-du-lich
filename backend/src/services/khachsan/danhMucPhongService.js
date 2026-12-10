// backend/src/services/khachsan/danhMucPhongService.js
const DanhMucPhongModel = require('../../models/khachsan/danhMucPhongModel');

const DanhMucPhongService = {
  // Lấy danh sách danh mục phòng của 1 khách sạn
  getAll: async (ksMa) => {
    if (!ksMa || !ksMa.trim()) {
      throw new Error('Thiếu mã khách sạn (ksMa).');
    }
    return await DanhMucPhongModel.getByKsMa(ksMa.trim());
  },

  // Tạo danh mục mới — tự sinh dmp_ma dạng DMP0000001
  create: async (data) => {
    const { dmp_ten, dmp_mota, dmp_icon, ks_ma } = data;

    // Validate
    if (!ks_ma || !ks_ma.trim()) {
      throw new Error('Thiếu mã khách sạn (ks_ma).');
    }
    if (!dmp_ten || !dmp_ten.trim()) {
      throw new Error('Vui lòng nhập tên danh mục phòng.');
    }
    if (dmp_ten.trim().length > 50) {
      throw new Error('Tên danh mục phòng không được quá 50 ký tự.');
    }

    // Sinh mã tự động: DMP + 7 số (varchar(10) → DMP + 7 = 10 ký tự)
    let newMa = 'DMP0000001';
    const latestMa = await DanhMucPhongModel.getLatestMa();
    if (latestMa) {
      const currentNumber = parseInt(latestMa.substring(3), 10);
      const nextNumber = currentNumber + 1;
      newMa = 'DMP' + nextNumber.toString().padStart(7, '0');
    }

    const newData = {
      dmp_ma: newMa,
      dmp_ten: dmp_ten.trim(),
      dmp_mota: dmp_mota?.trim() || null,
      dmp_icon: dmp_icon?.trim() || null,
      ks_ma: ks_ma.trim(),
    };

    return await DanhMucPhongModel.create(newData);
  },

  // Cập nhật — không được đổi ks_ma, không đụng dmp_danhgia
  update: async (id, data) => {
    if (!id) throw new Error('Thiếu mã danh mục phòng.');
    if (!data.dmp_ten || !data.dmp_ten.trim()) {
      throw new Error('Vui lòng nhập tên danh mục phòng.');
    }
    if (data.dmp_ten.trim().length > 50) {
      throw new Error('Tên danh mục phòng không được quá 50 ký tự.');
    }

    const existing = await DanhMucPhongModel.getById(id);
    if (!existing) {
      throw new Error('Không tìm thấy danh mục phòng cần cập nhật.');
    }

    const updateData = {
      dmp_ten: data.dmp_ten.trim(),
      dmp_mota: data.dmp_mota?.trim() || null,
      dmp_icon: data.dmp_icon?.trim() || null,
    };

    return await DanhMucPhongModel.update(id, updateData);
  },

  // Xóa
  delete: async (id) => {
    if (!id) throw new Error('Thiếu mã danh mục phòng.');
    const existing = await DanhMucPhongModel.getById(id);
    if (!existing) {
      throw new Error('Không tìm thấy danh mục phòng cần xóa.');
    }
    return await DanhMucPhongModel.delete(id);
  },
};

module.exports = DanhMucPhongService;