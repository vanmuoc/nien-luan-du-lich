// src/services/khachsan/danhGiaKSService.js
const DanhGiaModel = require('../../models/khachhang/danhGiaModel');
const HinhAnhDanhGiaModel = require('../../models/khachhang/hinhAnhDanhGiaModel');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const { khoaAnh } = require('../../shared/utils/danhGia');
const { nhanKy, toDiem, toNumber } = require('../../shared/utils/thongKe');

function toSo(value) {
  if (value === null || value === undefined) return null;
  const so = Number(value);
  return Number.isFinite(so) ? so : null;
}

/** Một dòng nhận xét cho màn khách sạn (đủ tên khách - khách sạn đã thấy tên trong đơn). */
function toItem(row) {
  return {
    loai: row.loai,
    hdks_ma: row.hdks_ma,
    ma_doi_tuong: row.ma_doi_tuong,
    doi_tuong: row.doi_tuong ?? row.ma_doi_tuong,
    sao: toSo(row.sao),
    noi_dung: row.noidung ?? null,
    phan_hoi: row.phanhoi ?? null,
    phan_hoi_thoidiem: row.phanhoi_thoidiem ?? null,
    thoi_diem: row.thoidiem ?? null,
    ten_khach: row.ten_khach ?? null,
    da_phan_hoi: Boolean(row.phanhoi),
    hinh_anh: row.hinh_anh ?? [],
    khu_ma: row.khu_ma || null,
    khu_ten: row.khu_ten || null,
    dmdvks_ma: row.dmdvks_ma || null,
    dmdvks_ten: row.dmdvks_ten || null,
  };
}

/** Ảnh của các dòng nhận xét trên một trang danh sách (gộp 1 truy vấn cho cả trang). */
async function ganAnh(rows) {
  const hdksList = [...new Set(rows.map((row) => row.hdks_ma))];
  const map = new Map();
  for (const anh of await HinhAnhDanhGiaModel.getTheoDanhSachDon(hdksList)) {
    const khoa = khoaAnh(anh.loai, anh.hdks_ma, anh.ma_doi_tuong, anh.thoidiem);
    if (!map.has(khoa)) map.set(khoa, []);
    map.get(khoa).push({ link: anh.link, mo_ta: anh.mota ?? null });
  }

  return rows.map((row) => ({
    ...row,
    hinh_anh: map.get(khoaAnh(row.loai, row.hdks_ma, row.ma_doi_tuong, row.thoidiem)) || [],
  }));
}

/** Mã tiêu chí trên URL (`vesinh`/`phucvu`) → giá trị lưu trong `danhgiakhachsan`. */
function loaiTieuChiTuUrl(loai) {
  return loai === 'vesinh' ? 'VESINH' : 'PHUCVU';
}

/**
 * Nhóm gắn với một khách sạn cụ thể. Khi gộp toàn sàn (chỉ route admin), nhãn phải kèm
 * tên khách sạn vì "Khu A" của hai khách sạn khác nhau là hai mã khác nhau.
 */
const NHOM_THEO_KHACH_SAN = new Set(['khu', 'phong', 'dichvu', 'danh_muc_dich_vu']);

/** Chỉ số nhận xét dùng chung cho dòng theo thời gian và theo nhóm. */
function toChiSo(row) {
  return {
    so_nhan_xet: toNumber(row.so_nhan_xet),
    so_phong: toNumber(row.so_phong),
    so_dichvu: toNumber(row.so_dichvu),
    so_vesinh: toNumber(row.so_vesinh),
    so_phucvu: toNumber(row.so_phucvu),
    diem_trung_binh: toDiem(row.diem_trung_binh),
    diem_phong: toDiem(row.diem_phong),
    diem_dichvu: toDiem(row.diem_dichvu),
    diem_vesinh: toDiem(row.diem_vesinh),
    diem_phucvu: toDiem(row.diem_phucvu),
    so_chua_phan_hoi: toNumber(row.so_chua_phan_hoi),
    so_da_phan_hoi: toNumber(row.so_da_phan_hoi),
  };
}

