// src/services/khachsan/phongService.js
const crypto = require('crypto');
const db = require('../../config/db');
const PhongModel = require('../../models/khachsan/phongModel');
const GiaPhongModel = require('../../models/khachsan/giaPhongModel');
const TienNghiPhongModel = require('../../models/khachsan/tienNghiPhongModel');
const HinhAnhPhongModel = require('../../models/khachsan/hinhAnhPhongModel');
const KhungGioModel = require('../../models/san/khungGioModel');
const { AppError } = require('../../shared/errors/AppError');
const { isForeignKeyError } = require('../../shared/errors/codes');
const { nextCodeWithLock } = require('../../shared/utils/codeGenerator');
const { buildMeta } = require('../../shared/utils/paging');
const { buildBulkGiaPlan } = require('../../shared/utils/bulkGia');
const { applyMacDinhSave, findCoverNext, planMacDinhSave } = require('../../shared/utils/giaMacDinh');
const { formatDateOnly } = require('../../shared/utils/dateOnly');
const { removeUploadedFile } = require('../../shared/utils/fileStorage');
const { missingRoomInfo } = require('../../shared/utils/phongCompleteness');
const { phaiDuyetLai, choPhepGuiDuyet } = require('../../shared/utils/duyetPhongTrangThai');

const TABLE = 'phong';
const COLUMN = 'phong_ma';
const PREFIX = 'P';
const PAD = 7;

const TTDP_CHUA_GUI = 'TTDP01';
const TTDP_CHO_DUYET = 'TTDP02';

const LY_DO_DOI_THONG_TIN = 'Tự động chuyển sang chờ duyệt do có thay đổi thông tin.';
const LY_DO_DOI_TIEN_NGHI = 'Tự động chuyển sang chờ duyệt do có cập nhật tiện nghi.';

/** Mã ảnh ngẫu nhiên 10 ký tự (cột pha_ma varchar(10)). */
const newImageCode = () => `PHA${crypto.randomBytes(4).toString('hex').slice(0, 7).toUpperCase()}`;

/** Ngày `YYYY-MM-DD` → `dd/mm/yyyy` cho thông báo lỗi. */
function formatVnDate(ngay) {
  const [year, month, day] = formatDateOnly(ngay).split('-');
  return `${day}/${month}/${year}`;
}

/** Tên phòng theo tiền tố/hậu tố; không có thì "Phòng X" (giữ hành vi cũ). */
function formatRoomName(index, tienTo, hauTo) {
  const prefix = (tienTo || '').trim();
  const suffix = (hauTo || '').trim();
  if (!prefix && !suffix) return `Phòng ${index}`;
  return `${prefix}${index}${suffix}`;
}

/**
 * Phòng vật lý chỉ tồn tại khi nhóm **thực sự có** phòng đại diện.
 * Nhóm còn `nhom_phong_ma` nhưng mất đại diện được coi là phòng độc lập
 * (dữ liệu cũ/seed lỗi), không chặn gửi duyệt hay sửa tiện nghi.
 */
function isPhysicalRoom(room) {
  return Boolean(room?.nhom_phong_ma) && !room?.is_dai_dien && Boolean(room?.dai_dien_ma);
}

/**
 * Danh sách phòng cần tạo theo chế độ client chọn.
 *
 * `ten` = tên hiển thị (`phong_ten`), `so` = số/mã phòng vật lý (`phong_so`).
 * Phòng độc lập và phòng con bắt buộc có số phòng ⇒ trống thì lấy tên hiển thị.
 * Phòng đại diện là phòng bán, **luôn không có** số phòng (UC-KS-PHONG-03 §4):
 * client có gửi `phong_so` cũng bị bỏ qua.
 */
