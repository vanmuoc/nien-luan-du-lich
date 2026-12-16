// src/controllers/khachsan/phiSanKhachSanController.js
const PhiSanKhachSanService = require('../../services/khachsan/phiSanKhachSanService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, paginated } = require('../../shared/http/respond');

/**
 * Khách sạn xem phiếu thu phí sàn + QR trả phí (UC-KS-PHISAN-01).
 * `ks_ma` luôn lấy từ token (`getHotelId`) — SEC-10.
 */
const PhiSanKhachSanController = {
  /** GET /api/phi-san-ks */
  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await PhiSanKhachSanService.getPage(
        getHotelId(req),
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/phi-san-ks/tong-hop */
  getTongHop: async (req, res, next) => {
    try {
      return ok(res, await PhiSanKhachSanService.getTongHop(getHotelId(req)));
    } catch (error) {
      return next(error);
    }
  },

  /**
   * POST /api/phi-san-ks/lap-phieu — "Trả ngay": lập phiếu gom mọi đơn chưa trả
   * dù chưa đến hạn; đã có phiếu mở thì trả lại phiếu đó.
   */
  lapPhieuNgay: async (req, res, next) => {
    try {
      const data = await PhiSanKhachSanService.lapPhieuNgay(getHotelId(req));
      return ok(
        res,
        data,
        data.da_co
          ? 'Bạn đang có phiếu chưa thanh toán — mở phiếu đó để quét QR'
          : data.tao_moi
            ? 'Đã lập phiếu phí sàn'
            : 'Chưa có đơn nào cần lập phiếu phí sàn'
      );
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/phi-san-ks/:ttpsMa */
  getChiTiet: async (req, res, next) => {
    try {
      return ok(
        res,
        await PhiSanKhachSanService.getChiTiet(getHotelId(req), req.params.ttpsMa)
      );
    } catch (error) {
      return next(error);
    }
  },

  /**
   * POST /api/phi-san-ks/:ttpsMa/ma-moi — "Tạo mã mới": gia hạn mã QR thêm 15 phút
   * (`PHISAN-13`); số tiền, nội dung chuyển khoản và hạn trả giữ nguyên.
   */
  taoMaMoi: async (req, res, next) => {
    try {
      const data = await PhiSanKhachSanService.taoMaMoi(getHotelId(req), req.params.ttpsMa);
      return ok(res, data, 'Đã tạo mã QR mới — mã có hiệu lực 15 phút');
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/phi-san-ks/:ttpsMa/don */
  getDonCuaPhieu: async (req, res, next) => {
    try {
      const { items, meta } = await PhiSanKhachSanService.getDonCuaPhieu(
        getHotelId(req),
        req.params.ttpsMa,
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = PhiSanKhachSanController;
