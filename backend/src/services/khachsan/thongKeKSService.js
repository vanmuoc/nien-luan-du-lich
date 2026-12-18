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

function toNhomItem(row, nhom) {
  return {
    ma: row.ma,
    ten: row.ten ?? row.ma,
    tong_doanh_thu: toMoney(row.tong_doanh_thu),
    doanh_thu_phong: toMoney(row.doanh_thu_phong),
    doanh_thu_dichvu: toMoney(row.doanh_thu_dichvu),
    phi_san: toMoney(row.phi_san),
    so_hoa_don: toNumber(row.so_hoa_don),
    so_dong: toNumber(row.so_dong_phong) + toNumber(row.so_dong_dich_vu),
    so_luong: toNumber(row.so_luong_phong) + toNumber(row.so_luong_dich_vu),
    chi_tinh: CHI_TINH[nhom] || 'tat_ca',
  };
}

/**
 * Thống kê doanh thu + bộ lọc nhận xét của khách sạn
 * (UC-KS-THONGKE-01, UC-KS-THONGKE-02). Chỉ đọc.
 * `ksMa` luôn lấy từ token ở controller (`SEC-10`).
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
      items: rows.map((row) => toNhomItem(row, query.nhom)),
      meta: buildMeta(query, total),
    };
  },

  getBoLocDanhGia: async (ksMa) => ThongKeKSModel.getBoLocDanhGia(ksMa),
};

module.exports = ThongKeKSService;
