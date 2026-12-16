// src/services/khachhang/thanhToanService.js
const db = require('../../config/db');
const ThanhToanModel = require('../../models/shared/thanhToanModel');
const TaiKhoanNhanTienModel = require('../../models/khachsan/taiKhoanNhanTienModel');
const { AppError } = require('../../shared/errors/AppError');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { buildQrUrl } = require('../../shared/utils/vietqr');
const { toNumber } = require('../../shared/utils/donDatPhong');
const {
  GIU_CHO_PHUT,
  PTTT_CHUYEN_KHOAN,
  TTD_DA_HUY,
  TT_DA_THANH_TOAN,
  TT_HOAN_TIEN,
} = require('../../shared/constants/thanhToan');

/**
 * Khách tạo giao dịch QR và theo dõi trạng thái thanh toán (UC-KH-THANHTOAN-01).
 *
 * Hai quyết định nghiệp vụ đã chốt:
 * - Tiền vào **tài khoản của khách sạn**, không qua sàn.
 * - Đơn chưa thanh toán chỉ giữ tồn **15 phút**: quá hạn ⇒ tự huỷ + hoàn tồn
 *   (quét "lazy" mỗi lần đọc danh sách/chi tiết/tạo QR, không thêm `node-cron`).
 */

const PREFIX_THANH_TOAN = 'TT';
const PAD_THANH_TOAN = 8; // thanhtoan_hdks.tt_ma varchar(10) ⇒ "TT" + 8 chữ số
const TOI_DA_MOI_LAN_QUET = 20;

/** Row giao dịch ⇒ payload FE (kèm link ảnh QR dựng từ số tiền/nội dung của server). */
function toPayload(row) {
  const soTien = toNumber(row.tt_sotien) ?? 0;

  return {
    tt_ma: row.tt_ma,
    hdks_ma: row.hdks_ma,
    so_tien: soTien,
    noi_dung: row.tt_noidung,
    trang_thai: row.tt_trangthai,
    het_han_luc: row.tt_hethanluc,
    thoi_diem_tt: row.tt_thoidiemtt,
    ma_giao_dich: row.tt_ma_giaodich,
    ngan_hang: {
      ma: row.tt_nhg_ma,
      ten: row.nhg_ten ?? null,
      bin: row.nhg_bin ?? null,
    },
    so_tai_khoan: row.tt_sotaikhoan,
    chu_tai_khoan: row.ttnt_ks_chutaikhoan ?? null,
    qr_url: buildQrUrl({
      bankBin: row.nhg_bin,
      accountNumber: row.tt_sotaikhoan,
      amount: soTien,
      addInfo: row.tt_noidung,
      accountName: row.ttnt_ks_chutaikhoan,
    }),
  };
}

