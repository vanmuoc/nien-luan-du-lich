// src/services/san/duyetPhongService.js
const db = require('../../config/db');
const DuyetPhongModel = require('../../models/san/duyetPhongModel');
const TienNghiPhongModel = require('../../models/khachsan/tienNghiPhongModel');
const HinhAnhPhongModel = require('../../models/khachsan/hinhAnhPhongModel');
const GiaPhongModel = require('../../models/khachsan/giaPhongModel');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const { formatDateOnly } = require('../../shared/utils/dateOnly');
const { TEN_DOT_MAC_DINH, STMDTL_MAC_DINH } = require('../../shared/constants/giaPhong');
const { giaKhachTra } = require('../../shared/utils/giaKhachTra');

const APPROVED = DuyetPhongModel.STATUS_APPROVED;
const REJECTED = DuyetPhongModel.STATUS_REJECTED;

/** Chỉ các chuyển trạng thái hợp lệ mới được ghi. */
const ALLOWED_TRANSITIONS = {
  TTDP02: [APPROVED, REJECTED],
  TTDP03: [REJECTED],
  TTDP04: [APPROVED],
};

const DuyetPhongService = {
  getPage: async (query) => {
    const { items, total } = await DuyetPhongModel.getPage(query);
    return { items, meta: buildMeta(query, total) };
  },

  /**
   * Chi tiết phòng để admin xem trước khi duyệt (chỉ đọc). Phòng vật lý có
   * phòng đại diện bị chặn vì cả nhóm kế thừa trạng thái của đại diện.
   */
  getDetail: async (phongMa) => {
    const phong = await DuyetPhongModel.getDetail(phongMa);
    if (!phong) throw AppError.notFound('Không tìm thấy phòng');
    if (!phong.is_dai_dien && phong.nhom_phong_ma && phong.dai_dien_ma) {
      throw new AppError(
        'CONFLICT',
        409,
        'Đây là phòng vật lý; chỉ xem chi tiết ở phòng đại diện của nhóm'
      );
    }

    const [khungGios, tienNghi, hinhAnh, giaMacDinh, lichSuGia, chiecKhauPhanTram] =
      await Promise.all([
        DuyetPhongModel.getKhungGio(phong.ks_ma),
        TienNghiPhongModel.getByPhong(phong.phong_ma),
        HinhAnhPhongModel.getByPhong(phong.phong_ma),
        GiaPhongModel.getGiaMacDinh(phong.phong_ma, formatDateOnly()),
        GiaPhongModel.getLichSuGia(phong.phong_ma),
        GiaPhongModel.getChiecKhauPhanTram(phong.ndv_ma, STMDTL_MAC_DINH),
      ]);

    // Sàn duyệt phòng thấy **cùng** hai con số với khách sạn và với khách: giá khách sạn nhận
    // (`gp_giathue`) và giá khách trả (`gp_giakhachtra`) — một công thức chung
    // (`shared/utils/giaKhachTra`, UC-KH-GIA-01).
    const themGiaKhachTra = (row) => ({
      ...row,
      gp_giakhachtra: giaKhachTra(row.gp_giathue, chiecKhauPhanTram),
    });
    const lichSuGiaCoPhi = lichSuGia.map(themGiaKhachTra);

    return {
      phong,
      khungGios,
      tienNghi,
      hinhAnh,
      giaMacDinh: giaMacDinh.map(themGiaKhachTra),
      cacDotGia: lichSuGiaCoPhi.filter((row) => row.gp_ten_dot !== TEN_DOT_MAC_DINH),
      lichSuGia: lichSuGiaCoPhi,
      chiecKhauPhanTram,
    };
  },

  /**
   * Duyệt / đình chỉ phòng đại diện. Phòng vật lý cùng nhóm kế thừa trạng thái
   * khi đọc (không ghi bản sao), nên chỉ phòng đại diện mới nhận thao tác này.
   */
  updateStatus: async (phongMa, { ttdp_ma, phan_hoi_san }) => {
    if (![APPROVED, REJECTED].includes(ttdp_ma)) {
      throw AppError.validation([{ field: 'ttdp_ma', message: 'Hành động không hợp lệ' }]);
    }
    if (!(await DuyetPhongModel.statusExists(ttdp_ma))) {
      throw AppError.validation([{ field: 'ttdp_ma', message: 'Trạng thái không tồn tại' }]);
    }

    const room = await DuyetPhongModel.getRoom(phongMa);
    if (!room) throw AppError.notFound('Không tìm thấy phòng');
    if (!room.is_dai_dien && room.nhom_phong_ma && room.dai_dien_ma) {
      throw new AppError(
        'CONFLICT',
        409,
        'Đây là phòng vật lý; chỉ duyệt hoặc đình chỉ ở phòng đại diện của nhóm'
      );
    }

    const current = await DuyetPhongModel.getLatestStatus(phongMa);
    if (!current || current === 'TTDP01') {
      throw new AppError('CONFLICT', 409, 'Phòng này chưa được khách sạn gửi duyệt');
    }
    if (current === ttdp_ma) {
      throw new AppError('CONFLICT', 409, 'Phòng đang ở trạng thái này rồi');
    }
    const allowed = ALLOWED_TRANSITIONS[current] || [];
    if (!allowed.includes(ttdp_ma)) {
      throw new AppError('CONFLICT', 409, 'Không thể chuyển sang trạng thái đã chọn');
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await DuyetPhongModel.insertStatus({ phong_ma: phongMa, ttdp_ma, phan_hoi_san }, client);
      await client.query('COMMIT');
      return { phong_ma: phongMa, ttdp_ma };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
};

module.exports = DuyetPhongService;