function buildRoomPlans(payload) {
  const {
    mode,
    phong_ten: phongTen,
    phong_so: phongSo,
    tu_phong: tuPhong,
    den_phong: denPhong,
  } = payload;
  const { tien_to: tienTo, hau_to: hauTo } = payload;

  if (mode === 'single') {
    return [{ ten: phongTen, so: phongSo || phongTen, isDaiDien: false, nhomPhongMa: null }];
  }

  if (mode === 'bulk') {
    const plans = [];
    for (let index = tuPhong; index <= denPhong; index += 1) {
      const ten = formatRoomName(index, tienTo, hauTo);
      plans.push({ ten, so: ten, isDaiDien: false, nhomPhongMa: null });
    }
    return plans;
  }

  // representative: 1 phòng đại diện + các phòng con cùng nhóm.
  // Đại diện là phòng bán, không phải phòng vật lý ⇒ `phong_so` luôn NULL.
  const nhomPhongMa = `GRP${Date.now()}`;
  const plans = [{ ten: phongTen, so: null, isDaiDien: true, nhomPhongMa }];
  for (let index = tuPhong; index <= denPhong; index += 1) {
    const ten = formatRoomName(index, tienTo, hauTo);
    plans.push({ ten, so: ten, isDaiDien: false, nhomPhongMa });
  }
  return plans;
}

/**
 * Tên phòng đã có trong khách sạn chưa — CSDL còn trigger `trg_check_duplicate_room_name`
 * nên đây vẫn là ràng buộc, kiểm trước để trả `409` thay vì `500`.
 */
async function assertUniqueNames(ksMa, names, excludePhongMa = null) {
  const duplicates = await PhongModel.findDuplicateNames(ksMa, names, excludePhongMa);
  if (duplicates.length) {
    throw AppError.duplicate(
      `Tên phòng [${duplicates.join(', ')}] đã tồn tại trong khách sạn này. Vui lòng chọn tên khác.`
    );
  }
}

/**
 * Không cho trùng số phòng trong cùng khách sạn.
 *
 * Chỉ kiểm `phong_so`: tên hiển thị đang do trigger CSDL giữ duy nhất (xem `assertUniqueNames`),
 * còn số phòng là định danh vật lý nên phải duy nhất riêng.
 */
async function assertUniquePhongSo(ksMa, soPhongs, excludePhongMa = null) {
  const values = soPhongs.filter(Boolean);
  if (!values.length) return;

  const duplicates = await PhongModel.findDuplicatePhongSo(ksMa, values, excludePhongMa);
  if (duplicates.length) {
    throw AppError.duplicate(
      `Số phòng [${duplicates.join(', ')}] đã tồn tại trong khách sạn này. Vui lòng chọn số khác.`
    );
  }
}

/**
 * Ghi trạng thái chờ duyệt cho phòng đại diện khi sửa dữ liệu bán (`BE-BR-05`).
 * Chỉ phòng đang **Đã duyệt** mới phải duyệt lại; `TTDP01`/`TTDP02`/`TTDP04`
 * hoặc chưa có dòng trạng thái giữ nguyên (chốt 17/12/2026).
 */
async function requestReapproval(client, phongMas, lyDo) {
  // Phòng vật lý kế thừa trạng thái của đại diện → chỉ ghi cho đại diện.
  const targets = await PhongModel.resolveRepresentatives(phongMas, client);
  for (const phongMa of targets) {
    const current = await PhongModel.getLatestStatus(phongMa, client);
    if (!phaiDuyetLai(current)) continue;
    await PhongModel.insertStatus({ phong_ma: phongMa, ttdp_ma: TTDP_CHO_DUYET, yeu_cau_ks: lyDo }, client);
  }
}

