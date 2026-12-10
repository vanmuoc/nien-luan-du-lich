const KhuModel = require('../../models/khachsan/khuModel');

const KhuService = {
  getAll: async (ksMa) => {
    if (!ksMa) throw new Error('Thiếu mã khách sạn.');
    return await KhuModel.getByKsMa(ksMa);
  },
  create: async (data) => {
    if (!data.ks_ma) throw new Error('Thiếu mã khách sạn.');
    if (!data.khu_ten || !data.khu_ten.trim()) throw new Error('Vui lòng nhập tên Khu.');

    let newMa = 'KHU0000001';
    const latest = await KhuModel.getLatestMa();
    if (latest) {
      const nextNum = parseInt(latest.substring(3), 10) + 1;
      newMa = 'KHU' + nextNum.toString().padStart(7, '0');
    }

    return await KhuModel.create({
      khu_ma: newMa,
      khu_ten: data.khu_ten.trim(),
      khu_mota: data.khu_mota?.trim() || null,
      ks_ma: data.ks_ma,
    });
  },
  update: async (id, data) => {
    if (!data.khu_ten || !data.khu_ten.trim()) throw new Error('Vui lòng nhập tên Khu.');
    const existing = await KhuModel.getById(id);
    if (!existing) throw new Error('Không tìm thấy Khu.');

    return await KhuModel.update(id, {
      khu_ten: data.khu_ten.trim(),
      khu_mota: data.khu_mota?.trim() || null,
    });
  },
  delete: async (id) => {
    const existing = await KhuModel.getById(id);
    if (!existing) throw new Error('Không tìm thấy Khu.');
    return await KhuModel.delete(id);
  },
};

module.exports = KhuService;