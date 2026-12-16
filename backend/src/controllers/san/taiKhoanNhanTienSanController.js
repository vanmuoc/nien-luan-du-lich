// src/controllers/san/taiKhoanNhanTienSanController.js
const TaiKhoanNhanTienSanService = require('../../services/san/taiKhoanNhanTienSanService');
const { getBaseUrl } = require('../../shared/http/baseUrl');
const { ok, created, paginated, noContent } = require('../../shared/http/respond');

/**
 * Sàn cấu hình tài khoản ngân hàng **nhận phí sàn** + webhook SePay
 * (UC-ADM-PHISAN-01). `stmdtl_ma` lấy từ token admin (SEC-10).
 */
const TaiKhoanNhanTienSanController = {
  /** GET /api/tai-khoan-nhan-tien-san */
  getPage: async (req, res, next) => {
    try {
      const { items, meta } = await TaiKhoanNhanTienSanService.getPage(
        req.auth.id,
        req.validatedQuery,
        getBaseUrl(req)
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/tai-khoan-nhan-tien-san/:nhgMa */
  getById: async (req, res, next) => {
    try {
      return ok(
        res,
        await TaiKhoanNhanTienSanService.getByNganHang(
          req.auth.id,
          req.params.nhgMa,
          getBaseUrl(req)
        )
      );
    } catch (error) {
      return next(error);
    }
  },

  /** POST /api/tai-khoan-nhan-tien-san */
  create: async (req, res, next) => {
    try {
      const data = await TaiKhoanNhanTienSanService.create(
        req.auth.id,
        req.body,
        getBaseUrl(req)
      );
      return created(res, data, 'Đã thêm tài khoản nhận phí sàn');
    } catch (error) {
      return next(error);
    }
  },

  /** PUT /api/tai-khoan-nhan-tien-san/:nhgMa */
  update: async (req, res, next) => {
    try {
      return ok(
        res,
        await TaiKhoanNhanTienSanService.update(
          req.auth.id,
          req.params.nhgMa,
          req.body,
          getBaseUrl(req)
        ),
        'Đã lưu tài khoản nhận phí sàn'
      );
    } catch (error) {
      return next(error);
    }
  },

  /** PUT /api/tai-khoan-nhan-tien-san/:nhgMa/mac-dinh */
  datMacDinh: async (req, res, next) => {
    try {
      return ok(
        res,
        await TaiKhoanNhanTienSanService.datMacDinh(
          req.auth.id,
          req.params.nhgMa,
          getBaseUrl(req)
        ),
        'Đã đặt làm tài khoản nhận phí mặc định'
      );
    } catch (error) {
      return next(error);
    }
  },

  /** PUT /api/tai-khoan-nhan-tien-san/:nhgMa/secret — lưu secret dán từ SePay */
  luuSecret: async (req, res, next) => {
    try {
      return ok(
        res,
        await TaiKhoanNhanTienSanService.luuSecret(
          req.auth.id,
          req.params.nhgMa,
          req.body.secret,
          getBaseUrl(req)
        ),
        'Đã lưu webhook secret — hãy kiểm tra bằng “Gửi thử” trên my.sepay.vn'
      );
    } catch (error) {
      return next(error);
    }
  },

  /** DELETE /api/tai-khoan-nhan-tien-san/:nhgMa */
  remove: async (req, res, next) => {
    try {
      await TaiKhoanNhanTienSanService.remove(req.auth.id, req.params.nhgMa);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = TaiKhoanNhanTienSanController;
