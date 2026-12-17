// src/services/khachhang/phongCongKhaiService.js
const PhongCongKhaiModel = require('../../models/khachhang/phongCongKhaiModel');
const PhiSanModel = require('../../models/shared/phiSanModel');
const TonDichVuModel = require('../../models/shared/tonDichVuModel');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const { formatDateOnly, nextDateOnly } = require('../../shared/utils/dateOnly');
const { buildLichGia, chonDongGia, giaThapNhat } = require('../../shared/utils/lichGiaCongKhai');
const { giaKhachTra } = require('../../shared/utils/giaKhachTra');
const { conLaiPhong } = require('../../shared/utils/tonPhong');
const { normalizeMapUrl } = require('../../shared/utils/mapLink');
const { groupTienNghi } = require('../../shared/utils/tienNghiCongKhai');
const { gomThuVienTheoPhong } = require('../../shared/utils/thuVienAnhPhong');
const { gomPhongTheoDanhMuc } = require('../../shared/utils/phongTheoDanhMuc');
const { buildTonTheoNgay, gomTonTheoDichVu } = require('../../shared/utils/tonDichVu');

const SO_NGAY_MAC_DINH = 14;

/** Trang khách sạn trả tối đa bao nhiêu phòng mỗi danh mục (UC-KH-KHACHSAN-01 §2). */
const SO_PHONG_MOI_DANH_MUC = 12;