const ThanhToanService = {
  /**
   * Huỷ các đơn chưa thanh toán đã quá hạn giữ chỗ và hoàn tồn.
   *
   * Gọi ở đầu mọi luồng đọc đơn của khách/khách sạn. `FOR UPDATE SKIP LOCKED` bảo đảm
   * nhiều request đồng thời không hoàn tồn hai lần.
   *
   * @returns {Promise<number>} số đơn đã huỷ
   */
  huyDonQuaHan: async (limit = TOI_DA_MOI_LAN_QUET) => {
    const client = await db.connect();
    let soDon = 0;

    try {
      await client.query('BEGIN');

      const dsDon = await ThanhToanModel.layDonQuaHan(client, limit);
      for (const hdksMa of dsDon) {
        await ThanhToanModel.hoanTonPhong(client, hdksMa);
        await ThanhToanModel.hoanTonDichVu(client, hdksMa);
        await ThanhToanModel.danhDauHetHan(client, hdksMa);
        await ThanhToanModel.ghiHuyDon(client, {
          hdksMa,
          ghiChu: `Quá hạn thanh toán ${GIU_CHO_PHUT} phút`,
        });
      }

      await client.query('COMMIT');
      soDon = dsDon.length;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    return soDon;
  },

  /**
   * Quét quá hạn cho các luồng chỉ đọc: lỗi **không** được làm hỏng trang danh sách.
   * @returns {Promise<void>}
   */
  quetDonQuaHan: async () => {
    try {
      await ThanhToanService.huyDonQuaHan();
    } catch (error) {
      console.warn('[QUÉT QUÁ HẠN]', error?.code || '', error?.message || error);
    }
  },

  /**
   * Khách chủ động huỷ đơn **chưa thanh toán** (chốt 16/12/2026: đóng mã QR = huỷ đơn).
   *
   * Hoàn tồn phòng/dịch vụ, đánh dấu giao dịch QR còn treo là `HUY`, ghi `TTD02` — tất cả
   * trong **một** transaction. Đơn đã huỷ trước đó thì trả về bình thường (idempotent) để
   * bấm "Huỷ đơn" hai lần không báo lỗi.
   *
   * @param {string} khMa `req.auth.id`
   * @param {string} hdksMa mã đơn trên URL
   */
  huyDonCuaKhach: async (khMa, hdksMa) => {
    const client = await db.connect();

    try {
      await client.query('BEGIN');

      const don = await ThanhToanModel.khoaDonCuaKhach(client, hdksMa, khMa, GIU_CHO_PHUT);
      if (!don) throw AppError.notFound('Không tìm thấy đơn');

      if (don.ttd_ma === TTD_DA_HUY) {
        await client.query('COMMIT');
        return { hdks_ma: hdksMa, da_huy: true };
      }
      if (don.hdks_trangthai_tt === TT_DA_THANH_TOAN) {
        throw new AppError('CONFLICT', 409, 'Đơn đã thanh toán, không thể huỷ');
      }
      if (don.hdks_trangthai_tt === TT_HOAN_TIEN) {
        throw new AppError('CONFLICT', 409, 'Đơn đã được hoàn tiền, không thể huỷ');
      }

      await ThanhToanModel.hoanTonPhong(client, hdksMa);
      await ThanhToanModel.hoanTonDichVu(client, hdksMa);
      await ThanhToanModel.danhDauHuyGiaoDich(client, hdksMa);
      await ThanhToanModel.ghiHuyDon(client, {
        hdksMa,
        ghiChu: 'Khách đóng mã QR khi chưa thanh toán',
      });

      await client.query('COMMIT');
      return { hdks_ma: hdksMa, da_huy: true };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /**
   * Tạo (hoặc trả lại) giao dịch QR cho đơn của khách đang đăng nhập.
   *
   * Idempotent: đơn còn giao dịch `CHO_THANH_TOAN` chưa hết hạn thì trả lại giao dịch đó —
   * khách bấm lại không sinh thêm mã, không lệch nội dung chuyển khoản.
   *
   * @param {string} khMa `req.auth.id`
   * @param {string} hdksMa mã đơn trên URL
   */
  taoThanhToan: async (khMa, hdksMa) => {
    await ThanhToanService.quetDonQuaHan();

    const client = await db.connect();
    let ttMa = null;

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

      const cu = await ThanhToanModel.getChoThanhToan(hdksMa, client);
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

      ttMa = await nextCodeWithLock(client, PREFIX_THANH_TOAN, 'thanhtoan_hdks', 'tt_ma', PAD_THANH_TOAN);

      await ThanhToanModel.insert(client, {
        tt_ma: ttMa,
        hdks_ma: hdksMa,
        ks_ma: don.ks_ma,
        tt_nhg_ma: taiKhoan.nhg_ma,
        tt_sotaikhoan: taiKhoan.ttnt_ks_sotaikhoan,
        tt_pttt_ma: PTTT_CHUYEN_KHOAN,
        tt_noidung: `${ttMa} ${hdksMa}`,
        giuChoPhut: GIU_CHO_PHUT,
      });
      await ThanhToanModel.dongBoHanDon(client, { hdksMa, ttMa });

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
    const thanhToan = await ThanhToanModel.getMoiNhatCuaDon(hdksMa);
    return thanhToan ? toPayload(thanhToan) : null;
  },

  /** Chi tiết trạng thái thanh toán cho **chính** khách sở hữu đơn. */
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
