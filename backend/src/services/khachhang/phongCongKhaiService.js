// src/services/khachhang/phongCongKhaiService.js
const PhongCongKhaiModel = require('../../models/khachhang/phongCongKhaiModel');
const PhiSanModel = require('../../models/shared/phiSanModel');
const TonDichVuModel = require('../../models/shared/tonDichVuModel');
const PhongDaDatModel = require('../../models/shared/phongDaDatModel');
const ThanhToanService = require('./thanhToanService');
const db = require('../../config/db');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const { formatDateOnly, nextDateOnly } = require('../../shared/utils/dateOnly');
const { buildLichGia, chonDongGia, giaThapNhat } = require('../../shared/utils/lichGiaCongKhai');
const { giaKhachTra } = require('../../shared/utils/giaKhachTra');
const { conLaiPhong, tranBanThucTe } = require('../../shared/utils/tonPhong');
const { normalizeMapUrl } = require('../../shared/utils/mapLink');
const { groupTienNghi } = require('../../shared/utils/tienNghiCongKhai');
const { gomThuVienTheoPhong } = require('../../shared/utils/thuVienAnhPhong');
const { buildTonTheoNgay, gomTonTheoDichVu } = require('../../shared/utils/tonDichVu');

const SO_NGAY_MAC_DINH = 14;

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

/** Gom ảnh dịch vụ (rows phẳng) thành `Map<dvks_ma, Array<{link, mota, anhchinh}>>`. */
function gomAnhTheoDichVu(rows = []) {
  const ketQua = new Map();
  for (const row of rows) {
    const list = ketQua.get(row.dvks_ma) || [];
    list.push({
      link: row.link,
      mota: row.mota,
      anhchinh: Boolean(row.anhchinh),
    });
    ketQua.set(row.dvks_ma, list);
  }
  return ketQua;
}

