// src/services/san/thongKeSanService.js
const KhachSanModel = require('../../models/khachsan/khachSanModel');
const ThongKeKSService = require('../khachsan/thongKeKSService');
const DanhGiaKSService = require('../khachsan/danhGiaKSService');
const { AppError } = require('../../shared/errors/AppError');

/**
 * Thống kê doanh thu + nhận xét nhìn từ **sàn** (UC-ADM-THONGKE-01).
 *
 * Không lặp lại nghiệp vụ: dùng đúng service/model của màn khách sạn
 * (UC-KS-THONGKE-01/02), chỉ khác nguồn `ksMa`:
 * - `null`  ⇒ gộp toàn sàn (mặc định của trang);
 * - có mã  ⇒ đúng một khách sạn, số liệu y hệt màn của khách sạn đó.
 *
 * `ksMa` do admin gửi lên nhưng **đã validate** ở `validators/san/thongKeSanValidator.js`
 * rồi kiểm tồn tại ở đây; route khách sạn vẫn không nhận `ks_ma` từ client.
 */

/** Kiểm mã khách sạn tồn tại; `null` = toàn sàn. */
async function damBaoKhachSan(ksMa) {
  if (!ksMa) return null;
  if (!(await KhachSanModel.exists(ksMa))) {
    throw AppError.notFound('Không tìm thấy khách sạn');
  }
  return ksMa;
}

const ThongKeSanService = {
  /** Danh sách khách sạn cho bộ lọc (mã + tên, LIMIT cứng). */
  getKhachSan: () => KhachSanModel.getLookupAll(),

  getDoanhThuTongQuan: async (ksMa, query) =>
    ThongKeKSService.getTongQuan(await damBaoKhachSan(ksMa), query),

  getDoanhThuTheoThoiGian: async (ksMa, query) =>
    ThongKeKSService.getTheoThoiGian(await damBaoKhachSan(ksMa), query),

  getDoanhThuTheoNhom: async (ksMa, query) =>
    ThongKeKSService.getTheoNhom(await damBaoKhachSan(ksMa), query),

  /** Bộ lọc khu/phòng/dịch vụ của trang thống kê nhận xét. */
  getBoLocDanhGia: async (ksMa) =>
    ThongKeKSService.getBoLocDanhGia(await damBaoKhachSan(ksMa)),

  getDanhGiaTongQuan: async (ksMa, query) =>
    DanhGiaKSService.getTongQuan(await damBaoKhachSan(ksMa), query),

  getDanhGiaTheoThoiGian: async (ksMa, query) =>
    DanhGiaKSService.getTheoThoiGian(await damBaoKhachSan(ksMa), query),

  getDanhGiaTheoNhom: async (ksMa, query) =>
    DanhGiaKSService.getTheoNhom(await damBaoKhachSan(ksMa), query),
};

module.exports = ThongKeSanService;
