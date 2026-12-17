// src/controllers/khachhang/danhGiaController.js
const DanhGiaService = require('../../services/khachhang/danhGiaService');
const HinhAnhDanhGiaService = require('../../services/khachhang/hinhAnhDanhGiaService');
const { created, ok, paginated } = require('../../shared/http/respond');
const { publicUrl, cleanupUploadedFiles } = require('../../middlewares/upload');
const { validateAnhDanhGiaBody } = require('../../validators/khachhang/danhGiaValidator');
const { AppError } = require('../../shared/errors/AppError');
const { MAX_ANH } = require('../../shared/utils/danhGia');

const FOLDER = 'danh-gia';

/**
 * Ảnh của request multipart ⇒ `[{ link, mota }]`.
 * Multer đã chặn MIME/dung lượng (BE-UP-02/03) và số tệp tối đa của một request;
 * mức 5 ảnh/nhận xét do `DG-12` quy định nên controller kiểm lại để trả đúng
 * `422 VALIDATION_ERROR` thay vì lỗi multer chung.
 */
function docAnh(req) {
  const files = Array.isArray(req.files) ? req.files : [];
  if (!files.length) {
    throw AppError.validation([{ field: 'images', message: 'Vui lòng chọn ít nhất một ảnh' }]);
  }
  if (files.length > MAX_ANH) {
    throw AppError.validation([
      { field: 'images', message: `Mỗi nhận xét tối đa ${MAX_ANH} ảnh` },
    ]);
  }

  const { mota } = validateAnhDanhGiaBody(req.body || {});
  return files.map((file, index) => ({
    link: publicUrl(FOLDER, file),
    mota: mota[index] ?? null,
  }));
}

/**
 * Khách đánh giá phòng, dịch vụ, vệ sinh, phục vụ của đơn đã thanh toán
 * (UC-KH-DANHGIA-01, UC-KH-DANHGIA-02) và danh sách nhận xét công khai.
 */
const DanhGiaController = {
  /** GET /api/auth/customer/orders/:hdksMa/danh-gia */
  getCuaDon: async (req, res, next) => {
    try {
      return ok(res, await DanhGiaService.getCuaDon(req.auth.id, req.params.hdksMa));
    } catch (error) {
      return next(error);
    }
  },

  /** POST /api/auth/customer/orders/:hdksMa/danh-gia */
  taoDanhGia: async (req, res, next) => {
    try {
      const data = await DanhGiaService.taoDanhGia(req.auth.id, req.params.hdksMa, req.body);
      return created(res, data, 'Cảm ơn bạn đã đánh giá');
    } catch (error) {
      return next(error);
    }
  },

  /** POST /api/auth/customer/orders/:hdksMa/danh-gia/tieu-chi (vệ sinh/phục vụ) */
  taoTieuChi: async (req, res, next) => {
    try {
      const data = await DanhGiaService.taoTieuChi(req.auth.id, req.params.hdksMa, req.body);
      return created(res, data, 'Cảm ơn bạn đã đánh giá');
    } catch (error) {
      return next(error);
    }
  },

  /** POST /api/auth/customer/orders/:hdksMa/danh-gia/phong/:phongMa/hinh-anh */
  themAnhPhong: async (req, res, next) => {
    try {
      const data = await HinhAnhDanhGiaService.themAnhPhong(
        req.auth.id,
        req.params.hdksMa,
        req.params.phongMa,
        docAnh(req)
      );
      return created(res, data, 'Đã thêm ảnh');
    } catch (error) {
      cleanupUploadedFiles(FOLDER, req);
      return next(error);
    }
  },

  /** POST /api/auth/customer/orders/:hdksMa/danh-gia/dichvu/:dvksMa/hinh-anh */
  themAnhDichVu: async (req, res, next) => {
    try {
      const data = await HinhAnhDanhGiaService.themAnhDichVu(
        req.auth.id,
        req.params.hdksMa,
        req.params.dvksMa,
        docAnh(req)
      );
      return created(res, data, 'Đã thêm ảnh');
    } catch (error) {
      cleanupUploadedFiles(FOLDER, req);
      return next(error);
    }
  },

  /**
   * POST /api/auth/customer/orders/:hdksMa/danh-gia/tieu-chi/:loai/hinh-anh
   * `:loai` đã được `validateTieuChiParam` chuẩn hoá thành `VESINH`/`PHUCVU`.
   */
  themAnhTieuChi: async (req, res, next) => {
    try {
      const data = await HinhAnhDanhGiaService.themAnhTieuChi(
        req.auth.id,
        req.params.hdksMa,
        req.params.loai,
        docAnh(req)
      );
      return created(res, data, 'Đã thêm ảnh');
    } catch (error) {
      cleanupUploadedFiles(FOLDER, req);
      return next(error);
    }
  },

  /** GET /api/cong-khai/phong/:phongMa/danh-gia */
  getPhongCongKhai: async (req, res, next) => {
    try {
      const { items, meta } = await DanhGiaService.getPhongCongKhai(
        req.params.phongMa,
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },

  /** GET /api/cong-khai/khachsan/:ksMa/danh-gia */
  getKhachSanCongKhai: async (req, res, next) => {
    try {
      const { items, meta } = await DanhGiaService.getKhachSanCongKhai(
        req.params.ksMa,
        req.validatedQuery
      );
      return paginated(res, items, meta);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = DanhGiaController;