function toTongQuan(row) {
  const chiSo = toChiSo(row);
  return {
    ...chiSo,
    ty_le_phan_hoi:
      chiSo.so_nhan_xet > 0
        ? Math.round((chiSo.so_da_phan_hoi / chiSo.so_nhan_xet) * 100)
        : 0,
    so_theo_loai: {
      phong: chiSo.so_phong,
      dichvu: chiSo.so_dichvu,
      vesinh: chiSo.so_vesinh,
      phucvu: chiSo.so_phucvu,
    },
  };
}

/**
 * Khách sạn đọc + phản hồi nhận xét phòng, dịch vụ, vệ sinh, phục vụ của mình
 * (UC-KS-DANHGIA-02, UC-KS-THONGKE-02). `ksMa` lấy từ token ở controller khách sạn
 * (`SEC-10`); route sàn (UC-ADM-THONGKE-01) truyền `null` (toàn sàn) hoặc mã đã chọn.
 */
const DanhGiaKSService = {
  /** Thẻ tổng quan: 4 điểm, tổng nhận xét, số chưa/đã phản hồi - khớp bộ lọc. */
  getTongQuan: async (ksMa, query = {}) => {
    const row = await DanhGiaModel.getTongQuanKhachSan(ksMa, query);
    return toTongQuan(row);
  },

  /** Danh sách nhận xét: phân trang server + lọc loại/sao/trạng thái/khu/phòng/dịch vụ/ngày/đơn. */
  getPage: async (ksMa, query) => {
    const filters = {
      ksMa,
      loai: query.loai,
      sao: query.sao,
      trangThaiPhanHoi: query.trangThaiPhanHoi,
      tuNgay: query.tuNgay,
      denNgay: query.denNgay,
      khuMa: query.khuMa,
      phongMa: query.phongMa,
      dvksMa: query.dvksMa,
      dmdvksMa: query.dmdvksMa,
      // Một đơn: trang chi tiết đơn khách sạn (UC-KS-DONHANG-01).
      hdksMa: query.hdksMa,
    };

    const [rows, total] = await Promise.all([
      DanhGiaModel.listChoKhachSan({ ...filters, limit: query.limit, offset: query.offset }),
      DanhGiaModel.countChoKhachSan(filters),
    ]);

    return { items: (await ganAnh(rows)).map(toItem), meta: buildMeta(query, total) };
  },

  /** Nhận xét theo ngày/tháng/năm, phân trang server. */
  getTheoThoiGian: async (ksMa, query) => {
    const filters = {
      ksMa,
      loai: query.loai,
      sao: query.sao,
      trangThaiPhanHoi: query.trangThaiPhanHoi,
      tuNgay: query.tuNgay,
      denNgay: query.denNgay,
      khuMa: query.khuMa,
      phongMa: query.phongMa,
      dvksMa: query.dvksMa,
      dmdvksMa: query.dmdvksMa,
      nhom: query.nhom,
    };

    const [rows, total] = await Promise.all([
      DanhGiaModel.getTheoThoiGian({ ...filters, limit: query.limit, offset: query.offset }),
      DanhGiaModel.countTheoThoiGian(filters),
    ]);

    return {
      items: rows.map((row) => ({
        ky: row.ky,
        nhan: nhanKy(query.nhom, row.ky),
        tu_thoi_diem: row.tu_thoi_diem ?? null,
        den_thoi_diem: row.den_thoi_diem ?? null,
        ...toChiSo(row),
      })),
      meta: buildMeta(query, total),
    };
  },

  /** Nhận xét theo loại/sao/khu/phòng/dịch vụ/danh mục, phân trang server. */
  getTheoNhom: async (ksMa, query) => {
    const filters = {
      ksMa,
      loai: query.loai,
      sao: query.sao,
      trangThaiPhanHoi: query.trangThaiPhanHoi,
      tuNgay: query.tuNgay,
      denNgay: query.denNgay,
      khuMa: query.khuMa,
      phongMa: query.phongMa,
      dvksMa: query.dvksMa,
      dmdvksMa: query.dmdvksMa,
      nhom: query.nhom,
    };

    const [rows, total] = await Promise.all([
      DanhGiaModel.getTheoNhom({ ...filters, limit: query.limit, offset: query.offset }),
      DanhGiaModel.countTheoNhom(filters),
    ]);

    return {
      items: rows.map((row) => {
        const tenGoc = row.ten ?? row.ma;
        const gopSan = !ksMa && row.ks_ten && NHOM_THEO_KHACH_SAN.has(query.nhom);
        return {
          ma: row.ma,
          ten: gopSan ? `${row.ks_ten} · ${tenGoc}` : tenGoc,
          ...toChiSo(row),
        };
      }),
      meta: buildMeta(query, total),
    };
  },

  /**
   * Phản hồi một nhận xét - mỗi nhận xét chỉ phản hồi một lần, ghi kèm thời điểm (DG-14).
   * Nhận xét của khách sạn khác ở `404`, đã phản hồi ở `409`.
   */
  phanHoi: async (ksMa, { loai, hdksMa, maDoiTuong, phanHoi }) => {
    const laPhong = loai === 'phong';
    const daCo = laPhong
      ? await DanhGiaModel.findPhongCuaKhachSan({ ksMa, hdksMa, phongMa: maDoiTuong })
      : await DanhGiaModel.findDichVuCuaKhachSan({ ksMa, hdksMa, dvksMa: maDoiTuong });

    if (!daCo) throw AppError.notFound('Không tìm thấy nhận xét');
    if (daCo.phanhoi) {
      throw new AppError('CONFLICT', 409, 'Nhận xét này đã được phản hồi');
    }

    const row = laPhong
      ? await DanhGiaModel.updatePhanHoiPhong({
          ksMa,
          hdksMa,
          phongMa: maDoiTuong,
          phanHoi,
        })
      : await DanhGiaModel.updatePhanHoiDichVu({
          ksMa,
          hdksMa,
          dvksMa: maDoiTuong,
          phanHoi,
        });

    // Hai lần phản hồi đồng thời: lần sau không ghi được → báo trùng.
    if (!row) throw new AppError('CONFLICT', 409, 'Nhận xét này đã được phản hồi');

    return toItem({ loai, ...row });
  },

  /**
   * Phản hồi nhận xét **vệ sinh** hoặc **phục vụ** của đơn thuộc khách sạn mình.
   * `loai` trên URL là `vesinh`/`phucvu`; cột lưu `VESINH`/`PHUCVU`.
   */
  phanHoiTieuChi: async (ksMa, { hdksMa, loai, phanHoi }) => {
    const maLoai = loaiTieuChiTuUrl(loai);
    const daCo = await DanhGiaModel.findTieuChiCuaKhachSan({ ksMa, hdksMa, loai: maLoai });

    if (!daCo) throw AppError.notFound('Không tìm thấy nhận xét');
    if (daCo.phanhoi) {
      throw new AppError('CONFLICT', 409, 'Nhận xét này đã được phản hồi');
    }

    const row = await DanhGiaModel.updatePhanHoiTieuChi({
      ksMa,
      hdksMa,
      loai: maLoai,
      phanHoi,
    });
    if (!row) throw new AppError('CONFLICT', 409, 'Nhận xét này đã được phản hồi');

    return toItem({
      loai,
      doi_tuong: loai === 'vesinh' ? 'Vệ sinh khách sạn' : 'Phục vụ khách sạn',
      ...row,
    });
  },
};

module.exports = DanhGiaKSService;
