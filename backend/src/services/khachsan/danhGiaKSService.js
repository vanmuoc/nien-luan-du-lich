// src/services/khachsan/danhGiaKSService.js
const DanhGiaModel = require('../../models/khachhang/danhGiaModel');
const HinhAnhDanhGiaModel = require('../../models/khachhang/hinhAnhDanhGiaModel');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const { khoaAnh } = require('../../shared/utils/danhGia');

function toSo(value) {
  if (value === null || value === undefined) return null;
  const so = Number(value);
  return Number.isFinite(so) ? so : null;
}

/** Một dòng nhận xét cho màn khách sạn (đủ tên khách — khách sạn đã thấy tên trong đơn). */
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
  };
}

/** Ảnh của đúng các nhận xét trên một trang danh sách (gom 1 truy vấn cho cả trang). */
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

/** Mã tiêu chí trên URL (`vesinh`/`phucvu`) ⇒ giá trị lưu trong `danhgiakhachsan`. */
function loaiTieuChiTuUrl(loai) {
  return loai === 'vesinh' ? 'VESINH' : 'PHUCVU';
}

/**
 * Khách sạn đọc + phản hồi nhận xét phòng, dịch vụ, vệ sinh, phục vụ của mình
 * (UC-KS-DANHGIA-02). `ksMa` luôn lấy từ token ở controller (SEC-10).
 */
const DanhGiaKSService = {
  /** Thẻ tổng quan: 4 điểm, tổng nhận xét, số chưa phản hồi. */
  getTongQuan: async (ksMa) => {
    const row = await DanhGiaModel.getTongQuanKhachSan(ksMa);
    return {
      diem_phong: toSo(row.diem_phong),
      diem_dichvu: toSo(row.diem_dichvu),
      diem_vesinh: toSo(row.diem_vesinh),
      diem_phucvu: toSo(row.diem_phucvu),
      so_nhan_xet: Number(row.so_nhan_xet) || 0,
      so_chua_phan_hoi: Number(row.so_chua_phan_hoi) || 0,
    };
  },

  /** Danh sách nhận xét: phân trang server + lọc loại/số sao/chưa phản hồi. */
  getPage: async (ksMa, query) => {
    const [rows, total] = await Promise.all([
      DanhGiaModel.listChoKhachSan({
        ksMa,
        limit: query.limit,
        offset: query.offset,
        loai: query.loai,
        sao: query.sao,
        chuaPhanHoi: query.chuaPhanHoi,
      }),
      DanhGiaModel.countChoKhachSan({
        ksMa,
        loai: query.loai,
        sao: query.sao,
        chuaPhanHoi: query.chuaPhanHoi,
      }),
    ]);

    return { items: (await ganAnh(rows)).map(toItem), meta: buildMeta(query, total) };
  },

  /**
   * Phản hồi một nhận xét — mỗi nhận xét chỉ phản hồi một lần, ghi kèm thời điểm (DG-14).
   * Nhận xét của khách sạn khác ⇒ `404`, đã phản hồi ⇒ `409`.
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

    // Hai lần phản hồi đồng thời: lần sau không ghi được ⇒ báo trùng.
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
