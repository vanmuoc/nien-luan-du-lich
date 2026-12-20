// src/services/khachhang/thanhToanService.js
const db = require('../../config/db');
const ThanhToanModel = require('../../models/shared/thanhToanModel');
const LanThanhToanModel = require('../../models/shared/lanThanhToanModel');
const TaiKhoanNhanTienModel = require('../../models/khachsan/taiKhoanNhanTienModel');
const { AppError } = require('../../shared/errors/AppError');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { buildQrUrl } = require('../../shared/utils/vietqr');
const { toNumber } = require('../../shared/utils/donDatPhong');
const {
  GIU_CHO_PHUT,
  PTTT_CHUYEN_KHOAN,
  TTD_DA_HUY,
  TT_CHUA_THANH_TOAN,
  TT_DA_THANH_TOAN,
  TT_HOAN_TIEN,
  LTT_DANG_GIU,
  LTT_DA_THANH_TOAN,
  LTT_DA_HUY,
  LTT_HET_HAN,
  LTT_TRA_TRE,
  LTT_DA_HOAN_TIEN,
  LTT_BO_QUA,
} = require('../../shared/constants/thanhToan');

/**
 * Khách tạo giao dịch QR và theo dõi trạng thái thanh toán
 * (UC-KH-THANHTOAN-01, §7.21 `TT-01..TT-14`).
 *
 * Hai quyết định nghiệp vụ đã chốt (18/12/2026):
 * - Tiền vào **tài khoản của khách sạn**, không qua sàn.
 * - Đơn tạm chỉ giữ tồn **2 phút**; đóng hộp thoại QR hoặc hết hạn mà chưa có tiền ⇒
 *   **xoá cứng** đơn, phòng trở lại bình thường. Không có tiến trình nền: sweep "lazy"
 *   mỗi lần đọc danh sách/chi tiết/tạo QR (`TT-05`).
 */

const PREFIX_THANH_TOAN = 'TT';
const PAD_THANH_TOAN = 8; // lan_thanh_toan.ltt_ma varchar(10) ⇒ "TT" + 8 chữ số
const TOI_DA_MOI_LAN_QUET = 50;

/** Trạng thái sổ ⇒ trạng thái giao dịch mà FE đang dùng (`CHO_THANH_TOAN`/`DA_THANH_TOAN`). */
const TRANG_THAI_GIAO_DICH = {
  [LTT_DANG_GIU]: 'CHO_THANH_TOAN',
  [LTT_DA_THANH_TOAN]: 'DA_THANH_TOAN',
  [LTT_DA_HUY]: 'HUY',
  [LTT_HET_HAN]: 'HET_HAN',
  [LTT_TRA_TRE]: 'TRA_TRE',
  [LTT_DA_HOAN_TIEN]: 'DA_HOAN_TIEN',
  [LTT_BO_QUA]: 'BO_QUA',
};

/** Tóm tắt đơn lúc giữ chỗ để lưu `ltt_mota` (đơn có thể bị xoá trước khi khách sạn đọc). */
function moTaGiuCho(tomTat) {
  if (!tomTat || !tomTat.so_phong) return null;

  const phan = [];
  const soDem = Number(tomTat.so_dem) || 0;
  if (soDem > 0) phan.push(`${soDem} đêm`);
  if (tomTat.tu_ngay) {
    phan.push(
      tomTat.tu_ngay === tomTat.den_ngay
        ? tomTat.tu_ngay
        : `${tomTat.tu_ngay}–${tomTat.den_ngay}`
    );
  }
  if (tomTat.ten_phong) phan.push(`${tomTat.ten_phong} ×${tomTat.so_phong}`);

  return phan.join(' · ').slice(0, 200) || null;
}

/** Dòng sổ ⇒ payload FE (kèm link ảnh QR dựng từ số tiền/nội dung của server). */
function toPayload(row) {
  if (!row) return null;

  const soTien = toNumber(row.ltt_sotien) ?? 0;

  return {
    tt_ma: row.ltt_ma,
    hdks_ma: row.hdks_ma,
    so_tien: soTien,
    noi_dung: row.ltt_noidung,
    trang_thai: TRANG_THAI_GIAO_DICH[row.ltt_trangthai] || row.ltt_trangthai,
    het_han_luc: row.ltt_han,
    thoi_diem_tt: row.ltt_thoidiemtt,
    ma_giao_dich: row.ltt_sepay_id === null || row.ltt_sepay_id === undefined
      ? null
      : String(row.ltt_sepay_id),
    ngan_hang: {
      ma: row.ltt_nhg_ma,
      ten: row.nhg_ten ?? null,
      bin: row.nhg_bin ?? null,
    },
    so_tai_khoan: row.ltt_sotaikhoan,
    chu_tai_khoan: row.ttnt_ks_chutaikhoan ?? null,
    qr_url: buildQrUrl({
      bankBin: row.nhg_bin,
      accountNumber: row.ltt_sotaikhoan,
      amount: soTien,
      addInfo: row.ltt_noidung,
      accountName: row.ttnt_ks_chutaikhoan,
    }),
  };
}

