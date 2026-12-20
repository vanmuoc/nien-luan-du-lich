// src/services/khachhang/danhGiaService.js
const db = require('../../config/db');
const DatPhongModel = require('../../models/khachhang/datPhongModel');
const DanhGiaModel = require('../../models/khachhang/danhGiaModel');
const HinhAnhDanhGiaModel = require('../../models/khachhang/hinhAnhDanhGiaModel');
const { AppError } = require('../../shared/errors/AppError');
const { formatDateOnly } = require('../../shared/utils/dateOnly');
const { buildMeta } = require('../../shared/utils/paging');
const {
  LOAI_TIEU_CHI,
  NHAN_TIEU_CHI,
  daThanhToan,
  ngayTraDon,
  ngayDungDichVu,
  daTraHetPhong,
  coTheDanhGiaPhong,
  coTheDanhGiaDichVu,
  coTheDanhGiaTieuChi,
  mocThoiDiem,
  khoaAnh,
  tenKhachCongKhai,
} = require('../../shared/utils/danhGia');

/** Lý do đơn chưa đánh giá được — FE hiện đúng một câu, không tự đoán. */
const LY_DO = {
  CHUA_THANH_TOAN: 'Đơn chưa thanh toán nên chưa thể đánh giá.',
  CHUA_QUA_NGAY:
    'Chỉ đánh giá được sau khi trả phòng hoặc sau ngày trả phòng / ngày dùng dịch vụ.',
  DA_DANH_GIA: 'Bạn đã đánh giá đủ phòng, dịch vụ, vệ sinh và phục vụ của đơn này.',
};

/** Nhận xét đã có của đơn ⇒ tra theo mã đối tượng (mỗi đối tượng tối đa một nhận xét). */
function gomTheoMa(rows, key) {
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row[key])) map.set(row[key], row);
  }
  return map;
}

/** Ảnh của một đơn ⇒ Map theo khoá nhận xét (DG-12). */
function gomAnh(rows) {
  const map = new Map();
  for (const row of rows) {
    const khoa = khoaAnh(row.loai, row.hdks_ma, row.ma_doi_tuong, row.thoidiem);
    if (!map.has(khoa)) map.set(khoa, []);
    map.get(khoa).push({ link: row.link, mo_ta: row.mota ?? null });
  }
  return map;
}

function toNhanXet(row) {
  if (!row) return null;
  return {
    sao: row.sao === null || row.sao === undefined ? null : Number(row.sao),
    noi_dung: row.noidung ?? null,
    phan_hoi: row.phanhoi ?? null,
    phan_hoi_thoidiem: row.phanhoi_thoidiem ?? null,
    thoi_diem: row.thoidiem ?? null,
  };
}

const NHAN_XET_RONG = {
  sao: null,
  noi_dung: null,
  phan_hoi: null,
  phan_hoi_thoidiem: null,
  thoi_diem: null,
};

/** Gắn ảnh vào một mục theo khoá `(loại, đơn, đối tượng, thời điểm)`. */
function kemAnh(item, loai, hdksMa, maDoiTuong, mapAnh) {
  const khoa = khoaAnh(loai, hdksMa, maDoiTuong, item.thoi_diem);
  return { ...item, hinh_anh: mapAnh.get(khoa) || [] };
}

/**
 * Khách đánh giá phòng, dịch vụ, vệ sinh, phục vụ của đơn đã thanh toán
 * (UC-KH-DANHGIA-01/02). `kh_ma` luôn lấy từ token ở controller (SEC-10).
 */