/** `numeric` của PostgreSQL trả về chuỗi ⇒ đổi sang số cho FE (null giữ nguyên). */
function toNumber(value) {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/**
 * Một dòng danh sách phòng công khai.
 *
 * `gia_tu` trả về **giá khách trả** (đã gồm phí sàn của ngành dịch vụ của phòng) — quy tắc
 * "giá khách thấy = giá khách trả" (UC-KH-GIA-01); FE không tự cộng phí.
 *
 * `anh_list` là **thư viện ảnh gộp** của phòng (ảnh phòng rồi ảnh tiện nghi, ảnh trùng bỏ) để thẻ
 * phòng có đủ ảnh như thư viện ở trang chi tiết — thẻ chỉ chuyển ảnh khi rê chuột vào
 * (UC-KH-PHONG-01 §5, chốt 15/12/2026).
 *
 * @param {object} row
 * @param {number} phanTramPhu % phí sàn của ngành dịch vụ của phòng (0 nếu chưa cấu hình)
 * @param {Array<object>} anhList thư viện ảnh của phòng (`gomThuVienTheoPhong`)
 */
function toItem(row, phanTramPhu = 0, anhList = []) {
  return {
    phong_ma: row.phong_ma,
    phong_ten: row.phong_ten,
    phong_so: row.phong_so,
    phong_succhua: toNumber(row.phong_succhua),
    // Diện tích `numeric(5,1)` → number để FE hiển thị "42,7 m²" (migration 033).
    phong_dientich: toNumber(row.phong_dientich),
    phong_danhgia: toNumber(row.phong_danhgia) ?? 0,
    phong_luotxem: toNumber(row.phong_luotxem) ?? 0,
    phong_luotthich: toNumber(row.phong_luotthich) ?? 0,
    phong_luotmua: toNumber(row.phong_luotmua) ?? 0,
    ks_ma: row.ks_ma,
    ks_ten: row.ks_ten,
    ks_sdt: row.ks_sdt,
    ks_danhgia: toNumber(row.ks_danhgia) ?? 0,
    dia_chi: row.dia_chi,
    xa_ten: row.xa_ten,
    th_ten: row.th_ten,
    dmp_ma: row.dmp_ma,
    dmp_ten: row.dmp_ten,
    lp_ten: row.lp_ten,
    anh_chinh: row.anh_chinh,
    anh_list: anhList,
    gia_tu: giaKhachTra(toNumber(row.gia_tu), phanTramPhu),
    so_khung_gio: toNumber(row.so_khung_gio) ?? 0,
    so_danh_gia: toNumber(row.so_danh_gia) ?? 0,
  };
}

const PhongCongKhaiService = {
  /**
   * Danh sách phòng công khai (phân trang phía server).
   * @param {{page?:number, pageSize?:number, limit:number, offset:number, q?:string|null,
   *          tinh?:string|null, ks?:string|null, dmp?:string|null}} query
   */
  getDanhSachPhong: async (query) => {
    const { items, total } = await PhongCongKhaiModel.listCongKhai({
      limit: query.limit,
      offset: query.offset,
      q: query.q,
      tinh: query.tinh,
      ks: query.ks,
      dmp: query.dmp,
    });

    const maPhong = items.map((row) => row.phong_ma);

    // Một lượt song song cho cả trang (PERF-07): % phí sàn theo ngành + thư viện ảnh (ảnh phòng
    // và ảnh tiện nghi) — không gọi từng phòng, không N+1.
    const [phiTheoNganh, anhPhongRows, tienNghiRows] = await Promise.all([
      PhiSanModel.getTheoNganh(items.map((row) => row.ndv_ma)),
      maPhong.length ? PhongCongKhaiModel.getAnhPhongTheoDanhSach(maPhong) : [],
      maPhong.length ? PhongCongKhaiModel.getAnhTienNghiTheoDanhSach(maPhong) : [],
    ]);

    const thuVienTheoPhong = gomThuVienTheoPhong({ anhPhongRows, tienNghiRows });

    return {
      data: items.map((row) =>
        toItem(
          row,
          phiTheoNganh.get(row.ndv_ma) ?? 0,
          thuVienTheoPhong.get(row.phong_ma) ?? []
        )
      ),
      meta: buildMeta({ page: query.page, pageSize: query.pageSize }, total),
    };
  },

  /**
   * Trang khách sạn công khai (UC-KH-KHACHSAN-01): thông tin khách sạn + phòng đang bán nhóm theo
   * danh mục phòng của khách sạn đó.
   *
   * Đọc song song khách sạn + danh mục + phòng, rồi **một lượt** phí sàn và ảnh cho cả trang — cùng
   * cách với danh sách phòng nên `gia_tu` và thư viện ảnh của thẻ phòng khớp tuyệt đối (`PERF-07`).
   */
  getChiTietKhachSan: async (ksMa) => {
    const khachSan = await PhongCongKhaiModel.findKhachSanCongKhai(ksMa);
    if (!khachSan) {
      throw AppError.notFound('Không tìm thấy khách sạn');
    }

    const [danhMucRows, phongRows] = await Promise.all([
      PhongCongKhaiModel.getDanhMucCongKhai(ksMa),
      PhongCongKhaiModel.listPhongTheoKhachSan(ksMa, SO_PHONG_MOI_DANH_MUC),
    ]);

    const maPhong = phongRows.map((row) => row.phong_ma);
    const [phiTheoNganh, anhPhongRows, tienNghiRows] = await Promise.all([
      PhiSanModel.getTheoNganh(phongRows.map((row) => row.ndv_ma)),
      maPhong.length ? PhongCongKhaiModel.getAnhPhongTheoDanhSach(maPhong) : [],
      maPhong.length ? PhongCongKhaiModel.getAnhTienNghiTheoDanhSach(maPhong) : [],
    ]);
    const thuVienTheoPhong = gomThuVienTheoPhong({ anhPhongRows, tienNghiRows });

    const itemTheoPhong = new Map(
      phongRows.map((row) => [
        row.phong_ma,
        toItem(
          row,
          phiTheoNganh.get(row.ndv_ma) ?? 0,
          thuVienTheoPhong.get(row.phong_ma) ?? []
        ),
      ])
    );

    const danhMuc = gomPhongTheoDanhMuc(
      danhMucRows,
      phongRows,
      toNumber(khachSan.so_phong_khong_danh_muc)
    ).map((nhom) => ({
      dmp_ma: nhom.dmp_ma,
      dmp_ten: nhom.dmp_ten,
      dmp_mota: nhom.dmp_mota,
      dmp_icon: nhom.dmp_icon,
      dmp_danhgia: toNumber(nhom.dmp_danhgia),
      so_phong: toNumber(nhom.so_phong) ?? nhom.phong.length,
      phong: nhom.phong.map((row) => itemTheoPhong.get(row.phong_ma)).filter(Boolean),
    }));

    return {
      khachSan: {
        ks_ma: khachSan.ks_ma,
        ks_ten: khachSan.ks_ten,
        ks_sdt: khachSan.ks_sdt,
        ks_danhgia: toNumber(khachSan.ks_danhgia) ?? 0,
        dia_chi: khachSan.dia_chi,
        xa_ten: khachSan.xa_ten,
        th_ten: khachSan.th_ten,
        // Link bản đồ khách sạn tự nhập (`dia_chi.dc_gps`); chỉ nhận http(s), sai ⇒ null.
        map_url: normalizeMapUrl(khachSan.dc_gps),
        // Ảnh phòng công khai đầu tiên (bảng `hinhanhkhachsan` chưa có dữ liệu).
        anh_bia: khachSan.anh_bia,
        so_phong_dang_ban: toNumber(khachSan.so_phong_dang_ban) ?? 0,
      },
      danhMuc,
    };
  },

  /**
   * Chi tiết phòng công khai + ma trận giá `soNgay` ngày kể từ hôm nay
   * + khu của phòng và dịch vụ khu đó cung cấp (UC-KH-PHONG-02, UC-KH-DATPHONG-03).
   *
   * Mỗi ô giá kèm `con_lai` = `trần (gia_phong.so_luong) − phong_ton_ngay.ptn_daban`, kẹp 0
   * (`tonPhong.js`). Ô `con_lai = 0` là ô đã bán hết ⇒ FE khoá không cho chọn.
   * Ô không có giá (`gia = null`) không tính tồn vì không bán được.
   *
   * @param {string} phongMa
   * @param {number} soNgay 1..30
   */
  getChiTietPhong: async (phongMa, soNgay = SO_NGAY_MAC_DINH) => {
    const phong = await PhongCongKhaiModel.findCongKhai(phongMa);
    if (!phong) {
      throw AppError.notFound('Không tìm thấy phòng');
    }

    const tuNgay = formatDateOnly(new Date());
    let denNgay = tuNgay;
    for (let i = 1; i < soNgay; i += 1) {
      denNgay = nextDateOnly(denNgay);
    }

    const [anhPhong, tienNghi, khungGio, giaRows, dichVuRows, tonPhongRows] = await Promise.all([
      PhongCongKhaiModel.getAnhPhong(phongMa),
      PhongCongKhaiModel.getTienNghi(phongMa),
      PhongCongKhaiModel.getKhungGioCoGia(phong.ks_ma, phongMa),
      PhongCongKhaiModel.getGiaMacDinh(phongMa, tuNgay, denNgay),
      PhongCongKhaiModel.getDichVuTheoKhu(phong.khu_ma),
      PhongCongKhaiModel.getTonPhong(phongMa, tuNgay, denNgay),
    ]);

    // Phí sàn của ngành phòng và ngành của từng dịch vụ — **một** truy vấn (PERF-07).
    // Ngành chưa cấu hình phí thì `giaKhachTra` giữ nguyên giá khách sạn nhận.
    const phiTheoNganh = await PhiSanModel.getTheoNganh([
      phong.ndv_ma,
      ...dichVuRows.map((row) => row.ndv_ma),
    ]);
    const phiPhong = phiTheoNganh.get(phong.ndv_ma) ?? 0;

    // Số đã bán theo ô, khoá `kg_ma|ngay` — một truy vấn cho cả cửa sổ (PERF-07).
    const daBanTheoO = new Map();
    for (const row of tonPhongRows) {
      daBanTheoO.set(`${row.kg_ma}|${row.ngay}`, toNumber(row.da_ban) ?? 0);
    }

    const lichGia = buildLichGia({ tuNgay, soNgay, khungGio, giaRows }).map((ngay) => ({
      ngay: ngay.ngay,
      mucGia: ngay.mucGia.map((muc) => {
        // `chonGia` đã chọn đúng dòng của ngày; chỉ đổi sang giá khách trả ở đây để mọi
        // màn của khách dùng chung một con số (UC-KH-GIA-01).
        const gia = giaKhachTra(muc.gia, phiPhong);
        return {
          kg_ma: muc.kg_ma,
          gia,
          // Trần bán đọc từ **chính dòng giá** phủ ô đó (`so_luong`), không phải dòng khác.
          con_lai:
            gia === null
              ? null
              : conLaiPhong({
                  tran: chonDongGia(giaRows, muc.kg_ma, ngay.ngay)?.so_luong,
                  daBan: daBanTheoO.get(`${muc.kg_ma}|${ngay.ngay}`) ?? 0,
                }),
        };
      }),
    }));
    const item = toItem(phong, phiPhong);

    // Ảnh của từng dịch vụ cho popup chi tiết bên trang khách — một truy vấn cho cả khu.
    // Tồn theo ngày (UC-KH-DATPHONG-02) lấy cùng lượt, cũng **một** truy vấn cho cả khu.
    const dvksMaList = dichVuRows.map((row) => row.dvks_ma);
    const [anhDichVu, tonRows] = await Promise.all([
      PhongCongKhaiModel.getAnhDichVuTheoKhu(dvksMaList),
      TonDichVuModel.getTheoKhoang(dvksMaList, tuNgay, denNgay),
    ]);
    const tonTheoDv = gomTonTheoDichVu(tonRows);
    // Cùng bộ ngày với bảng giá ⇒ khách chọn dịch vụ đúng những ngày đang thấy.
    const ngayList = lichGia.map((item) => item.ngay);

    const anhTheoDvks = new Map();
    for (const row of anhDichVu) {
      const list = anhTheoDvks.get(row.dvks_ma) || [];
      list.push({
        link: row.link,
        mota: row.mota,
        anhchinh: Boolean(row.anhchinh),
      });
      anhTheoDvks.set(row.dvks_ma, list);
    }

    return {
      phong: {
        phong_ma: item.phong_ma,
        phong_ten: item.phong_ten,
        phong_so: item.phong_so,
        phong_succhua: item.phong_succhua,
        phong_dientich: item.phong_dientich,
        phong_danhgia: item.phong_danhgia,
        phong_luotxem: item.phong_luotxem,
        phong_luotthich: item.phong_luotthich,
        phong_luotmua: item.phong_luotmua,
        dmp_ten: item.dmp_ten,
        lp_ten: item.lp_ten,
        so_danh_gia: item.so_danh_gia,
      },
      khachSan: {
        ks_ma: item.ks_ma,
        ks_ten: item.ks_ten,
        ks_sdt: item.ks_sdt,
        ks_danhgia: item.ks_danhgia,
        dia_chi: item.dia_chi,
        xa_ten: item.xa_ten,
        th_ten: item.th_ten,
        // Link bản đồ khách sạn tự nhập (`dia_chi.dc_gps`); chỉ nhận http(s), sai ⇒ null.
        map_url: normalizeMapUrl(phong.dc_gps),
      },
      // Khu của phòng + dịch vụ khu đó cung cấp (UC-KH-PHONG-02) — chỉ để xem.
      khu: {
        khu_ma: phong.khu_ma,
        khu_ten: phong.khu_ten,
      },
      dichVu: dichVuRows.map((row) => ({
        dvks_ma: row.dvks_ma,
        dvks_ten: row.dvks_ten,
        dvks_mota: row.dvks_mota,
        dmdvks_ten: row.dmdvks_ten,
        dmdvks_icon: row.dmdvks_icon,
        anh_chinh: row.anh_chinh,
        // Toàn bộ ảnh của dịch vụ (ảnh chính đứng đầu, rồi `sothutu`) để popup bên trang
        // khách xem được hết, không chỉ ảnh chính (UC-KH-DATPHONG-01 §5).
        anh_list: anhTheoDvks.get(row.dvks_ma) || [],
        gio_bat_dau: row.gio_bat_dau,
        gio_ket_thuc: row.gio_ket_thuc,
        soluot_toi_da: toNumber(row.dvks_soluotphucphutoidatrongngay) ?? 0,
        // Tồn từng ngày trong cửa sổ đang xem (UC-KH-DATPHONG-02): thiếu dòng ⇒ còn đủ trần.
        ton_theo_ngay: buildTonTheoNgay({
          cap: row.dvks_soluotphucphutoidatrongngay,
          ngayList,
          conLaiTheoNgay: tonTheoDv.get(row.dvks_ma),
        }),
        gia: giaKhachTra(toNumber(row.gia), phiTheoNganh.get(row.ndv_ma) ?? 0),
      })),
      anhPhong: anhPhong.map((row) => ({
        haphong_ma: row.haphong_ma,
        link: row.haphong_link,
        mota: row.haphong_mota,
        anhchinh: Boolean(row.haphong_anhchinh),
        sothutu: toNumber(row.haphong_sothutu),
      })),
      tienNghi: groupTienNghi(tienNghi).map((item) => ({
        tn_ma: item.tn_ma,
        tn_ten: item.tn_ten,
        tn_mota: item.tn_mota,
        anh: item.anh,
        anh_list: item.anh_list,
      })),
      khungGio: khungGio.map((row) => ({
        kg_ma: row.kg_ma,
        kg_ten: row.kg_ten,
        kg_checkin: row.kg_checkin,
        kg_checkout: row.kg_checkout,
      })),
      lichGia,
      soNgay,
      tuNgay,
      denNgay,
      // "Giá từ" của hôm nay = giá khách trả thấp nhất, tính từ chính ma trận giá (đã gồm
      // phí sàn, không thêm truy vấn).
      gia_tu: giaThapNhat(lichGia[0]),
    };
  },
};

module.exports = PhongCongKhaiService;