const ThanhToanService = {
  /**
   * Dọn các phiên giữ chỗ đã quá hạn: xoá cứng đơn tạm + hoàn tồn + sổ `HET_HAN` (`TT-05`).
   *
   * Quét theo **sổ** (`lan_thanh_toan`) rồi mới khoá đơn — cùng thứ tự khoá với webhook
   * (`sổ → đơn`) nên hai luồng không deadlock; `FOR UPDATE SKIP LOCKED` bảo đảm nhiều
   * request đồng thời không hoàn tồn hai lần.
   *
   * @returns {Promise<number>} số dòng sổ đã đóng
   */
  huyDonQuaHan: async (limit = TOI_DA_MOI_LAN_QUET) => {
    const client = await db.connect();
    let soDong = 0;

    try {
      await client.query('BEGIN');

      const dsSo = await LanThanhToanModel.quetQuaHan(client, limit);

      for (const so of dsSo) {
        if (so.hdks_ma) {
          const don = await ThanhToanModel.khoaDonTheoMa(client, so.hdks_ma);

          if (!don) {
            // Đơn đã bị xoá ở luồng khác (huỷ tay) ⇒ chỉ đóng dòng sổ còn treo.
          } else if (don.hdks_trangthai_tt !== TT_CHUA_THANH_TOAN) {
            // Đã có tiền (webhook thắng): không xoá, để webhook tự đặt trạng thái sổ.
            continue;
          } else {
            await ThanhToanModel.hoanTonPhong(client, so.hdks_ma);
            await ThanhToanModel.hoanTonDichVu(client, so.hdks_ma);
            await ThanhToanModel.xoaDonTam(client, so.hdks_ma);
          }
        }

        await LanThanhToanModel.danhDau(client, { lttMa: so.ltt_ma, trangThai: LTT_HET_HAN });
      }

      await client.query('COMMIT');
      soDong = dsSo.length;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    return soDong;
  },

  /**
   * Quét quá hạn cho các luồng chỉ đọc: lỗi **không** được làm hỏng trang danh sách.
   *
   * Gồm hai việc độc lập, mỗi việc bắt lỗi riêng:
   * 1. Dọn đơn tạm quá hạn giữ chỗ (`TT-05`).
   * 2. Ghi `TTD03 Hoàn thành` cho đơn đã qua ngày sử dụng (`DH-04`) — nhờ vậy trang danh sách
   *    khách/khách sạn không còn đơn cũ nằm mãi ở "Đã đặt".
   *
   * @returns {Promise<void>}
   */
  quetDonQuaHan: async () => {
    try {
      await ThanhToanService.huyDonQuaHan();
    } catch (error) {
      console.warn('[QUÉT QUÁ HẠN]', error?.code || '', error?.message || error);
    }

    try {
      await ThanhToanModel.danhDauHoanThanhQuaNgay();
    } catch (error) {
      console.warn('[QUÉT HOÀN THÀNH]', error?.code || '', error?.message || error);
    }
  },

  /**
   * Khách chủ động huỷ giữ chỗ (đóng hộp thoại QR — `TT-04`): hoàn tồn phòng/dịch vụ,
   * xoá **cứng** đơn tạm, sổ `DA_HUY` — tất cả trong **một** transaction.
   *
   * Idempotent: đơn đã bị xoá (bấm hai lần, mất mạng, hoặc sweep vừa dọn) mà sổ đã
   * `DA_HUY`/`HET_HAN` thì vẫn trả `200 { da_huy: true }`.
   *
   * @param {string} khMa `req.auth.id`
   * @param {string} hdksMa mã đơn trên URL
   */
  huyDonCuaKhach: async (khMa, hdksMa) => {
    const client = await db.connect();

    try {
      await client.query('BEGIN');

      // Đọc trước **không khoá** để biết đơn có thuộc khách không (tránh chiếm khoá của
      // đơn người khác rồi mới trả 404).
      const donTruoc = await ThanhToanModel.getDonCuaKhach(hdksMa, khMa, client);

      if (!donTruoc) {
        // Đơn còn tồn tại nhưng thuộc khách khác ⇒ `404` như trước, không lộ mã đơn.
        if (await ThanhToanModel.tonTaiDon(hdksMa, client)) {
          throw AppError.notFound('Không tìm thấy đơn');
        }
        const so = await LanThanhToanModel.getMoiNhatCuaDon(hdksMa, client);
        if (so && (so.ltt_trangthai === LTT_DA_HUY || so.ltt_trangthai === LTT_HET_HAN)) {
          await client.query('COMMIT');
          return { hdks_ma: hdksMa, da_huy: true };
        }
        throw AppError.notFound('Không tìm thấy đơn');
      }

      // Khoá **sổ trước, đơn sau** — cùng thứ tự với sweep và webhook (`TT-05`).
      await LanThanhToanModel.khoaTheoDon(client, hdksMa);

      const don = await ThanhToanModel.khoaDonCuaKhach(client, hdksMa, khMa, GIU_CHO_PHUT);

      if (!don) {
        // Sweep/xoá khác vừa dọn đơn trong lúc chờ khoá ⇒ vẫn coi là đã huỷ.
        const so = await LanThanhToanModel.getMoiNhatCuaDon(hdksMa, client);
        if (so && (so.ltt_trangthai === LTT_DA_HUY || so.ltt_trangthai === LTT_HET_HAN)) {
          await client.query('COMMIT');
          return { hdks_ma: hdksMa, da_huy: true };
        }
        throw AppError.notFound('Không tìm thấy đơn');
      }

      if (don.hdks_trangthai_tt === TT_DA_THANH_TOAN) {
        throw new AppError('CONFLICT', 409, 'Đơn đã thanh toán, không thể huỷ');
      }
      if (don.hdks_trangthai_tt === TT_HOAN_TIEN) {
        throw new AppError('CONFLICT', 409, 'Đơn đã được hoàn tiền, không thể huỷ');
      }
      if (don.ttd_ma === TTD_DA_HUY) {
        await client.query('COMMIT');
        return { hdks_ma: hdksMa, da_huy: true };
      }

      await ThanhToanModel.hoanTonPhong(client, hdksMa);
      await ThanhToanModel.hoanTonDichVu(client, hdksMa);
      await LanThanhToanModel.danhDauTheoDon(client, {
        hdksMa,
        trangThai: LTT_DA_HUY,
      });
      await ThanhToanModel.xoaDonTam(client, hdksMa);

      await client.query('COMMIT');
      return { hdks_ma: hdksMa, da_huy: true };
    } catch (error) {
      await client.query('ROLLBACK');

      // `yeucauxulysuco_ks` là FK `RESTRICT` duy nhất của `hoadonkhachsan`: đơn đã phát
      // sinh phiếu sự cố thì không xoá cứng được (`E15`).
      if (error?.code === '23503') {
        throw new AppError(
          'CONFLICT',
          409,
          'Đơn đã phát sinh dữ liệu liên quan, không thể huỷ'
        );
      }
      throw error;
    } finally {
      client.release();
    }
  },

  /**
   * Tạo (hoặc trả lại) giao dịch QR cho đơn của khách đang đăng nhập.
   *
   * Idempotent: đơn còn dòng sổ `DANG_GIU` chưa hết hạn thì trả lại đúng mã đó — khách
   * bấm lại không sinh thêm mã, không đổi nội dung, **không** đẩy hạn (`A1`, `A5`).
   *
   * @param {string} khMa `req.auth.id`
   * @param {string} hdksMa mã đơn trên URL
   */
  taoThanhToan: async (khMa, hdksMa) => {
    await ThanhToanService.quetDonQuaHan();

    const client = await db.connect();

    try {
      await client.query('BEGIN');

      const don = await ThanhToanModel.khoaDonCuaKhach(client, hdksMa, khMa, GIU_CHO_PHUT);
      if (!don) throw AppError.notFound('Không tìm thấy đơn');

      if (don.ttd_ma === TTD_DA_HUY) {
        throw new AppError('CONFLICT', 409, 'Đơn đã huỷ, không thể thanh toán');
      }
      if (don.hdks_trangthai_tt === TT_DA_THANH_TOAN) {
        throw new AppError('CONFLICT', 409, 'Đơn đã được thanh toán');
      }
      if (don.hdks_trangthai_tt === TT_HOAN_TIEN) {
        throw new AppError('CONFLICT', 409, 'Đơn đã được hoàn tiền');
      }
      if (don.qua_han) {
        throw new AppError('CONFLICT', 409, 'Đơn đã quá hạn giữ chỗ, vui lòng đặt lại');
      }

      const cu = await LanThanhToanModel.getDangGiuCuaDon(client, hdksMa);
      if (cu) {
        await client.query('COMMIT');
        return toPayload(cu);
      }

      const taiKhoan = await TaiKhoanNhanTienModel.getMacDinh(don.ks_ma, client);
      if (!taiKhoan) {
        throw new AppError(
          'CONFLICT',
          409,
          'Khách sạn chưa cấu hình tài khoản nhận tiền. Vui lòng liên hệ khách sạn.'
        );
      }
      if (!taiKhoan.nhg_bin) {
        throw new AppError(
          'CONFLICT',
          409,
          'Ngân hàng nhận tiền chưa có mã BIN nên chưa tạo được QR. Vui lòng liên hệ khách sạn.'
        );
      }

      // Mã TT sinh từ **sổ** (không tái sử dụng), không từ `thanhtoan_hdks` (`TT-01`).
      const lttMa = await nextCodeWithLock(
        client,
        PREFIX_THANH_TOAN,
        'lan_thanh_toan',
        'ltt_ma',
        PAD_THANH_TOAN
      );

      const noiDung = `${lttMa} ${hdksMa}`;
      const tomTat = await LanThanhToanModel.getTomTatDon(client, hdksMa);

      const so = await LanThanhToanModel.taoSo(client, {
        ltt_ma: lttMa,
        ks_ma: don.ks_ma,
        ltt_nhg_ma: taiKhoan.nhg_ma,
        ltt_sotaikhoan: taiKhoan.ttnt_ks_sotaikhoan,
        hdks_ma: hdksMa,
        ltt_sotien: don.so_tien,
        ltt_noidung: noiDung,
        ltt_tenkhach: don.hdks_tenkhach,
        ltt_sdt: don.hdks_sdt,
        ltt_mota: moTaGiuCho(tomTat),
        ltt_han: don.hdks_hanthanhtoan,
        giuChoPhut: GIU_CHO_PHUT,
      });

      await ThanhToanModel.dongBoHanDon(client, { hdksMa, lttHan: so.ltt_han });

      await ThanhToanModel.insert(client, {
        tt_ma: lttMa,
        hdks_ma: hdksMa,
        ks_ma: don.ks_ma,
        tt_nhg_ma: taiKhoan.nhg_ma,
        tt_sotaikhoan: taiKhoan.ttnt_ks_sotaikhoan,
        tt_pttt_ma: PTTT_CHUYEN_KHOAN,
        tt_noidung: noiDung,
        tt_hethanluc: so.ltt_han,
      });

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    return ThanhToanService.getThanhToanCuaDon(hdksMa);
  },

  /**
   * Trạng thái thanh toán hiện tại của một đơn (FE hỏi lại mỗi 5 giây).
   * Không tạo giao dịch mới.
   */
  getThanhToanCuaDon: async (hdksMa) => {
    const so = await LanThanhToanModel.getMoiNhatCuaDon(hdksMa);
    return so ? toPayload(so) : null;
  },

  /**
   * Chi tiết trạng thái thanh toán cho **chính** khách sở hữu đơn.
   * Đơn tạm vẫn xem được trong 2 phút giữ chỗ (`TT-03`); sau khi bị xoá ⇒ `404`.
   */
  getTrangThaiCuaKhach: async (khMa, hdksMa) => {
    await ThanhToanService.quetDonQuaHan();

    const don = await ThanhToanModel.getDonCuaKhach(hdksMa, khMa);
    if (!don) throw AppError.notFound('Không tìm thấy đơn');

    return {
      hdks_ma: don.hdks_ma,
      trang_thai_tt: don.hdks_trangthai_tt,
      han_thanh_toan: don.hdks_hanthanhtoan,
      ttd_ma: don.ttd_ma ?? null,
      ttd_ten: don.ttd_ten ?? null,
      thanh_toan: await ThanhToanService.getThanhToanCuaDon(hdksMa),
    };
  },
};

module.exports = ThanhToanService;
