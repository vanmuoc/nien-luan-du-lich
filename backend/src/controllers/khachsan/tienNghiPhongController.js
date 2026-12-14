// src/controllers/khachsan/tienNghiPhongController.js
const TienNghiPhongService = require('../../services/khachsan/tienNghiPhongService');
const { getHotelId } = require('../../middlewares/auth');
const { ok, created, noContent } = require('../../shared/http/respond');
const { publicUrl } = require('../../middlewares/upload');

/** Đọc metadata JSON do FE gửi kèm từng file; lỗi cú pháp coi như rỗng. */
function readMetadata(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const TienNghiPhongController = {
  getByPhong: async (req, res, next) => {
    try {
      const data = await TienNghiPhongService.getAllByPhong(
        getHotelId(req),
        req.validatedQuery.phongMa
      );
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  addImages: async (req, res, next) => {
    try {
      const ksMa = getHotelId(req);
      const { tn_ma, phong_ma, pha_mota, pha_anhchinh, metadata } = req.body;
      const files = req.files || [];
      const metas = readMetadata(metadata);

      // Không có ảnh: chỉ lưu dòng mô tả text
      if (files.length === 0) {
        const data = await TienNghiPhongService.addImage(ksMa, {
          tn_ma,
          phong_ma,
          pha_mota,
          pha_anhchinh,
        });
        return created(res, [data], 'Lưu tiện nghi thành công');
      }

      const results = [];
      for (const [index, file] of files.entries()) {
        const meta = metas[index] || {};
        const data = await TienNghiPhongService.addImage(ksMa, {
          tn_ma,
          phong_ma,
          pha_mota: meta.mota || '',
          pha_anhchinh: meta.anhchinh === true || meta.anhchinh === 'true',
          pha_link: publicUrl('tiennghi_phong', file),
        });
        results.push(data);
      }

      return created(res, results, 'Lưu tiện nghi thành công');
    } catch (error) {
      return next(error);
    }
  },

  /** Thêm nhiều tiện nghi cùng lúc cho phòng đã tạo (ảnh đã upload trước). */
  addMany: async (req, res, next) => {
    try {
      const { phong_ma, amenities } = req.body;
      const data = await TienNghiPhongService.addMany(getHotelId(req), {
        phong_ma,
        amenities,
      });
      return created(res, data, `Đã thêm ${amenities.length} tiện nghi`);
    } catch (error) {
      return next(error);
    }
  },

  /** Tổng hợp tiện nghi đã có của nhiều phòng (nhãn "x/N phòng"). */
  getSummaryByRooms: async (req, res, next) => {
    try {
      const data = await TienNghiPhongService.getSummaryByRooms(
        getHotelId(req),
        req.validatedQuery.phongMas
      );
      return ok(res, data);
    } catch (error) {
      return next(error);
    }
  },

  /** Thêm nhiều tiện nghi cho nhiều phòng cùng lúc (ảnh đã upload trước). */
  bulkAddMany: async (req, res, next) => {
    try {
      const { phongMas, amenities } = req.body;
      const data = await TienNghiPhongService.bulkAddMany(
        getHotelId(req),
        phongMas,
        amenities
      );
      return created(
        res,
        data,
        `Đã thêm ${amenities.length} tiện nghi cho ${data.them_moi}/${data.tong_phong} phòng`
      );
    } catch (error) {
      return next(error);
    }
  },

  removeTienNghi: async (req, res, next) => {
    try {
      const { phongMa, tnMa } = req.validatedQuery;
      await TienNghiPhongService.removeTienNghi(getHotelId(req), phongMa, tnMa);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },

  updateAmenityOrder: async (req, res, next) => {
    try {
      const { phongMa, items } = req.body;
      await TienNghiPhongService.updateAmenityOrder(getHotelId(req), phongMa, items);
      return ok(res, null, 'Cập nhật thứ tự tiện nghi thành công');
    } catch (error) {
      return next(error);
    }
  },

  updateImageOrder: async (req, res, next) => {
    try {
      const { phongMa, tnMa, items } = req.body;
      await TienNghiPhongService.updateImageOrder(getHotelId(req), phongMa, tnMa, items);
      return ok(res, null, 'Cập nhật thứ tự ảnh thành công');
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = TienNghiPhongController;
