const KhungGioModel = require('../../models/san/khungGioModel');

const KhungGioService = {
  getAll: async (ksMa) => {
    if (!ksMa) throw new Error('Thiếu mã khách sạn.');
    return await KhungGioModel.getAllByKs(ksMa);
  },
  create: async (data) => {
    if (!data.kg_ten || !data.kg_checkin || !data.kg_checkout) {
      throw new Error('Vui lòng nhập đầy đủ thông tin khung giờ.');
    }
    
    // Sinh mã KG + 8 số
    let newMa = 'KG00000001';
    const latest = await KhungGioModel.getLatestMa();
    if (latest) {
      const nextNum = parseInt(latest.substring(2), 10) + 1;
      newMa = 'KG' + nextNum.toString().padStart(8, '0');
    }

    return await KhungGioModel.create({
      ...data,
      kg_ma: newMa
    });
  },
  update: async (id, data) => {
    return await KhungGioModel.update(id, data);
  },
  delete: async (id) => {
    return await KhungGioModel.delete(id);
  }
};

module.exports = KhungGioService;