const PhongService = {
  /** Phòng của một tầng thuộc khách sạn đang đăng nhập. */
  getAll: async (ksMa, tangStt) => {
    const tang = await PhongModel.findOwnedTang(tangStt, ksMa);
    if (!tang) throw AppError.notFound('Không tìm thấy tầng');
    return PhongModel.getByTang(tangStt);
  },

  /** Trang quản lý tổng hợp: phân trang phía server (PERF-07, FE-PAG-01). */
  getPage: async (ksMa, query) => {
    const { items, total } = await PhongModel.getPage({ ...query, ksMa });
    return { items, meta: buildMeta(query, total) };
  },

  /** Admin xem phòng của một khách sạn: phân trang phía server (FE-PAG-01). */
  getByKhachSan: async (ksMa, query) => {
    const { items, total } = await PhongModel.getPage({ ...query, ksMa });
    return { items, meta: buildMeta(query, total) };
  },

  /**
   * Số liệu cho thanh lọc phòng của một khách sạn (UC-ADM-KHACHSAN-02).
   * `ngay` bỏ trống ⇒ hôm nay; trả lại ngày đã dùng để FE hiển thị.
   */
  getBoLoc: async (ksMa, query = {}) => {
    const ngay = formatDateOnly(query.ngay || new Date());
    const boLoc = await PhongModel.getBoLoc(ksMa, ngay);
    return { ...boLoc, ngay };
  },

  /** Ba badge dashboard: tổng / chờ duyệt / đã duyệt của cả tầng (gồm phòng vật lý). */
  getStats: async (ksMa, tangStt) => {
    const tang = await PhongModel.findOwnedTang(tangStt, ksMa);
    if (!tang) throw AppError.notFound('Không tìm thấy tầng');

    const stats = await PhongModel.getStatusCountsByTang(tangStt);
    return {
      tong: stats.tong,
      choDuyet: stats.cho_duyet,
      daDuyet: stats.da_duyet,
    };
  },

  /** Đếm phòng theo khu + tầng cho cây chọn Khu → Tầng (UC-KS-PHONG-02, UC-KS-KHUTANG-01). */
  getTreeStats: async (ksMa) => {
    const rows = await PhongModel.countByKhuTang(ksMa);
    return rows.map((row) => ({
      khuMa: row.khu_ma,
      khuTen: row.khu_ten,
      tangStt: row.tang_stt,
      tangTen: row.tang_ten,
      thuTu: row.thu_tu,
      tong: row.tong,
      chuaGui: row.chua_gui,
      choDuyet: row.cho_duyet,
      daDuyet: row.da_duyet,
      dinhChi: row.dinh_chi,
    }));
  },

  /** Chi tiết một phòng kèm phòng cha/con để panel biết nhóm mà không tải cả tầng. */
  getRoom: async (ksMa, id) => {
    const phong = await PhongModel.getDetail(id);
    if (!phong || String(phong.ks_ma) !== String(ksMa)) {
      throw AppError.notFound('Không tìm thấy phòng');
    }

    let parent = null;
    let children = [];
    if (phong.nhom_phong_ma) {
      const group = await PhongModel.getGroupRooms(phong.nhom_phong_ma);
      if (phong.is_dai_dien) children = group.filter((row) => !row.is_dai_dien);
      else parent = group.find((row) => row.is_dai_dien) || null;
    }

    return { phong, parent, children };
  },

  /**
   * Tạo phòng theo 3 chế độ: một phòng, dải phòng hoặc phòng đại diện + phòng con.
   * Kèm bảng giá, đợt giá và tiện nghi ban đầu nếu client gửi.
   */
  create: async (ksMa, payload) => {
    const tang = await PhongModel.findOwnedTang(payload.tang_stt, ksMa);
    if (!tang) throw AppError.notFound('Không tìm thấy tầng');

    const plans = buildRoomPlans(payload);
    await assertUniqueNames(ksMa, plans.map((plan) => plan.ten));
    await assertUniquePhongSo(ksMa, plans.map((plan) => plan.so));

    const childrenCount = plans.filter((plan) => !plan.isDaiDien).length;

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const createdRooms = [];
      for (const plan of plans) {
        const phongMa = await nextCodeWithLock(client, PREFIX, TABLE, COLUMN, PAD);

        const room = await PhongModel.insert(
          {
            phong_ma: phongMa,
            phong_ten: plan.ten,
            phong_so: plan.so,
            phong_succhua: payload.phong_succhua,
            // Diện tích thuộc loại phòng: đại diện giữ số chuẩn, phòng con copy
            // (UC-KS-PHONG-03 §4) — giống `phong_succhua`.
            phong_dientich: payload.phong_dientich,
            tang_stt: payload.tang_stt,
            dmp_ma: payload.dmp_ma,
            lp_ma: payload.lp_ma,
            ndv_ma: payload.ndv_ma,
            is_dai_dien: plan.isDaiDien,
            nhom_phong_ma: plan.nhomPhongMa,
          },
          client
        );
        createdRooms.push(room);

        // Chỉ phòng đại diện (hoặc phòng độc lập) có bản ghi trạng thái;
        // phòng vật lý kế thừa trạng thái của phòng đại diện.
        if (plan.isDaiDien || !plan.nhomPhongMa) {
          await PhongModel.insertStatus({ phong_ma: phongMa, ttdp_ma: TTDP_CHUA_GUI }, client);
        }

        // Bảng giá mặc định: giá > 0 mới ghi (giữ hành vi cũ)
        for (const rate of payload.rates) {
          if (Number(rate.gp_giathue) > 0) {
            await GiaPhongModel.insertMacDinh(client, {
              phong_ma: phongMa,
              kg_ma: rate.kg_ma,
              gp_giathue: rate.gp_giathue,
              ngay_bat_dau: formatDateOnly(),
              so_luong: plan.isDaiDien ? Math.max(childrenCount, 1) : 1,
            });
          }
        }

        // Đợt giá đặc biệt
        for (const dot of payload.dots) {
          for (const item of dot.chi_tiet) {
            await GiaPhongModel.insertDotGia(client, {
              phong_ma: phongMa,
              kg_ma: item.kg_ma,
              gp_giathue: item.gp_giathue,
              ten_dot: dot.ten_dot,
              ngay_bat_dau: dot.ngay_bat_dau,
              ngay_ket_thuc: dot.ngay_ket_thuc,
            });
          }
        }

        // Tiện nghi ban đầu (mỗi tiện nghi có thể có nhiều ảnh).
        // Chỉ phòng đại diện (hoặc phòng độc lập) lưu bản ghi; phòng vật lý đọc ké.
        if (plan.isDaiDien || !plan.nhomPhongMa) {
          for (const [amenityIndex, amenity] of payload.amenities.entries()) {
            const images = amenity.images.length ? amenity.images : [null];
            for (const [imageIndex, image] of images.entries()) {
              await TienNghiPhongModel.insertImage(
                {
                  tn_ma: amenity.tn_ma,
                  phong_ma: phongMa,
                  pha_ma: newImageCode(),
                  pha_link: image?.link ?? null,
                  pha_anhchinh: image?.anhchinh ?? false,
                  pha_mota: image?.mota ?? null,
                  pha_sothutu: imageIndex,
                  tn_sothutu: amenityIndex,
                },
                client
              );
            }
          }
        }

        // Ảnh phòng độc lập: phòng đại diện (hoặc phòng độc lập, gồm mọi phòng
        // của chế độ Hàng loạt) đều lưu bản ghi; phòng vật lý đọc ké.
        if (plan.isDaiDien || !plan.nhomPhongMa) {
          const images = payload.images || [];
          const requestedMain = images.findIndex((image) => image.anhchinh === true);

          for (const [index, image] of images.entries()) {
            await HinhAnhPhongModel.insert(
              {
                haphong_ma: await nextCodeWithLock(client, 'HP', 'hinhanhphong', 'haphong_ma', 7),
                phong_ma: phongMa,
                haphong_link: image.link,
                haphong_mota: image.mota,
                haphong_anhchinh: requestedMain >= 0 ? index === requestedMain : index === 0,
                haphong_sothutu: index,
              },
              client
            );
          }
        }
      }

      await client.query('COMMIT');
      return createdRooms;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /** Sửa phòng; phòng đại diện thì áp dụng cho cả nhóm. */
  update: async (ksMa, id, payload) => {
    const existing = await PhongModel.findOwned(id, ksMa);
    if (!existing) throw AppError.notFound('Không tìm thấy phòng');

    // Chặn sửa trực tiếp phòng con: phải sửa qua phòng đại diện
    if (isPhysicalRoom(existing)) {
      throw AppError.validation([
        {
          field: 'phong_ma',
          message: 'Đây là phòng vật lý thuộc phòng đại diện, vui lòng sửa thông tin ở phòng đại diện',
        },
      ]);
    }

    await assertUniqueNames(ksMa, [payload.phong_ten], id);

    // Phòng đại diện không phải phòng vật lý ⇒ luôn không có số phòng, bỏ qua số client gửi.
    // Phòng độc lập: số phòng để trống thì lấy tên hiển thị.
    const phongSo = existing.is_dai_dien ? null : payload.phong_so || payload.phong_ten;
    await assertUniquePhongSo(ksMa, [phongSo], id);

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      let updated;
      let targetRooms = [id];

      if (existing.is_dai_dien && existing.nhom_phong_ma) {
        updated = await PhongModel.updateGroup(existing.nhom_phong_ma, payload, client);
        await PhongModel.updateIdentity(
          id,
          { phong_ten: payload.phong_ten, phong_so: phongSo },
          client
        );
        targetRooms = await PhongModel.getGroupRoomIds(existing.nhom_phong_ma, client);
      } else {
        updated = await PhongModel.update(id, { ...payload, phong_so: phongSo }, client);
      }

      await requestReapproval(client, targetRooms, LY_DO_DOI_THONG_TIN);

      await client.query('COMMIT');
      return updated;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /** Xóa phòng (phòng đại diện thì xóa cả nhóm) và dữ liệu liên quan. */
  delete: async (ksMa, id) => {
    const existing = await PhongModel.findOwned(id, ksMa);
    if (!existing) throw AppError.notFound('Không tìm thấy phòng');

    const client = await db.connect();
    let imageLinks = [];
    try {
      await client.query('BEGIN');

      let targetRooms = [id];
      if (existing.is_dai_dien && existing.nhom_phong_ma) {
        targetRooms = await PhongModel.getGroupRoomIds(existing.nhom_phong_ma, client);
      }

      imageLinks = await HinhAnhPhongModel.listLinksByRooms(targetRooms, client);

      await PhongModel.deleteRelated(targetRooms, client);
      await PhongModel.deleteMany(targetRooms, client);

      await client.query('COMMIT');

      // Dọn file ảnh phòng sau commit (không I/O trong transaction); giữ file còn
      // được phòng khác hoặc ảnh tiện nghi tham chiếu.
      for (const link of imageLinks) {
        const references = await HinhAnhPhongModel.countLinkReferences(link);
        if (references === 0) removeUploadedFile(link);
      }

      return {
        message: existing.is_dai_dien
          ? `Đã xóa phòng đại diện và ${Math.max(targetRooms.length - 1, 0)} phòng con thành công`
          : 'Đã xóa phòng thành công',
      };
    } catch (error) {
      await client.query('ROLLBACK');
      if (isForeignKeyError(error)) {
        throw new AppError(
          'FK_CONSTRAINT',
          409,
          'Không thể xóa phòng vì đang có dữ liệu ràng buộc (có thể là lịch sử đặt phòng)'
        );
      }
      throw error;
    } finally {
      client.release();
    }
  },

  /**
   * Gửi duyệt: chỉ phòng đại diện (hoặc phòng độc lập), đang "Chưa gửi duyệt" /
   * "Bị đình chỉ", và hồ sơ đủ 6 mục (UC-KS-PHONG-01 §3).
   */
  submitForApproval: async (ksMa, id, yeuCauKs) => {
    const existing = await PhongModel.findOwned(id, ksMa);
    if (!existing) throw AppError.notFound('Không tìm thấy phòng');
    if (isPhysicalRoom(existing)) {
      throw new AppError(
        'INVALID_STATUS',
        409,
        'Đây là phòng vật lý; chỉ phòng đại diện của nhóm mới được gửi duyệt'
      );
    }

    const status = await PhongModel.getLatestStatus(id);
    // Trạng thái rỗng = phòng chưa từng gửi duyệt (coi như `TTDP01`) — xem `choPhepGuiDuyet`.
    if (!choPhepGuiDuyet(status)) {
      throw new AppError(
        'INVALID_STATUS',
        409,
        'Chỉ có thể gửi duyệt khi phòng đang ở trạng thái Chưa gửi duyệt hoặc Bị đình chỉ'
      );
    }

    // Hồ sơ phải đủ 6 mục mới được gửi duyệt (UC-KS-PHONG-01 §3).
    const hoSo = await PhongModel.getHoSo(id, formatDateOnly());
    const thieu = missingRoomInfo({
      dmp_ma: hoSo?.dmp_ma,
      ndv_ma: hoSo?.ndv_ma,
      lp_ma: hoSo?.lp_ma,
      soTienNghi: hoSo?.so_tien_nghi,
      soAnh: hoSo?.so_anh,
      soGia: hoSo?.so_gia,
    });
    if (thieu.length > 0) {
      throw AppError.validation(
        thieu.map((item) => ({ field: item.field, message: `Thiếu ${item.label.toLowerCase()}` })),
        `Phòng chưa đủ thông tin để gửi duyệt: ${thieu.map((item) => item.label).join(', ')}`
      );
    }

    await PhongModel.insertStatus({ phong_ma: id, ttdp_ma: TTDP_CHO_DUYET, yeu_cau_ks: yeuCauKs });
    return { message: 'Đã gửi duyệt thành công' };
  },

  /**
   * Tổng hợp bảng giá mặc định của các phòng đang chọn **tại một ngày** (UC-KS-PHONG-02).
   * Trả cả khung giờ của khách sạn để hộp thoại hàng loạt chỉ gọi một request.
   *
   * `gia` = dòng đang phủ `ngay` (giá bán thật của ngày đó), `hen` = dòng hẹn bắt đầu
   * sau `ngay`. Tách hai danh sách để hộp thoại không hiện giá hẹn như giá hiện tại.
   */
  getBulkGiaSummary: async (ksMa, phongMas, ngay) => {
    const ngayXem = ngay ? formatDateOnly(ngay) : formatDateOnly();

    const owned = await PhongModel.filterOwned(phongMas, ksMa);
    if (owned.length !== phongMas.length) throw AppError.notFound('Không tìm thấy phòng');

    const rooms = await PhongModel.mapRepresentatives(phongMas);
    const daiDienMas = [...new Set(rooms.map((room) => room.dai_dien_ma))];
    const [khungGio, rows] = await Promise.all([
      KhungGioModel.getByKs(ksMa),
      GiaPhongModel.listMacDinhTuNgay(daiDienMas, ngayXem),
    ]);

    const rowsTheoCap = new Map();
    for (const row of rows) {
      const key = `${row.phong_ma}|${row.kg_ma}`;
      if (!rowsTheoCap.has(key)) rowsTheoCap.set(key, []);
      rowsTheoCap.get(key).push(row);
    }

    const gia = [];
    const hen = [];
    for (const daiDienMa of daiDienMas) {
      for (const kg of khungGio) {
        const { cover, next } = findCoverNext(rowsTheoCap.get(`${daiDienMa}|${kg.kg_ma}`), ngayXem);
        if (cover) {
          gia.push({
            phong_ma: daiDienMa,
            kg_ma: kg.kg_ma,
            gp_giathue: Number(cover.gp_giathue),
            gp_ngaybatdau: cover.gp_ngaybatdau ? formatDateOnly(cover.gp_ngaybatdau) : null,
          });
        }
        if (next) {
          hen.push({
            phong_ma: daiDienMa,
            kg_ma: kg.kg_ma,
            gp_giathue: Number(next.gp_giathue),
            gp_ngaybatdau: next.gp_ngaybatdau ? formatDateOnly(next.gp_ngaybatdau) : null,
          });
        }
      }
    }

    return {
      ngay: ngayXem,
      tong_phong: rooms.length,
      phong: rooms.map((room) => ({
        phong_ma: room.phong_ma,
        phong_ten: room.phong_ten,
        dai_dien_ma: room.dai_dien_ma,
      })),
      khung_gio: khungGio,
      gia,
      hen,
    };
  },

  /**
   * Cập nhật bảng giá mặc định cho nhiều phòng (mở rộng theo nhóm).
   *
   * Mỗi (phòng, khung giờ) dùng cùng luật với lưu một phòng (`buildBulkGiaPlan`): dòng
   * phủ ngày áp dụng ⇒ ghi đè/tách; chưa có dòng phủ mà có dòng hẹn bắt đầu sau đó ⇒
   * chèn giá bán trước, giữ nguyên dòng hẹn; phòng đã đúng giá tại ngày ⇒ bỏ qua.
   * Chỉ đóng/ghi đúng khung giờ có nhập giá. Ngày áp dụng trước hôm nay ⇒ `422` cả lô.
   */
  bulkUpdateGia: async (ksMa, phongMas, dataArray, ngayApDung) => {
    const homNay = formatDateOnly();
    if (formatDateOnly(ngayApDung) < homNay) {
      throw AppError.validation(
        [
          {
            field: 'ngayApDung',
            message: `Ngày áp dụng phải từ hôm nay (${formatVnDate(homNay)}) trở đi.`,
          },
        ],
        `Ngày áp dụng phải từ ${formatVnDate(homNay)} trở đi.`
      );
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const owned = await PhongModel.filterOwned(phongMas, ksMa, client);
      if (owned.length !== phongMas.length) throw AppError.notFound('Không tìm thấy phòng');

      // Khung giờ phải thuộc đúng khách sạn đang đăng nhập.
      const khungGio = await KhungGioModel.getByKs(ksMa);
      const ownedKg = new Set(khungGio.map((item) => item.kg_ma));
      const invalidKg = [...new Set(dataArray.map((item) => item.kg_ma))].filter(
        (kgMa) => !ownedKg.has(kgMa)
      );
      if (invalidKg.length) {
        throw AppError.validation(
          invalidKg.map((kgMa) => ({
            field: 'dataArray',
            message: `Khung giờ ${kgMa} không thuộc khách sạn`,
          })),
          'Khung giờ không thuộc khách sạn đang đăng nhập'
        );
      }

      const rooms = await PhongModel.mapRepresentatives(phongMas, client);
      const daiDienMas = [...new Set(rooms.map((room) => room.dai_dien_ma))];
      const prices = await GiaPhongModel.listMacDinhTuNgay(daiDienMas, ngayApDung, client);
      const plan = buildBulkGiaPlan({
        rooms,
        prices,
        dataArray,
        ngayApDung,
        today: homNay,
      });

      if (plan.conflicts.length) {
        throw AppError.validation(
          plan.conflicts.map((item) => ({
            field: 'ngayApDung',
            message: `Phòng ${item.phong_ten}: ngày áp dụng phải từ ${formatVnDate(
              homNay
            )} trở đi.`,
          })),
          `Ngày áp dụng phải từ ${formatVnDate(homNay)} trở đi.`
        );
      }

      let soPhongChenTruoc = 0;

      if (plan.writes.length) {
        // Việc cần ghi theo từng phòng đại diện — phòng bị bỏ qua (đã đúng giá) không đụng.
        const canGhi = new Map();
        for (const item of plan.writes) {
          if (!canGhi.has(item.dai_dien_ma)) canGhi.set(item.dai_dien_ma, new Map());
          canGhi.get(item.dai_dien_ma).set(item.kg_ma, item);
        }
        soPhongChenTruoc = [...canGhi.values()].filter((theoKg) =>
          [...theoKg.values()].some((item) => item.hanh_dong === 'insert_before')
        ).length;

        // Ghi cho mọi phòng vật lý trong nhóm để phòng con không lệch giá.
        const expanded = await PhongModel.expandRoomList([...canGhi.keys()], client);
        const physical = await PhongModel.mapRepresentatives(expanded, client);
        const physicalPrices = await GiaPhongModel.listMacDinhTuNgay(
          [...new Set(physical.map((room) => room.phong_ma))],
          ngayApDung,
          client
        );

        const physicalRows = new Map();
        for (const row of physicalPrices) {
          const key = `${row.phong_ma}|${row.kg_ma}`;
          if (!physicalRows.has(key)) physicalRows.set(key, []);
          physicalRows.get(key).push(row);
        }

        const soLuongTheoNhom = physical.reduce((map, room) => {
          // Phòng đại diện **không** phải phòng vật lý: trần bán của nhóm chỉ đếm
          // các phòng con (giống `saveGiaMacDinh` và `getCauHinhGia`), nếu không
          // nhóm 1 đại diện + 3 phòng vật lý sẽ bị khai trần 4.
          if (room.phong_ma === room.dai_dien_ma) return map;
          map.set(room.dai_dien_ma, (map.get(room.dai_dien_ma) || 0) + 1);
          return map;
        }, new Map());

        for (const room of physical) {
          const theoKg = canGhi.get(room.dai_dien_ma);
          if (!theoKg) continue;
          const laDaiDien = room.dai_dien_ma === room.phong_ma;
          const soLuong = laDaiDien
            ? Math.max(soLuongTheoNhom.get(room.dai_dien_ma) || 1, 1)
            : 1;

          for (const item of theoKg.values()) {
            // Tính lại trên dòng giá thật của **chính phòng này**: phòng vật lý có thể
            // lệch nhẹ so với đại diện, dùng ngày kết thúc của đại diện sẽ đóng sai.
            const { cover, next } = findCoverNext(
              physicalRows.get(`${room.phong_ma}|${item.kg_ma}`),
              ngayApDung
            );
            const planPhong = planMacDinhSave({
              cover,
              nextStart: next?.gp_ngaybatdau,
              ngayApDung,
              today: homNay,
            });
            if (planPhong.action === 'conflict') continue;

            await applyMacDinhSave(GiaPhongModel, client, {
              phong_ma: room.phong_ma,
              kg_ma: item.kg_ma,
              ngay_ap_dung: ngayApDung,
              gp_giathue: item.gp_giathue,
              so_luong: soLuong,
              plan: planPhong,
            });
          }
        }
      }

      await client.query('COMMIT');
      return {
        so_phong: rooms.length,
        so_cap_nhat: plan.updated.length,
        so_giu_nguyen: plan.skipped.length,
        so_chen_truoc: soPhongChenTruoc,
        cap_nhat: plan.updated,
        giu_nguyen: plan.skipped,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /** Thêm một tiện nghi (kèm ảnh nếu có) cho nhiều phòng. */
  bulkUpdateTienNghi: async (ksMa, phongMas, tnMa, mota, anhChinh, imageUrl) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      // Phòng vật lý kế thừa tiện nghi của phòng đại diện → chỉ ghi cho đại diện
      // (hoặc phòng độc lập) để tránh sinh bản sao lệch nhau.
      const owned = await PhongModel.filterOwned(phongMas, ksMa, client);
      if (!owned.length) throw AppError.notFound('Không tìm thấy phòng');
      const targetRooms = await PhongModel.resolveRepresentatives(owned, client);

      let inserted = 0;
      for (const phongMa of targetRooms) {
        const exists = await PhongModel.existsTienNghi(phongMa, tnMa, client);
        if (!exists) {
          await TienNghiPhongModel.insertImage(
            {
              tn_ma: tnMa,
              phong_ma: phongMa,
              pha_ma: newImageCode(),
              pha_link: imageUrl,
              pha_anhchinh: anhChinh,
              pha_mota: mota,
              pha_sothutu: 1,
            },
            client
          );
          inserted += 1;

          // Có thay đổi tiện nghi ⇒ chỉ phòng Đã duyệt mới phải duyệt lại (`BE-BR-05`).
          const current = await PhongModel.getLatestStatus(phongMa, client);
          if (phaiDuyetLai(current)) {
            await PhongModel.insertStatus(
              { phong_ma: phongMa, ttdp_ma: TTDP_CHO_DUYET, yeu_cau_ks: LY_DO_DOI_TIEN_NGHI },
              client
            );
          }
        }
      }

      await client.query('COMMIT');
      return inserted;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
};

module.exports = PhongService;
