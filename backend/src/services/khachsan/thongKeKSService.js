// src/services/khachsan/thongKeKSService.js
const ThongKeKSModel = require('../../models/khachsan/thongKeKSModel');
const { buildMeta } = require('../../shared/utils/paging');
const { toMoney, toNumber, nhanKy } = require('../../shared/utils/thongKe');

/**
 * `tat_ca` không gồm hóa đơn đã hoàn tiền. Từ 18/12/2026 đơn chưa trả tiền chỉ tồn tại
 * trong 2 phút rồi bị **xoá cứng** (`TT-03`), nên mọi số liệu đều là tiền thật — không
 * còn chế độ "tạm tính".
 */
function laTamTinh() {
  return false;
}

function toTongQuan(row, query) {
  return {
    tong_doanh_thu: toMoney(row?.tong_doanh_thu),
    doanh_thu_phong: toMoney(row?.doanh_thu_phong),
    doanh_thu_dichvu: toMoney(row?.doanh_thu_dichvu),
    phi_san: toMoney(row?.phi_san),
    so_hoa_don: toNumber(row?.so_hoa_don),
    so_dong_phong: toNumber(row?.so_dong_phong),
    so_dong_dich_vu: toNumber(row?.so_dong_dich_vu),
    so_luong_phong: toNumber(row?.so_luong_phong),
    so_luong_dich_vu: toNumber(row?.so_luong_dich_vu),
    che_do: query.cheDo,
    trang_thai: query.trangThai,
    tu_ngay: query.tuNgay,
    den_ngay: query.denNgay,
    tam_tinh: laTamTinh(),
  };
}

function toThoiGianItem(row, nhom) {
  return {
    ky: row.ky,
    nhan: nhanKy(nhom, row.ky),
    tu_thoi_diem: row.tu_thoi_diem ?? null,
    den_thoi_diem: row.den_thoi_diem ?? null,
    tong_doanh_thu: toMoney(row.tong_doanh_thu),
    doanh_thu_phong: toMoney(row.doanh_thu_phong),
    doanh_thu_dichvu: toMoney(row.doanh_thu_dichvu),
    phi_san: toMoney(row.phi_san),
    so_hoa_don: toNumber(row.so_hoa_don),
    so_dong_phong: toNumber(row.so_dong_phong),
    so_dong_dich_vu: toNumber(row.so_dong_dich_vu),
  };
}

const CHI_TINH = {
  danh_muc_phong: 'phong',
  loai_phong: 'phong',
  phong: 'phong',
  danh_muc_dich_vu: 'dichvu',
  dich_vu: 'dichvu',
};

function toNhomItem(row, nhom, gopSan = false) {
  const tenGoc = row.ten ?? row.ma;
  return {
    ma: row.ma,
    // Gộp toàn sàn: mã khu/phòng/danh mục là duy nhất toàn hệ thống nhưng **tên** có thể
    // trùng giữa các khách sạn ("Khu A"), nên ghép thêm tên khách sạn. Một khách sạn thì
    // giữ nguyên nhãn như màn của khách sạn. Nhóm `khach_san` đã lấy tên khách sạn làm nhãn
    // nên không ghép lặp (`TK-15`).
    ten:
      gopSan && nhom !== 'khach_san' && row.ks_ten
        ? `${row.ks_ten} · ${tenGoc}`
        : tenGoc,
    tong_doanh_thu: toMoney(row.tong_doanh_thu),
    doanh_thu_phong: toMoney(row.doanh_thu_phong),
    doanh_thu_dichvu: toMoney(row.doanh_thu_dichvu),
    phi_san: toMoney(row.phi_san),
    so_hoa_don: toNumber(row.so_hoa_don),
    so_dong: toNumber(row.so_dong_phong) + toNumber(row.so_dong_dich_vu),
    // Tách riêng để FE không cộng lẫn suất phòng với lượt dịch vụ (2 đơn vị khác nhau).
    so_luong_phong: toNumber(row.so_luong_phong),
    so_luong_dich_vu: toNumber(row.so_luong_dich_vu),
    // `so_luong` giữ cho client cũ đang đọc trường gộp.
    so_luong: toNumber(row.so_luong_phong) + toNumber(row.so_luong_dich_vu),
    chi_tinh: CHI_TINH[nhom] || 'tat_ca',
  };
}

/**
 * Thống kê doanh thu + bộ lọc nhận xét của khách sạn
 * (UC-KS-THONGKE-01, UC-KS-THONGKE-02). Chỉ đọc.
 * `ksMa` lấy từ token ở controller khách sạn (`SEC-10`); route của sàn
 * (UC-ADM-THONGKE-01) truyền `null` để gộp toàn sàn hoặc mã khách sạn đã chọn.
 */
const ThongKeKSService = {
  getTongQuan: async (ksMa, query) => {
    const row = await ThongKeKSModel.getTongQuan(ksMa, query);
    return toTongQuan(row, query);
  },

  getTheoThoiGian: async (ksMa, query) => {
    const [rows, total] = await Promise.all([
      ThongKeKSModel.getTheoThoiGian(ksMa, query),
      ThongKeKSModel.countTheoThoiGian(ksMa, query),
    ]);
    return {
      items: rows.map((row) => toThoiGianItem(row, query.nhom)),
      meta: buildMeta(query, total),
    };
  },

  getTheoNhom: async (ksMa, query) => {
    const [rows, total] = await Promise.all([
      ThongKeKSModel.getTheoNhom(ksMa, query),
      ThongKeKSModel.countTheoNhom(ksMa, query),
    ]);
    return {
      items: rows.map((row) => toNhomItem(row, query.nhom, !ksMa)),
      meta: buildMeta(query, total),
    };
  },

  /**
   * Bộ lọc của trang thống kê nhận xét. `ksMa = null` ⇒ danh mục của mọi khách sạn,
   * nhãn kèm tên khách sạn để phân biệt "Khu A" của hai khách sạn khác nhau.
   */
  getBoLocDanhGia: async (ksMa) => {
    const data = await ThongKeKSModel.getBoLocDanhGia(ksMa);
    if (ksMa) return data;

    const themTenKhachSan = (rows) =>
      rows.map((row) => ({
        ...row,
        ten: row.ks_ten ? `${row.ks_ten} · ${row.ten}` : row.ten,
      }));

    return {
      khu: themTenKhachSan(data.khu),
      phong: themTenKhachSan(data.phong),
      dich_vu: themTenKhachSan(data.dich_vu),
      danh_muc_dich_vu: themTenKhachSan(data.danh_muc_dich_vu),
    };
  },
};

module.exports = ThongKeKSService;
