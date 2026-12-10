const GiaPhongModel = require('../../models/khachsan/giaPhongModel');
const pool = require('../../config/db'); // Thêm import pool

const GiaPhongService = {
  getCauHinhGia: async (phongMa) => {
    if (!phongMa) throw new Error('Thiếu mã phòng.');

    // 1. Lấy dữ liệu giá như cũ
    const [giaMacDinh, lichSuGia] = await Promise.all([
      GiaPhongModel.getGiaMacDinhHienTai(phongMa),
      GiaPhongModel.getLichSuGia(phongMa),
    ]);

    const cacDotGia = lichSuGia.filter((h) => h.gp_ten_dot !== 'MẶC ĐỊNH');

    // 2. Lấy % chiết khấu của sàn cho ngành dịch vụ của phòng này
    let chiecKhauPhanTram = 0;
    try {
      const phongRes = await pool.query('SELECT ndv_ma FROM phong WHERE phong_ma = $1', [phongMa]);
      const ndv_ma = phongRes.rows[0]?.ndv_ma;

      if (ndv_ma) {
        // Sàn có mã là ST00000002, lấy mức phí mới nhất
        const phiRes = await pool.query(
          `SELECT pcks_phantram FROM PhiChiecKhauSan 
           WHERE ndv_ma = $1 AND stmdtl_ma = 'ST00000002' 
           ORDER BY pcks_thoidiem DESC LIMIT 1`,
          [ndv_ma]
        );
        if (phiRes.rows.length > 0) {
          chiecKhauPhanTram = Number(phiRes.rows[0].pcks_phantram) || 0;
        }
      }
    } catch (error) {
      console.error("Lỗi lấy chiết khấu sàn:", error);
    }

    return { giaMacDinh, cacDotGia, lichSuGia, chiecKhauPhanTram };
  },

  saveGiaMacDinh: async (phongMa, dataArray, ngayBatDau) => {
    // ... (Giữ nguyên phần cũ)
    if (!phongMa) throw new Error('Thiếu mã phòng.');
    if (!dataArray || dataArray.length === 0) throw new Error('Không có dữ liệu giá.');
    if (!ngayBatDau) throw new Error('Vui lòng chọn ngày bắt đầu áp dụng.');
    return await GiaPhongModel.saveGiaMacDinh(phongMa, dataArray, ngayBatDau);
  },

  saveDotGia: async (phongMa, data) => {
    // ... (Giữ nguyên phần cũ)
    if (!phongMa) throw new Error('Thiếu mã phòng.');
    if (!data.ten_dot || !data.ngay_bat_dau || !data.ngay_ket_thuc) {
      throw new Error('Vui lòng nhập đủ tên đợt và thời gian.');
    }
    return await GiaPhongModel.saveDotGia(phongMa, data);
  },

  deleteDotGia: async (phongMa, tenDot) => {
    // ... (Giữ nguyên phần cũ)
    if (!phongMa || !tenDot) throw new Error('Thiếu thông tin để xóa.');
    return await GiaPhongModel.deleteDotGia(phongMa, tenDot);
  },
};

module.exports = GiaPhongService;