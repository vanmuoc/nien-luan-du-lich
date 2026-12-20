// src/services/khachsan/phongVohieuService.js
const db = require('../../config/db');
const PhongVohieuModel = require('../../models/khachsan/phongVohieuModel');
const ThanhToanService = require('../khachhang/thanhToanService');
const { AppError } = require('../../shared/errors/AppError');
const { formatDateOnly } = require('../../shared/utils/dateOnly');
const { moTaDonChan } = require('../../shared/utils/phongVohieu');

/**
 * Vô hiệu / mở lại phòng từ màn tra cứu của khách sạn (UC-KS-VOHIEU-01).
 *
 * - **Theo khung giờ** (`VH-09`): một dòng `TTP04` cho đúng (phòng, khung giờ); phòng đại diện
 *   thì mọi phòng con cùng nhóm nghỉ đúng khung giờ đó (`VH-11`).
 * - **Cả phòng** (không truyền `kg_ma`): mọi khung giờ của khách sạn — vẫn chỉ ghi trên **chính
 *   phòng được gọi**, "cả phòng đang vô hiệu" suy ra bằng đếm (`VH-10`).
 * - Chặn khi còn đơn/giữ chỗ **từ hôm nay** (`VH-04`): quét đơn quá hạn trước rồi mới kiểm;
 *   vô hiệu một khung giờ chỉ chặn đơn của **khung giờ đó** (`VH-12`).
 * - Mở lại chỉ xoá dòng của **đúng phòng** (và đúng khung giờ nếu có); phòng con tự vô hiệu
 *   riêng **không** được mở kèm khi mở lại phòng đại diện (`VH-06`).
 */

const SO_PHONG_TOI_DA = 500;

/** Phòng đại diện hay phòng vật lý (phòng con của nhóm / phòng độc lập). */
const laPhongDaiDien = (phong) => phong.is_dai_dien === true;
const laPhongCon = (phong) =>
  phong.is_dai_dien !== true && Boolean(phong.nhom_phong_ma) && Boolean(phong.dai_dien_ma);

/** Tên ngắn để ghép message: số phòng trước, không có thì tên phòng. */
const tenNgan = (phong) => phong.phong_so || phong.phong_ten;

/** Các phòng bị ảnh hưởng: đại diện ⇒ toàn bộ phòng con; còn lại ⇒ chính nó. */
async function phongAnhHuong(client, phong) {
  if (!laPhongDaiDien(phong)) return [phong.phong_ma];

  const con = await PhongVohieuModel.getPhongVatLyCuaNhom(client, phong.nhom_phong_ma);
  if (con.length > SO_PHONG_TOI_DA) {
    throw AppError.validation([
      { field: 'phong_ma', message: 'Nhóm phòng quá lớn để vô hiệu một lượt' },
    ]);
  }
  return con;
}

/** Message theo phạm vi: đúng một khung giờ hay cả phòng. */
function moTaPhamVi(phong, dongKg) {
  return dongKg ? `khung giờ ${dongKg.kg_ten}` : 'cả phòng';
}

