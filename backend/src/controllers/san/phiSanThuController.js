// src/controllers/san/phiSanThuController.js
const PhiSanThuService = require('../../services/san/phiSanThuService');
const { ok, paginated } = require('../../shared/http/respond');

/**
 * Sổ thu phí sàn của sàn đang đăng nhập (UC-ADM-PHISAN-01).
 *
 * `stmdtl_ma` lấy từ token (`req.auth.id` — middleware đã chặn role `admin`); không
 * nhận từ body/query (SEC-10). Controller không đọc/ghi CSDL (BE-CT-01).
 */
const PhiSanThuController = {
  /** GET /api/phi-san */
  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await PhiSanThuService.getPage(
        req.auth.id,
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/phi-san/tong-hop */
  getTongHop: async (req, res, next) => {
    try {
      return ok(res, await PhiSanThuService.getTongHop(req.auth.id));
    } catch (error) {
      return next(error);
    }
  },

  /**
   * POST /api/phi-san/chot — lập phiếu cho mọi khách sạn đang có đơn **đến hạn**.
   * Không nhận kỳ: hạn nằm trên từng đơn (`PHISAN-01`).
   */
  chotDenHan: async (req, res, next) => {
    try {
      PhiSanThuService.damBaoSanGoc(req.auth.id);
      const data = await PhiSanThuService.lapPhieuDenHan();
      return ok(
        res,
        data,
        data.tao_moi
          ? `Đã lập ${data.tao_moi} phiếu thu phí sàn`
          : 'Chưa có khách sạn nào có đơn đến hạn trả phí sàn'
      );
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/phi-san/:ttpsMa */
  getChiTiet: async (req, res, next) => {
    try {
      return ok(res, await PhiSanThuService.getChiTiet(req.auth.id, req.params.ttpsMa));
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/phi-san/:ttpsMa/don */
  getDonCuaPhieu: async (req, res, next) => {
    try {
      const { items, meta } = await PhiSanThuService.getDonCuaPhieu(
        req.auth.id,
        req.params.ttpsMa,
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = PhiSanThuController;