const PhongCongKhaiService = {
  /**
   * Danh sách phòng công khai (phân trang phía server).
   *
   * `nhan`/`tra`/`soPhong`/`soNguoi` là bộ lọc thanh tìm kiếm (UC-KH-TIMKIEM-01);
   * service chỉ chuyển tiếp — điều kiện SQL nằm ở model để `total` và `data` cùng một nguồn.
   *
   * @param {{page?:number, pageSize?:number, limit:number, offset:number, q?:string|null,
   *          tinh?:string|null, ks?:string|null, dmp?:string|null, nhan?:string|null,
   *          tra?:string|null, soPhong?:number|null, soNguoi?:number|null}} query
   */
  getDanhSachPhong: async (query) => {
    const { items, total } = await PhongCongKhaiModel.listCongKhai({
      limit: query.limit,
      offset: query.offset,
      q: query.q,
      tinh: query.tinh,
      ks: query.ks,
      dmp: query.dmp,
      nhan: query.nhan,
      tra: query.tra,
      soPhong: query.soPhong,
      soNguoi: query.soNguoi,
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
   * Trang khách sạn công khai (UC-KH-KHACHSAN-01): hồ sơ khách sạn + **bộ lọc** của hai tab.
   *
   * Trang **không trả danh sách phòng/dịch vụ**: lưới phòng phân trang qua
   * `GET /cong-khai/phong?ks=`, danh sách dịch vụ qua `GET /cong-khai/khachsan/:ksMa/dich-vu` —
   * mỗi tab một lượt phân trang phía server, không tải hết rồi cắt (`FE-PAG-01`).
   *
   * Danh mục 0 phòng/0 dịch vụ bị ẩn ở đây (một chỗ duy nhất) để FE không vẽ chip rỗng.
   */
  getChiTietKhachSan: async (ksMa) => {
    const khachSan = await PhongCongKhaiModel.findKhachSanCongKhai(ksMa);
    if (!khachSan) {
      throw AppError.notFound('Không tìm thấy khách sạn');
    }

    const [danhMucPhongRows, danhMucDichVuRows, anhRows] = await Promise.all([
      PhongCongKhaiModel.getDanhMucCongKhai(ksMa),
      PhongCongKhaiModel.getDanhMucDichVuCongKhai(ksMa),
      PhongCongKhaiModel.getAnhKhachSan(ksMa),
    ]);

    const danhMucPhong = danhMucPhongRows
      .map((row) => ({
        dmp_ma: row.dmp_ma,
        dmp_ten: row.dmp_ten,
        dmp_mota: row.dmp_mota,
        dmp_icon: row.dmp_icon,
        dmp_danhgia: toNumber(row.dmp_danhgia),
        so_phong: toNumber(row.so_phong) ?? 0,
      }))
      .filter((row) => row.so_phong > 0);

    const danhMucDichVu = danhMucDichVuRows
      .map((row) => ({
        dmdvks_ma: row.dmdvks_ma,
        dmdvks_ten: row.dmdvks_ten,
        dmdvks_icon: row.dmdvks_icon,
        so_dich_vu: toNumber(row.so_dich_vu) ?? 0,
      }))
      .filter((row) => row.so_dich_vu > 0);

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
        // Ảnh chính khách sạn tự tải lên; chưa có ⇒ ảnh phòng công khai đầu tiên (bìa không trống).
        anh_bia: khachSan.anh_bia_hks || khachSan.anh_bia_phong || null,
        // Thư viện ảnh giới thiệu (ảnh chính đứng đầu) cho khối ảnh của trang.
        anh_list: anhRows.map((row) => ({
          haks_ma: row.haks_ma,
          link: row.haks_link,
          mota: row.haks_mota,
          anhchinh: Boolean(row.haks_anhchinh),
        })),
        so_phong_dang_ban: toNumber(khachSan.so_phong_dang_ban) ?? 0,
        so_dich_vu: toNumber(khachSan.so_dich_vu) ?? 0,
      },
      danhMucPhong,
      danhMucDichVu,
    };
  },

  /**
   * Dịch vụ công khai của một khách sạn — lưới tab “Dịch vụ” (UC-KH-KHACHSAN-01 §4).
   *
   * Giá trả về là **giá khách trả** (`giaKhachTra` với % phí sàn của ngành dịch vụ), cùng quy tắc
   * với dịch vụ ở trang chi tiết phòng (UC-KH-GIA-01) — FE không tự cộng phí.
   *
   * @param {string} ksMa
   * @param {{page:number, pageSize:number, limit:number, offset:number, dmdvks?:string|null}} query
   */
  getDichVuKhachSan: async (ksMa, query) => {
    const conTonTai = await PhongCongKhaiModel.existsKhachSan(ksMa);
    if (!conTonTai) {
      throw AppError.notFound('Không tìm thấy khách sạn');
    }

    const { items, total } = await PhongCongKhaiModel.listDichVuCongKhai({
      ksMa,
      dmdvks: query.dmdvks,
      limit: query.limit,
      offset: query.offset,
    });

    const maDichVu = items.map((row) => row.dvks_ma);
    const [phiTheoNganh, anhRows] = await Promise.all([
      PhiSanModel.getTheoNganh(items.map((row) => row.ndv_ma)),
      maDichVu.length ? PhongCongKhaiModel.getAnhDichVuTheoDanhSach(maDichVu) : [],
    ]);
    const anhTheoDichVu = gomAnhTheoDichVu(anhRows);

    return {
      data: items.map((row) => ({
        dvks_ma: row.dvks_ma,
        dvks_ten: row.dvks_ten,
        dvks_mota: row.dvks_mota,
        dmdvks_ma: row.dmdvks_ma,
        dmdvks_ten: row.dmdvks_ten,
        dmdvks_icon: row.dmdvks_icon,
        anh_chinh: row.anh_chinh,
        // Toàn bộ ảnh để popup chi tiết xem được hết, không chỉ ảnh chính.
        anh_list: anhTheoDichVu.get(row.dvks_ma) || [],
        gio_bat_dau: row.gio_bat_dau,
        gio_ket_thuc: row.gio_ket_thuc,
        soluot_toi_da: toNumber(row.dvks_soluotphucphutoidatrongngay) ?? 0,
        gia: giaKhachTra(toNumber(row.gia), phiTheoNganh.get(row.ndv_ma) ?? 0),
      })),
      meta: buildMeta({ page: query.page, pageSize: query.pageSize }, total),
    };
  },

  /**
   * Chi tiết phòng công khai + ma trận giá `soNgay` ngày kể từ hôm nay
   * + khu của phòng và dịch vụ khu đó cung cấp (UC-KH-PHONG-02, UC-KH-DATPHONG-03).
   *
   * Mỗi ô giá kèm `con_lai` = `trần thực tế − phong_ton_ngay.ptn_daban`, kẹp 0
   * (`tonPhong.js`). **Trần thực tế** = `min(gia_phong.so_luong, số phòng vật lý của nhóm)`
   * (chốt 17/12/2026) — khai 11 suất mà nhóm chỉ có 10 phòng vật lý thì khách thấy `còn 10`,
   * không chọn được 11 rồi chết ở bước gán phòng. Ô `con_lai = 0` là ô đã bán hết ⇒ FE khoá
   * không cho chọn. Ô không có giá (`gia = null`) không tính tồn vì không bán được.
   *
   * @param {string} phongMa
   * @param {number} soNgay 1..30
   */
  getChiTietPhong: async (phongMa, soNgay = SO_NGAY_MAC_DINH) => {
    // Đơn giữ chỗ quá 2 phút phải nhả phòng **trước** khi đọc tồn (`TT-05`): khách mở
    // trang phòng là một trong những chỗ khác cũng phải tự dọn, vì không có job nền.
    await ThanhToanService.quetDonQuaHan();

    const phong = await PhongCongKhaiModel.findCongKhai(phongMa);
    if (!phong) {
      throw AppError.notFound('Không tìm thấy phòng');
    }

    // Số phòng vật lý của nhóm — **cùng nguồn** với bước gán phòng lúc tạo đơn, để trần bán
    // khách thấy và trần bán BE chặn không lệch nhau. `VH-05`: trần bán kẹp theo số phòng
    // **đang mở bán** của đúng (khung giờ, ngày), nên vô hiệu một khung giờ là `con_lai` của
    // khung đó về 0 (`VH-09`).
    const phongVatLy = await PhongDaDatModel.getPhongVatLyTheoPhongBan(db, [phong.phong_ma]);
    const soPhongVatLy = phongVatLy.length;

    const tuNgay = formatDateOnly(new Date());
    let denNgay = tuNgay;
    for (let i = 1; i < soNgay; i += 1) {
      denNgay = nextDateOnly(denNgay);
    }

    const [anhPhong, tienNghi, khungGio, giaRows, dichVuRows, tonPhongRows, soPhongRows] =
      await Promise.all([
        PhongCongKhaiModel.getAnhPhong(phongMa),
        PhongCongKhaiModel.getTienNghi(phongMa),
        PhongCongKhaiModel.getKhungGioCoGia(phong.ks_ma, phongMa),
        PhongCongKhaiModel.getGiaMacDinh(phongMa, tuNgay, denNgay),
        PhongCongKhaiModel.getDichVuTheoKhu(phong.khu_ma),
        PhongCongKhaiModel.getTonPhong(phongMa, tuNgay, denNgay),
        PhongCongKhaiModel.getSoPhongTheoNgay(phongMa, tuNgay, denNgay),
      ]);

    // Số phòng đang mở bán theo **ô** (khung giờ × ngày) — ô ngoài cửa sổ dùng tổng phòng
    // vật lý. `VH-09`: vô hiệu một khung giờ chỉ làm `con_lai` của khung đó về 0.
    const moBanTheoO = new Map(
      soPhongRows.map((row) => [
        `${row.kg_ma}|${row.ngay}`,
        Number(row.so_phong_mo_ban) || 0,
      ])
    );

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
        // Trần bán đọc từ **chính dòng giá** phủ ô đó (`so_luong`) rồi kẹp theo số phòng
        // vật lý **đang mở bán đúng khung giờ đó** — `VH-05`, `VH-09`.
        const khoaO = `${muc.kg_ma}|${ngay.ngay}`;
        return {
          kg_ma: muc.kg_ma,
          gia,
          con_lai:
            gia === null
              ? null
              : conLaiPhong({
                  tran: tranBanThucTe(
                    chonDongGia(giaRows, muc.kg_ma, ngay.ngay)?.so_luong,
                    moBanTheoO.has(khoaO) ? moBanTheoO.get(khoaO) : soPhongVatLy,
                    soPhongVatLy
                  ),
                  daBan: daBanTheoO.get(khoaO) ?? 0,
                }),
        };
      }),
    }));
    const item = toItem(phong, phiPhong);

    // Ảnh của từng dịch vụ cho popup chi tiết bên trang khách — một truy vấn cho cả khu.
    // Tồn theo ngày (UC-KH-DATPHONG-02) lấy cùng lượt, cũng **một** truy vấn cho cả khu.
    const dvksMaList = dichVuRows.map((row) => row.dvks_ma);
    const [anhDichVu, tonRows] = await Promise.all([
      PhongCongKhaiModel.getAnhDichVuTheoDanhSach(dvksMaList),
      TonDichVuModel.getTheoKhoang(dvksMaList, tuNgay, denNgay),
    ]);
    const tonTheoDv = gomTonTheoDichVu(tonRows);
    // Cùng bộ ngày với bảng giá ⇒ khách chọn dịch vụ đúng những ngày đang thấy.
    const ngayList = lichGia.map((item) => item.ngay);
    const anhTheoDvks = gomAnhTheoDichVu(anhDichVu);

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