const DanhGiaService = {
  /**
   * Trạng thái đánh giá của một đơn của **chính** khách đang đăng nhập.
   * Đơn của khách khác ⇒ `404` (không lộ dữ liệu).
   */
  getCuaDon: async (khMa, hdksMa) => {
    const don = await DatPhongModel.getChiTietDayDu(hdksMa);
    if (!don || don.dau.kh_ma !== khMa) {
      throw AppError.notFound('Không tìm thấy đơn');
    }

    const phongMaList = [...new Set(don.phongRows.map((row) => row.phong_ma))];
    const [daCo, nhanPhongRows, anhRows, traPhongRows] = await Promise.all([
      DanhGiaModel.getDanhGiaTheoDon(hdksMa),
      DanhGiaModel.getNhanPhong(phongMaList),
      HinhAnhDanhGiaModel.getTheoDon(hdksMa),
      DanhGiaModel.getTraPhong(hdksMa),
    ]);

    const mapAnh = gomAnh(anhRows);
    const nhanTheoPhong = new Map(nhanPhongRows.map((row) => [row.phong_ma, row]));
    const daCoPhong = gomTheoMa(daCo.phong, 'phong_ma');
    const daCoDichVu = gomTheoMa(daCo.dichVu, 'dvks_ma');
    const daCoTieuChi = gomTheoMa(daCo.tieuChi, 'loai');
    const homNay = formatDateOnly();
    const daTraTien = daThanhToan(don.dau.hdks_trangthai_tt);
    // Phòng đã trả mở đánh giá **ngay trong ngày**; mục dịch vụ/vệ sinh/phục vụ mở khi
    // **mọi** phòng của đơn đã trả (DG-01, DG-16).
    const phongDaTra = new Set(traPhongRows.map((row) => row.phong_ma));
    const daTraHet = daTraHetPhong(don.phongRows, traPhongRows);
    const tieuChiDuoc = coTheDanhGiaTieuChi(
      don.dau.hdks_trangthai_tt,
      don.phongRows,
      don.dvRows,
      homNay,
      daTraHet
    );

    // Phòng: một dòng cho mỗi phòng vật lý; ngày trả = ngày lớn nhất của phòng đó.
    const phong = phongMaList.map((phongMa) => {
      const ngayCuaPhong = don.phongRows
        .filter((row) => row.phong_ma === phongMa)
        .map((row) => row.ngay);
      const ngayTra = ngayTraDon(ngayCuaPhong.map((ngay) => ({ ngay })));
      const daDanhGia = daCoPhong.get(phongMa) || null;
      const nhan = nhanTheoPhong.get(phongMa);
      const muc = {
        phong_ma: phongMa,
        // Màn khách không thấy tên/số phòng vật lý ⇒ chỉ trả nhãn danh mục phòng.
        dmp_ten: nhan?.dmp_ten ?? null,
        ngay_tra: ngayTra,
        co_the_danh_gia:
          !daDanhGia &&
          coTheDanhGiaPhong(don.dau.hdks_trangthai_tt, ngayTra, homNay, phongDaTra.has(phongMa)),
        da_danh_gia: Boolean(daDanhGia),
        ...(toNhanXet(daDanhGia) || NHAN_XET_RONG),
      };
      return kemAnh(muc, 'phong', hdksMa, phongMa, mapAnh);
    });

    const dvksMaList = [...new Set(don.dvRows.map((row) => row.dvks_ma))];
    const dichVu = dvksMaList.map((dvksMa) => {
      const dong = don.dvRows.find((row) => row.dvks_ma === dvksMa);
      const ngayDung = ngayDungDichVu(don.dvRows, dvksMa);
      const daDanhGia = daCoDichVu.get(dvksMa) || null;
      const muc = {
        dvks_ma: dvksMa,
        dvks_ten: dong?.dvks_ten ?? dvksMa,
        ngay: ngayDung,
        co_the_danh_gia:
          !daDanhGia &&
          coTheDanhGiaDichVu(don.dau.hdks_trangthai_tt, ngayDung, homNay, daTraHet),
        da_danh_gia: Boolean(daDanhGia),
        ...(toNhanXet(daDanhGia) || NHAN_XET_RONG),
      };
      return kemAnh(muc, 'dichvu', hdksMa, dvksMa, mapAnh);
    });

    // Vệ sinh + phục vụ: hai mục độc lập, cùng điều kiện "mọi ngày dùng đã qua" (DG-16).
    const tieuChi = LOAI_TIEU_CHI.map((loai) => {
      const daDanhGia = daCoTieuChi.get(loai) || null;
      const muc = {
        loai,
        ten: NHAN_TIEU_CHI[loai],
        co_the_danh_gia: !daDanhGia && tieuChiDuoc,
        da_danh_gia: Boolean(daDanhGia),
        ...(toNhanXet(daDanhGia) || NHAN_XET_RONG),
      };
      return kemAnh(muc, loai === 'VESINH' ? 'vesinh' : 'phucvu', hdksMa, loai, mapAnh);
    });

    const tatCa = [...phong, ...dichVu, ...tieuChi];
    const conCho = tatCa.some((item) => item.co_the_danh_gia);
    const daDanhGiaHet = tatCa.length > 0 && tatCa.every((item) => item.da_danh_gia);

    let lyDo = null;
    if (!conCho) {
      if (!daTraTien) lyDo = LY_DO.CHUA_THANH_TOAN;
      else if (daDanhGiaHet) lyDo = LY_DO.DA_DANH_GIA;
      else lyDo = LY_DO.CHUA_QUA_NGAY;
    }

    return {
      hdks_ma: don.dau.hdks_ma,
      ks_ma: don.dau.ks_ma,
      ks_ten: don.dau.ks_ten,
      trang_thai_tt: don.dau.hdks_trangthai_tt ?? null,
      ngay_tra: ngayTraDon(don.phongRows),
      co_the_danh_gia: conCho,
      ly_do: lyDo,
      phong,
      dichVu,
      tieuChi,
    };
  },

  /**
   * Gửi nhận xét cho phòng/dịch vụ của đơn. Mỗi đối tượng **một** nhận xét, công khai
   * ngay; khách sạn phản hồi sau (UC-KS-DANHGIA-02). Ảnh gửi bằng endpoint riêng
   * (`DG-13`).
   *
   * @param {string} khMa `req.auth.id`
   * @param {string} hdksMa
   * @param {{phong:Array, dichVu:Array}} body dữ liệu đã qua `validateDanhGiaBody`
   */
  taoDanhGia: async (khMa, hdksMa, body) => {
    const don = await DatPhongModel.getChiTietDayDu(hdksMa);
    if (!don || don.dau.kh_ma !== khMa) {
      throw AppError.notFound('Không tìm thấy đơn');
    }
    if (!daThanhToan(don.dau.hdks_trangthai_tt)) {
      throw new AppError('CONFLICT', 409, LY_DO.CHUA_THANH_TOAN);
    }

    const homNay = formatDateOnly();
    const phongCuaDon = new Map(
      [...new Set(don.phongRows.map((row) => row.phong_ma))].map((phongMa) => [
        phongMa,
        ngayTraDon(
          don.phongRows
            .filter((row) => row.phong_ma === phongMa)
            .map((row) => ({ ngay: row.ngay }))
        ),
      ])
    );
    const dvksCuaDon = new Set(don.dvRows.map((row) => row.dvks_ma));

    // Trả phòng sớm mở đánh giá ngay: phòng đã trả, hoặc cả đơn đã trả (DG-01, DG-16).
    const traPhongRows = await DanhGiaModel.getTraPhong(hdksMa);
    const phongDaTra = new Set(traPhongRows.map((row) => row.phong_ma));
    const daTraHet = daTraHetPhong(don.phongRows, traPhongRows);

    const loi = [];
    for (const item of body.phong) {
      if (!phongCuaDon.has(item.phong_ma)) {
        loi.push({ field: 'phong', message: 'Phòng không thuộc đơn này' });
        continue;
      }
      if (
        !coTheDanhGiaPhong(
          don.dau.hdks_trangthai_tt,
          phongCuaDon.get(item.phong_ma),
          homNay,
          phongDaTra.has(item.phong_ma)
        )
      ) {
        loi.push({
          field: 'phong',
          message: 'Phòng chưa trả và chưa qua ngày trả phòng nên chưa đánh giá được',
        });
      }
    }
    for (const item of body.dichVu) {
      if (!dvksCuaDon.has(item.dvks_ma)) {
        loi.push({ field: 'dichVu', message: 'Dịch vụ không thuộc đơn này' });
        continue;
      }
      if (
        !coTheDanhGiaDichVu(
          don.dau.hdks_trangthai_tt,
          ngayDungDichVu(don.dvRows, item.dvks_ma),
          homNay,
          daTraHet
        )
      ) {
        loi.push({
          field: 'dichVu',
          message: 'Chưa trả hết phòng và chưa qua ngày dùng dịch vụ nên chưa đánh giá được',
        });
      }
    }
    if (loi.length) throw AppError.validation(loi);

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      // Giữ khoá đơn: hai lần gửi song song không tạo hai nhận xét cùng đối tượng.
      const donTonTai = await DanhGiaModel.khoaDon(client, hdksMa);
      if (!donTonTai) throw AppError.notFound('Không tìm thấy đơn');

      const daCo = await DanhGiaModel.getDanhGiaTheoDon(hdksMa, client);
      const daCoPhong = new Set(daCo.phong.map((row) => row.phong_ma));
      const daCoDichVu = new Set(daCo.dichVu.map((row) => row.dvks_ma));

      const trungPhong = body.phong.find((item) => daCoPhong.has(item.phong_ma));
      if (trungPhong) {
        throw AppError.duplicate('Bạn đã đánh giá phòng này rồi');
      }
      const trungDichVu = body.dichVu.find((item) => daCoDichVu.has(item.dvks_ma));
      if (trungDichVu) {
        throw AppError.duplicate('Bạn đã đánh giá dịch vụ này rồi');
      }

      for (const item of body.phong) {
        await DanhGiaModel.insertPhong(client, {
          hdksMa,
          phongMa: item.phong_ma,
          sao: item.sao,
          noiDung: item.noi_dung,
        });
      }
      for (const item of body.dichVu) {
        await DanhGiaModel.insertDichVu(client, {
          hdksMa,
          dvksMa: item.dvks_ma,
          sao: item.sao,
          noiDung: item.noi_dung,
        });
      }

      // Điểm khách sạn tự tính lại từ nhận xét phòng thật (DG-04, DG-15).
      await DanhGiaModel.capNhatDiemKhachSan(client, don.dau.ks_ma);

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    return DanhGiaService.getCuaDon(khMa, hdksMa);
  },

  /**
   * Gửi **một** nhận xét tiêu chí khách sạn (vệ sinh/phục vụ) — UC-KH-DANHGIA-02.
   * Gửi trùng tiêu chí của cùng đơn ⇒ `409 DUPLICATE_RESOURCE` (PK chặn ở CSDL).
   *
   * @param {string} khMa `req.auth.id`
   * @param {string} hdksMa
   * @param {{loai:string, sao:number, noi_dung:?string}} body đã qua `validateTieuChiBody`
   */
  taoTieuChi: async (khMa, hdksMa, body) => {
    const don = await DatPhongModel.getChiTietDayDu(hdksMa);
    if (!don || don.dau.kh_ma !== khMa) {
      throw AppError.notFound('Không tìm thấy đơn');
    }
    if (!daThanhToan(don.dau.hdks_trangthai_tt)) {
      throw new AppError('CONFLICT', 409, LY_DO.CHUA_THANH_TOAN);
    }
    const traPhongRows = await DanhGiaModel.getTraPhong(hdksMa);
    if (
      !coTheDanhGiaTieuChi(
        don.dau.hdks_trangthai_tt,
        don.phongRows,
        don.dvRows,
        formatDateOnly(),
        daTraHetPhong(don.phongRows, traPhongRows)
      )
    ) {
      throw AppError.validation([
        {
          field: 'loai',
          message:
            'Chưa trả hết phòng và chưa qua ngày trả phòng / ngày dùng dịch vụ nên chưa đánh giá được',
        },
      ]);
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const donTonTai = await DanhGiaModel.khoaDon(client, hdksMa);
      if (!donTonTai) throw AppError.notFound('Không tìm thấy đơn');

      const daCo = await DanhGiaModel.getDanhGiaTheoDon(hdksMa, client);
      if (daCo.tieuChi.some((row) => row.loai === body.loai)) {
        throw AppError.duplicate('Bạn đã đánh giá mục này rồi');
      }

      await DanhGiaModel.insertTieuChi(client, {
        hdksMa,
        loai: body.loai,
        sao: body.sao,
        noiDung: body.noi_dung,
      });

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    return DanhGiaService.getCuaDon(khMa, hdksMa);
  },

  /** Nhận xét công khai của một phòng (trang chi tiết phòng) — UC-KH-PHONG-01. */
  getPhongCongKhai: async (phongMa, query) => {
    const [tomTat, items, total, anhRows] = await Promise.all([
      DanhGiaModel.getTomTatPhong(phongMa),
      DanhGiaModel.listDanhGiaPhong({ phongMa, limit: query.limit, offset: query.offset }),
      DanhGiaModel.countDanhGiaPhong(phongMa),
      HinhAnhDanhGiaModel.getTheoPhong(phongMa),
    ]);

    const mapAnh = new Map();
    for (const anh of anhRows) {
      const khoa = mocThoiDiem(anh.thoidiem);
      if (!mapAnh.has(khoa)) mapAnh.set(khoa, []);
      mapAnh.get(khoa).push({ link: anh.link, mo_ta: anh.mota ?? null });
    }

    return {
      items: items.map((row) => ({
        sao: row.sao === null ? null : Number(row.sao),
        noi_dung: row.noidung ?? null,
        phan_hoi: row.phanhoi ?? null,
        phan_hoi_thoidiem: row.phanhoi_thoidiem ?? null,
        thoi_diem: row.thoidiem,
        ten_khach: tenKhachCongKhai(row.ten_khach),
        hinh_anh: mapAnh.get(mocThoiDiem(row.thoidiem)) || [],
      })),
      meta: {
        ...buildMeta(query, total),
        diem_trung_binh: tomTat.diem_trung_binh,
        so_danh_gia: tomTat.so_danh_gia,
      },
    };
  },

  /** Nhận xét công khai của một khách sạn (4 loại) — UC-KH-KHACHSAN-01. */
  getKhachSanCongKhai: async (ksMa, query) => {
    const tomTat = await DanhGiaModel.getTomTatKhachSan(ksMa);
    if (!tomTat) {
      throw AppError.notFound('Không tìm thấy khách sạn');
    }

    const [items, total] = await Promise.all([
      DanhGiaModel.listDanhGiaKhachSan({
        ksMa,
        loai: query.loai,
        limit: query.limit,
        offset: query.offset,
      }),
      DanhGiaModel.countDanhGiaKhachSan({ ksMa, loai: query.loai }),
    ]);

    // Ảnh của đúng những đơn đang hiện trên trang (mỗi đơn tối đa 4 nhận xét × 5 ảnh).
    const hdksCuaTrang = [...new Set(items.map((row) => row.hdks_ma))];
    const mapAnh = gomAnh(await HinhAnhDanhGiaModel.getTheoDanhSachDon(hdksCuaTrang));

    const soNhanXet =
      tomTat.so_danh_gia_phong +
      tomTat.so_danh_gia_dichvu +
      tomTat.so_danh_gia_vesinh +
      tomTat.so_danh_gia_phucvu;

    return {
      items: items.map((row) => ({
        loai: row.loai,
        doi_tuong: row.doi_tuong,
        sao: row.sao === null ? null : Number(row.sao),
        noi_dung: row.noidung ?? null,
        phan_hoi: row.phanhoi ?? null,
        phan_hoi_thoidiem: row.phanhoi_thoidiem ?? null,
        thoi_diem: row.thoidiem,
        ten_khach: tenKhachCongKhai(row.ten_khach),
        hinh_anh: mapAnh.get(khoaAnh(row.loai, row.hdks_ma, row.ma_doi_tuong, row.thoidiem)) || [],
      })),
      meta: {
        ...buildMeta(query, total),
        diem_trung_binh: tomTat.diem_trung_binh,
        diem_dichvu: tomTat.diem_dichvu,
        diem_vesinh: tomTat.diem_vesinh,
        diem_phucvu: tomTat.diem_phucvu,
        so_danh_gia: soNhanXet,
        so_danh_gia_phong: tomTat.so_danh_gia_phong,
        so_danh_gia_dichvu: tomTat.so_danh_gia_dichvu,
        so_danh_gia_vesinh: tomTat.so_danh_gia_vesinh,
        so_danh_gia_phucvu: tomTat.so_danh_gia_phucvu,
      },
    };
  },
};

module.exports = DanhGiaService;
