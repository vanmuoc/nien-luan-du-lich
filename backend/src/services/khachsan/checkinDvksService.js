// src/services/khachsan/checkinDvksService.js
const db = require('../../config/db');
const CheckinDvksModel = require('../../models/khachsan/checkinDvksModel');
const CheckinKSModel = require('../../models/khachsan/checkinKSModel');
const ThanhToanService = require('../khachhang/thanhToanService');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const { formatDateOnly } = require('../../shared/utils/dateOnly');
const { formatVnDate } = require('../../shared/utils/donDatPhong');
const {
  gioHienThi,
  lyDoKhoaDichVu,
  moTaKhungGio,
  moTaMocGio,
  soLuotConLai,
} = require('../../shared/utils/checkinDvks');
const {
  TTD_DA_HUY,
  TT_DA_THANH_TOAN,
  TT_HOAN_TIEN,
} = require('../../shared/constants/thanhToan');

/**
 * Màn "Lễ tân - nhận dịch vụ" (UC-KS-CHECKINDV-01, §7.19 `DVCI-01..DVCI-10`).
 *
 * - Danh sách dòng dịch vụ của một ngày, phân trang phía server; trạng thái suy ra trong SQL.
 * - Nhận/huỷ lượt dùng ghi trong **một transaction** (`DVCI-07`, `DVCI-09`); không đụng
 *   `chitiethd_dvks`, `dichvutonngay`, `hoadonkhachsan`, tiền hay trạng thái đơn (`DVCI-04`).
 * - `ksMa` luôn lấy từ token (`getHotelId`), không nhận từ query/body (BE-AUTH-10).
 */

/** Một dòng danh sách → payload FE (§5.1). */
function toDongItem(row, homNay, bayGio) {
  const soLuot = Number(row.so_luot) || 0;
  const daDung = Number(row.da_dung) || 0;
  const lyDoKhoa = lyDoKhoaDichVu({
    trang_thai: row.trang_thai,
    ngay: row.ngay,
    hom_nay: homNay,
    bat_dau: row.bat_dau,
    ket_thuc: row.ket_thuc,
    bay_gio: bayGio,
  });

  return {
    hdks_ma: row.hdks_ma,
    dvks_ma: row.dvks_ma,
    dvks_ten: row.dvks_ten,
    ngay: row.ngay,
    gio_bat_dau: gioHienThi(row.gio_bat_dau),
    gio_ket_thuc: gioHienThi(row.gio_ket_thuc),
    khung_gio: moTaKhungGio(row.gio_bat_dau, row.gio_ket_thuc),
    hdks_tenkhach: row.hdks_tenkhach,
    hdks_sdt: row.hdks_sdt,
    so_luot: soLuot,
    da_dung: daDung,
    con_lai: soLuotConLai(soLuot, daDung),
    trang_thai: row.trang_thai,
    nhan_duoc: lyDoKhoa === null,
    ly_do_khoa: lyDoKhoa,
    huy_duoc: row.ngay === homNay && daDung > 0,
    checkin: Array.isArray(row.checkin)
      ? row.checkin.map((item) => ({
          don_vi: Number(item.don_vi),
          luc: item.luc,
          ghi_chu: item.ghi_chu ?? null,
        }))
      : [],
  };
}

/** Chặn đơn không còn hiệu lực để nhận/huỷ dịch vụ (`DVCI-03`). */
function kiemTraDon(don, ksMa, hdksMa) {
  if (!don || don.ks_ma !== ksMa) throw AppError.notFound('Không tìm thấy đơn');
  if (don.ttd_ma === TTD_DA_HUY) {
    throw new AppError('CONFLICT', 409, 'Đơn đã huỷ, không nhận dịch vụ được');
  }
  if (don.hdks_trangthai_tt === TT_HOAN_TIEN) {
    throw new AppError('CONFLICT', 409, 'Đơn đã hoàn tiền, không nhận dịch vụ được');
  }
  if (don.hdks_trangthai_tt !== TT_DA_THANH_TOAN) {
    throw new AppError('CONFLICT', 409, 'Đơn chưa thanh toán nên chưa nhận dịch vụ được');
  }
  return hdksMa;
}

