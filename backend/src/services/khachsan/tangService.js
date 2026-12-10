const TangModel = require('../../models/khachsan/tangModel');
const pool = require('../../config/db');

const TangService = {
  getAll: async (khuMa) => {
    if (!khuMa) throw new Error('Thiếu mã Khu.');
    return await TangModel.getByKhuMa(khuMa);
  },

  create: async (data) => {
    if (!data.khu_ma) throw new Error('Thiếu mã Khu.');
    if (!data.tang_ten || String(data.tang_ten).trim() === '') throw new Error('Vui lòng nhập tên Tầng.');

    const tangTenStr = String(data.tang_ten).trim();
    
    // Lấy thứ tự lớn nhất + 1 để đưa vào cuối
    const maxThuTu = await TangModel.getMaxThuTu(data.khu_ma);
    const newThuTu = maxThuTu + 1;

    let newMa = 'TANG000001';
    const latest = await TangModel.getLatestMa();
    if (latest) {
      const nextNum = parseInt(latest.substring(4), 10) + 1;
      newMa = 'TANG' + nextNum.toString().padStart(6, '0');
    }

    try {
      return await TangModel.create({ 
        tang_stt: newMa, 
        tang_ten: tangTenStr, 
        khu_ma: data.khu_ma,
        thu_tu: newThuTu
      });
    } catch (error) {
      if (error.code === '23505') throw new Error(`Tên tầng "${tangTenStr}" đã tồn tại trong Khu này.`);
      throw error;
    }
  },

  createBulk: async (data) => {
    const { khu_ma, tu_tang, den_tang, tien_to = "", hau_to = "" } = data;
    if (!khu_ma) throw new Error('Thiếu mã Khu.');

    const from = parseInt(tu_tang, 10);
    const to = parseInt(den_tang, 10);
    if (isNaN(from) || isNaN(to) || from < 0 || to < 0 || from > to) {
      throw new Error('Khoảng tầng không hợp lệ (Từ tầng phải nhỏ hơn hoặc bằng Đến tầng).');
    }

    // Hàm tạo tên tầng
    const formatTangName = (index) => {
      const prefix = (tien_to || "").trim();
      const suffix = (hau_to || "").trim();
      if (!prefix && !suffix) return String(index);
      return `${prefix}${index}${suffix}`;
    };

    const existingTangs = await TangModel.getByKhuMa(khu_ma);
    const existingNames = existingTangs.map((t) => t.tang_ten);

    const maxThuTu = await TangModel.getMaxThuTu(khu_ma);
    let currentThuTu = maxThuTu;

    let latest = await TangModel.getLatestMa();
    let currentNum = latest ? parseInt(latest.substring(4), 10) : 0;

    const placeholders = [];
    const params = [];
    let idx = 1;
    
    for (let i = from; i <= to; i++) {
      const newName = formatTangName(i);
      
      if (existingNames.includes(newName)) {
         throw new Error(`Tầng "${newName}" đã tồn tại trong khu. Vui lòng chọn khoảng khác.`);
      }

      currentNum++;
      currentThuTu++;
      const newMa = 'TANG' + currentNum.toString().padStart(6, '0');
      
      // Thêm 4 tham số: tang_stt, tang_ten, khu_ma, thu_tu
      placeholders.push(`($${idx}, $${idx + 1}, $${idx + 2}, $${idx + 3})`);
      params.push(newMa, newName, khu_ma, currentThuTu);
      idx += 4;
    }

    if (placeholders.length === 0) {
      throw new Error('Không có tầng nào được tạo.');
    }

    const query = `
      INSERT INTO tang (tang_stt, tang_ten, khu_ma, thu_tu)
      VALUES ${placeholders.join(', ')}
      RETURNING *;
    `;
    const result = await pool.query(query, params);
    return result.rows;
  },

  update: async (id, data) => {
    if (!data.tang_ten || String(data.tang_ten).trim() === '') throw new Error('Vui lòng nhập tên Tầng.');
    
    const existing = await TangModel.getById(id);
    if (!existing) throw new Error('Không tìm thấy Tầng.');

    try {
      return await TangModel.update(id, { tang_ten: String(data.tang_ten).trim() });
    } catch (error) {
      if (error.code === '23505') throw new Error(`Tên tầng "${data.tang_ten}" đã tồn tại trong Khu này.`);
      throw error;
    }
  },

  // ✅ Cập nhật thứ tự
  updateOrder: async (id, thu_tu) => {
    return await TangModel.updateOrder(id, thu_tu);
  },

  delete: async (id) => {
    const existing = await TangModel.getById(id);
    if (!existing) throw new Error('Không tìm thấy Tầng.');
    return await TangModel.delete(id);
  },
};

module.exports = TangService;