const PhongVohieuService = {
  /**
   * Vô hiệu một phòng (đại diện hoặc vật lý) từ **hôm nay** — cả phòng hoặc một khung giờ.
   *
   * @param {string} ksMa mã khách sạn từ token (`getHotelId`) — BE-AUTH-10
   * @param {{phong_ma:string, kg_ma?:string|null}} body kết quả `validatePhongVohieuBody`
   */
  voHieu: async (ksMa, body) => {
    // Đơn quá hạn phải nhả phòng trước khi kiểm (VH-04) — cùng quy tắc TON-11.
    await ThanhToanService.quetDonQuaHan();

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const phong = await PhongVohieuModel.findPhong(client, ksMa, body.phong_ma);
      if (!phong) throw AppError.notFound('Không tìm thấy phòng');

      const tinhTrang = await PhongVohieuModel.getTinhTrangKhungGio(
        client,
        phong.phong_ma
      );
      if (!tinhTrang.length) {
        throw AppError.validation([
          {
            field: 'phong_ma',
            message: 'Khách sạn chưa cấu hình khung giờ nên chưa vô hiệu phòng được',
          },
        ]);
      }

      const kgMa = body.kg_ma || null;
      const dongKg = kgMa ? tinhTrang.find((row) => row.kg_ma === kgMa) : null;
      if (kgMa && !dongKg) throw AppError.notFound('Không tìm thấy khung giờ');

      // Đã vô hiệu rồi (đúng phạm vi đang gọi) ⇒ 200 idempotent, không ghi gì (VH-06).
      const daVoHieu = kgMa
        ? dongKg.vo_hieu === true
        : tinhTrang.every((row) => row.vo_hieu === true);
      if (daVoHieu) {
        await client.query('COMMIT');
        return {
          phong_ma: phong.phong_ma,
          phong_ten: phong.phong_ten,
          la_dai_dien: laPhongDaiDien(phong),
          kg_ma: kgMa,
          kg_ten: dongKg?.kg_ten ?? null,
          vo_hieu: true,
          ca_phong: !kgMa || tinhTrang.every((row) => row.vo_hieu === true),
          so_phong_anh_huong: 0,
          so_khung_gio_anh_huong: 0,
          message: kgMa
            ? `Khung giờ ${dongKg.kg_ten} đang ở trạng thái vô hiệu`
            : 'Phòng đang ở trạng thái vô hiệu',
        };
      }

      const phongMaList = await phongAnhHuong(client, phong);
      const don = await PhongVohieuModel.getDonTuHomNay(client, phongMaList, kgMa);
      if (don.length) {
        throw new AppError('CONFLICT', 409, moTaDonChan(don));
      }

      // Ghi trên **đúng phòng** được gọi: phòng con kế thừa bằng truy vấn (VH-02, VH-11).
      if (kgMa) {
        await PhongVohieuModel.xoaTTP04(client, [phong.phong_ma], kgMa);
        await PhongVohieuModel.insertTTP04(
          client,
          [phong.phong_ma],
          [kgMa],
          formatDateOnly(new Date())
        );
      } else {
        await PhongVohieuModel.xoaTTP04(client, [phong.phong_ma]);
        await PhongVohieuModel.insertTTP04(
          client,
          [phong.phong_ma],
          tinhTrang.map((row) => row.kg_ma),
          formatDateOnly(new Date())
        );
      }

      await client.query('COMMIT');

      // Trạng thái "cả phòng" sau thao tác = đếm đủ khung giờ (VH-10).
      const khungGioVoHieu = new Set(
        tinhTrang.filter((row) => row.vo_hieu).map((row) => row.kg_ma)
      );
      (kgMa ? [kgMa] : tinhTrang.map((row) => row.kg_ma)).forEach((row) =>
        khungGioVoHieu.add(row)
      );
      const caPhong = tinhTrang.every((row) => khungGioVoHieu.has(row.kg_ma));

      return {
        phong_ma: phong.phong_ma,
        phong_ten: phong.phong_ten,
        la_dai_dien: laPhongDaiDien(phong),
        kg_ma: kgMa,
        kg_ten: dongKg?.kg_ten ?? null,
        vo_hieu: true,
        ca_phong: caPhong,
        so_phong_anh_huong: phongMaList.length,
        so_khung_gio_anh_huong: kgMa ? 1 : tinhTrang.length,
        message: kgMa
          ? laPhongDaiDien(phong)
            ? `Đã vô hiệu khung giờ ${dongKg.kg_ten} của phòng đại diện ${phong.phong_ten} — cả nhóm nghỉ khung giờ này`
            : `Đã vô hiệu khung giờ ${dongKg.kg_ten} của phòng ${tenNgan(phong)}`
          : laPhongDaiDien(phong)
            ? `Đã vô hiệu phòng đại diện ${phong.phong_ten} — khách không còn thấy nhóm này`
            : `Đã vô hiệu phòng ${tenNgan(phong)}`,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /**
   * Mở lại một phòng: xoá dòng `TTP04` của đúng phòng (và đúng khung giờ nếu có).
   * Phòng con của nhóm đang vô hiệu ⇒ `409`, phải mở lại phòng đại diện trước (`VH-06`).
   *
   * @param {string} ksMa
   * @param {{phong_ma:string, kg_ma?:string|null}} body
   */
  moLai: async (ksMa, body) => {
    await ThanhToanService.quetDonQuaHan();

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const phong = await PhongVohieuModel.findPhong(client, ksMa, body.phong_ma);
      if (!phong) throw AppError.notFound('Không tìm thấy phòng');

      const tinhTrang = await PhongVohieuModel.getTinhTrangKhungGio(
        client,
        phong.phong_ma
      );
      const kgMa = body.kg_ma || null;
      const dongKg = kgMa ? tinhTrang.find((row) => row.kg_ma === kgMa) : null;
      if (kgMa && !dongKg) throw AppError.notFound('Không tìm thấy khung giờ');

      if (laPhongCon(phong)) {
        // Mở đúng khung giờ: chỉ chặn khi đại diện đang vô hiệu **khung giờ đó**.
        if (kgMa && dongKg.nhom_vo_hieu === true) {
          throw new AppError(
            'CONFLICT',
            409,
            `Phòng đại diện của nhóm đang vô hiệu khung giờ ${dongKg.kg_ten} — mở lại ở phòng đại diện trước rồi mới mở phòng này`
          );
        }
        // Mở cả phòng: chặn khi mọi khung giờ đều đang kế thừa từ phòng đại diện.
        if (!kgMa && tinhTrang.length && tinhTrang.every((row) => row.nhom_vo_hieu === true)) {
          throw new AppError(
            'CONFLICT',
            409,
            'Phòng đại diện của nhóm đang vô hiệu — mở lại phòng đại diện trước rồi mới mở phòng này'
          );
        }
      }

      const phongMaList = await phongAnhHuong(client, phong);
      const soDong = await PhongVohieuModel.xoaTTP04(
        client,
        [phong.phong_ma],
        kgMa
      );
      await client.query('COMMIT');

      // Còn vô hiệu sau khi mở: đúng khung giờ còn lại / phần kế thừa từ phòng đại diện.
      const conVoHieu = tinhTrang.filter(
        (row) =>
          row.vo_hieu === true &&
          (kgMa ? row.kg_ma !== kgMa : row.tu_vo_hieu !== true)
      );
      const caPhong = tinhTrang.length > 0 && conVoHieu.length === tinhTrang.length;

      let message;
      if (kgMa) {
        message =
          soDong > 0
            ? `Đã mở lại khung giờ ${dongKg.kg_ten} của phòng ${tenNgan(phong)}`
            : `Khung giờ ${dongKg.kg_ten} đang bán bình thường`;
      } else if (soDong > 0) {
        message = `Đã mở lại phòng ${tenNgan(phong)}`;
      } else if (conVoHieu.length > 0) {
        message =
          'Phòng không có khung giờ nào tự vô hiệu — vẫn đang vô hiệu theo phòng đại diện';
      } else {
        message = 'Phòng đang bán bình thường';
      }

      return {
        phong_ma: phong.phong_ma,
        phong_ten: phong.phong_ten,
        la_dai_dien: laPhongDaiDien(phong),
        kg_ma: kgMa,
        kg_ten: dongKg?.kg_ten ?? null,
        vo_hieu: false,
        ca_phong: caPhong,
        so_dong_xoa: soDong,
        so_phong_anh_huong: soDong > 0 ? phongMaList.length : 0,
        so_khung_gio_anh_huong: soDong > 0 ? (kgMa ? 1 : tinhTrang.length) : 0,
        message,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
};

module.exports = PhongVohieuService;