const CheckinDvksService = {
  /**
   * Danh sách dòng dịch vụ của một ngày + tổng quan + phân trang server.
   * @param {string} ksMa mã khách sạn từ token
   * @param {object} query kết quả `validateDichVuQuery`
   */
  getPage: async (ksMa, query) => {
    // Đơn quá hạn giữ chỗ phải biến khỏi danh sách trước khi đọc (UC-KH-THANHTOAN-01).
    await ThanhToanService.quetDonQuaHan();

    const bayGio = new Date();
    const homNay = formatDateOnly(bayGio);
    const ngay = query.ngay || homNay;
    const boLoc = { ...query, ngay, bayGio };

    const [rows, total, tongQuan] = await Promise.all([
      CheckinDvksModel.getDongPage(ksMa, boLoc),
      CheckinDvksModel.countDong(ksMa, boLoc),
      CheckinDvksModel.getTongQuan(ksMa, boLoc),
    ]);

    return {
      items: rows.map((row) => toDongItem(row, homNay, bayGio)),
      meta: {
        ...buildMeta(boLoc, total),
        ngay,
        gio_server: bayGio.toISOString(),
        tong_quan: tongQuan,
      },
    };
  },

  /**
   * Nhận **nhiều lượt** của nhiều dòng dịch vụ thuộc **một đơn** (`DVCI-07`).
   * Mọi bước kiểm và ghi trong cùng transaction: một dòng lỗi ⇒ không ghi gì.
   *
   * Điều kiện (`DVCI-03`, `DVCI-06`): đơn đã thanh toán, chưa huỷ/hoàn tiền; dòng thuộc đơn;
   * `ngay` = **đúng ngày server**; giờ server nằm trong `[giờ bắt đầu, giờ kết thúc)` của dịch
   * vụ; `soLuong` ≤ số lượt còn lại. Sai ⇒ `409` (không có ghi đè).
   *
   * @param {string} ksMa
   * @param {string} hdksMa
   * @param {{dong:Array<{dvksMa:string, ngay:string, soLuong:number}>, ghiChu:string|null}} body
   */
  checkin: async (ksMa, hdksMa, body) => {
    await ThanhToanService.quetDonQuaHan();

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const don = await CheckinKSModel.khoaDon(client, hdksMa);
      kiemTraDon(don, ksMa, hdksMa);

      const dongRows = await CheckinDvksModel.getDongCuaDon(client, hdksMa, body.dong);
      const theoKhoa = new Map(dongRows.map((row) => [`${row.dvks_ma}|${row.ngay}`, row]));

      const thieu = body.dong.filter(
        (item) => !theoKhoa.has(`${item.dvksMa}|${item.ngay}`)
      );
      if (thieu.length) {
        throw AppError.validation(
          thieu.map((item) => ({
            field: 'dong',
            message: `Dòng dịch vụ ${item.dvksMa} ngày ${formatVnDate(
              item.ngay
            )} không thuộc đơn này`,
          })),
          'Dòng dịch vụ không thuộc đơn này'
        );
      }

      const ngayHomNay = formatDateOnly(new Date());
      const bayGio = new Date();

      for (const item of body.dong) {
        const dong = theoKhoa.get(`${item.dvksMa}|${item.ngay}`);

        // DVCI-06: chỉ nhận đúng ngày và đúng khung giờ phục vụ của dịch vụ.
        if (item.ngay !== ngayHomNay) {
          throw new AppError(
            'CONFLICT',
            409,
            `${dong.dvks_ten} ngày ${formatVnDate(item.ngay)}: chỉ nhận đúng ngày`
          );
        }
        if (bayGio < dong.bat_dau) {
          throw new AppError(
            'CONFLICT',
            409,
            `${dong.dvks_ten}: chưa tới giờ phục vụ (từ ${moTaMocGio(dong.bat_dau)})`
          );
        }
        if (bayGio >= dong.ket_thuc) {
          throw new AppError(
            'CONFLICT',
            409,
            `${dong.dvks_ten}: đã quá giờ phục vụ (đến ${moTaMocGio(dong.ket_thuc)})`
          );
        }

        const conLai = soLuotConLai(dong.so_luot, dong.da_dung);
        if (item.soLuong > conLai) {
          throw new AppError(
            'CONFLICT',
            409,
            `${dong.dvks_ten}: chỉ còn ${conLai} lượt chưa dùng`
          );
        }
      }

      const daNhan = [];
      for (const item of body.dong) {
        const dong = theoKhoa.get(`${item.dvksMa}|${item.ngay}`);
        const daDungSet = new Set(
          await CheckinDvksModel.getDonViDaDung(client, {
            hdksMa,
            dvksMa: item.dvksMa,
            ngay: item.ngay,
          })
        );

        // Chọn các số thứ tự lượt còn trống nhỏ nhất (huỷ lượt giữa vẫn tái dùng được số).
        const donVi = [];
        let so = 1;
        while (donVi.length < item.soLuong) {
          if (!daDungSet.has(so)) donVi.push(so);
          so += 1;
        }

        const inserted = [];
        for (const vi of donVi) {
          const row = await CheckinDvksModel.insertLuot(client, {
            hdksMa,
            dvksMa: item.dvksMa,
            ngay: item.ngay,
            donVi: vi,
            ghiChu: body.ghiChu,
            ksMa,
          });
          inserted.push({ don_vi: Number(row.cdv_donvi), luc: row.cdv_luc });
        }

        const daDung = Number(dong.da_dung) + inserted.length;
        daNhan.push({
          dvks_ma: item.dvksMa,
          dvks_ten: dong.dvks_ten,
          ngay: item.ngay,
          so_luong: inserted.length,
          don_vi: inserted.map((row) => row.don_vi),
          luc: inserted[0]?.luc ?? null,
          ghi_chu: body.ghiChu,
          da_dung: daDung,
          con_lai: soLuotConLai(dong.so_luot, daDung),
        });
      }

      await client.query('COMMIT');
      return { hdks_ma: hdksMa, checkin: daNhan };
    } catch (error) {
      await client.query('ROLLBACK');
      // Hai lễ tân cùng bấm: PK 4 cột chặn lượt trùng ⇒ báo 409 thay vì 500.
      if (error?.code === '23505') {
        throw new AppError(
          'CONFLICT',
          409,
          'Lượt dịch vụ vừa được người khác nhận, tải lại danh sách rồi thử lại'
        );
      }
      throw error;
    } finally {
      client.release();
    }
  },

  /**
   * Huỷ **một lượt** đã nhận nhầm (`DVCI-09`): xoá cứng dòng `checkin_dvks`.
   * Chỉ huỷ được lượt có `cdv_ngay` = **hôm nay** (giờ server) của đơn còn hiệu lực;
   * không phụ thuộc khung giờ phục vụ để còn sửa được sai sót sau giờ đóng cửa.
   *
   * @param {string} ksMa
   * @param {string} hdksMa
   * @param {{dvksMa:string, ngay:string, donVi:number}} params
   */
  huyCheckin: async (ksMa, hdksMa, { dvksMa, ngay, donVi }) => {
    await ThanhToanService.quetDonQuaHan();

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const don = await CheckinKSModel.khoaDon(client, hdksMa);
      kiemTraDon(don, ksMa, hdksMa);

      const homNay = formatDateOnly(new Date());
      if (ngay !== homNay) {
        throw new AppError('CONFLICT', 409, 'Chỉ huỷ được lượt nhận trong cùng ngày');
      }

      const soLuot = await CheckinDvksModel.getSoLuot(client, { hdksMa, dvksMa, ngay });
      if (soLuot === null) throw AppError.notFound('Không tìm thấy dòng dịch vụ của đơn');

      const xoa = await CheckinDvksModel.xoaLuot(client, {
        hdksMa,
        dvksMa,
        ngay,
        donVi,
        ksMa,
      });
      if (!xoa) throw AppError.notFound('Không tìm thấy lượt đã nhận');

      const daDung = await CheckinDvksModel.demLuot(client, { hdksMa, dvksMa, ngay });
      await client.query('COMMIT');

      return {
        hdks_ma: hdksMa,
        dvks_ma: dvksMa,
        ngay,
        don_vi: donVi,
        so_luot: soLuot,
        da_dung: daDung,
        con_lai: soLuotConLai(soLuot, daDung),
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
};

module.exports = CheckinDvksService;
