// src/services/khachsan/checkinKSService.js
const db = require('../../config/db');
const CheckinKSModel = require('../../models/khachsan/checkinKSModel');
const ThanhToanService = require('../khachhang/thanhToanService');
const { AppError } = require('../../shared/errors/AppError');
const { buildMeta } = require('../../shared/utils/paging');
const { formatDateOnly } = require('../../shared/utils/dateOnly');
const {
  TRANG_THAI_CUA_SO,
  mocKhungGio,
  canhBaoThoiGian,
  cuaSoNhanPhong,
  moTaMoc,
  toKhachItem,
  trangThaiCuaSo,
} = require('../../shared/utils/checkin');
const {
  TRANG_THAI_SUAT,
  CANH_BAO_SUAT,
} = require('../../shared/constants/checkin');
const {
  TTD_DA_HUY,
  TTD_HOAN_THANH,
  GHI_CHU_HE_THONG_TTD03,
  TT_DA_THANH_TOAN,
  TT_HOAN_TIEN,
} = require('../../shared/constants/thanhToan');

/**
 * Màn "Lễ tân - nhận phòng / trả phòng" (UC-KS-CHECKIN-01, UC-KS-TRAPHONG-01, §7.19).
 *
 * - Danh sách suất **chỉ đọc**, phân trang phía server; trạng thái suy ra trong SQL (CI-06, CI-17).
 * - Nhận/trả phòng và sửa khách ghi trong **một transaction** (CI-11, CI-16, CI-24); không đụng
 *   `hoadonkhachsan`, `phong_da_dat`, `phong_ton_ngay` (CI-07, CI-20).
 * - **Ngoại lệ duy nhất** với `chitiettrangthai_hdks`: trả đủ mọi suất ⇒ ghi `TTD03 Hoàn
 *   thành`; huỷ trả phòng ⇒ xoá mốc đó (`DH-03`, `DH-05`, sửa `CI-12`/`CI-17` ngày 20/12/2026).
 * - `ksMa` luôn lấy từ token (`getHotelId`), không nhận từ query/body (BE-AUTH-10).
 */

/** Khung giờ → payload hiển thị của thẻ lọc (cùng quy ước màn tra cứu - TON-08). */
function moTaKhungGio(kg) {
  const vao = String(kg.kg_checkin || '');
  const ra = String(kg.kg_checkout || '');
  return {
    kg_ma: kg.kg_ma,
    kg_ten: kg.kg_ten,
    gio: `${kg.gio_vao}–${kg.gio_ra}`,
    qua_dem: Boolean(vao && ra) && ra <= vao,
  };
}

/** Mốc nhận phòng sớm nhất trong các khung giờ của một suất; `null` khi thiếu giờ. */
function mocSomNhat(rows = []) {
  let som = null;
  for (const row of rows) {
    const moc = mocKhungGio(formatDateOnly(row.pdd_ngay), row.kg_checkin, row.kg_checkout);
    if (moc && (!som || moc.batDau < som)) som = moc.batDau;
  }
  return som;
}

/** Cảnh báo hiển thị của một dòng danh sách (không chặn - CI-07, CI-09, CI-18). */
function canhBaoCuaSuat(row) {
  const canhBao = [];
  if (row.trang_thai === TRANG_THAI_SUAT.QUA_GIO) canhBao.push(CANH_BAO_SUAT.QUA_GIO);
  if (Number(row.tre_gio) > 0) canhBao.push(CANH_BAO_SUAT.TRE_GIO);

  const sucChua = row.phong_succhua === null ? null : Number(row.phong_succhua);
  const soKhach = row.cki_so_khach === null ? null : Number(row.cki_so_khach);
  if (row.cki_luc && sucChua && soKhach && soKhach > sucChua) {
    canhBao.push(CANH_BAO_SUAT.VUOT_SUC_CHUA);
  }
  return canhBao;
}

/**
 * Cửa sổ nhận phòng của một dòng danh sách: SQL đã gom sẵn `bat_dau` (sớm nhất) và
 * `gio_tra` (muộn nhất) trên mọi khung giờ của suất, nên chỉ cần so với giờ server (CI-30).
 */
function trangThaiCuaSoSuat(row, bayGio) {
  return trangThaiCuaSo(row?.nhan_tu ?? row?.bat_dau, row?.nhan_den ?? row?.gio_tra, bayGio);
}

/**
 * Một dòng danh sách suất → payload FE (§5.1).
 *
 * `nhan_tu` / `nhan_den` = cửa sổ nhận phòng của **cả suất** (`bat_dau` / `gio_tra` do SQL gom);
 * `nhan_duoc` = giờ server đang nằm trong cửa sổ đó, `ly_do_khoa` nêu lý do khi bị khoá
 * (`CHUA_TOI` / `QUA_GIO_RA` / `null`) — `CI-30`.
 */
function toSuatItem(row, bayGio = new Date()) {
  const cuaSo = trangThaiCuaSoSuat(row, bayGio);
  return {
    hdks_ma: row.hdks_ma,
    don_vi: Number(row.pdd_donvi),
    phong_ma: row.phong_ma,
    phong_so: row.phong_so ?? null,
    phong_ten: row.ban_ten ?? null,
    phong_succhua: row.phong_succhua === null ? null : Number(row.phong_succhua),
    hdks_tenkhach: row.hdks_tenkhach,
    hdks_sdt: row.hdks_sdt,
    hdks_trangthai_tt: row.hdks_trangthai_tt,
    trang_thai: row.trang_thai,
    co_hom_nay: row.co_hom_nay === true,
    bat_dau: row.bat_dau ?? null,
    gio_tra: row.gio_tra ?? null,
    nhan_tu: row.nhan_tu ?? row.bat_dau ?? null,
    nhan_den: row.nhan_den ?? row.gio_tra ?? null,
    nhan_duoc: cuaSo.trang_thai === TRANG_THAI_CUA_SO.TRONG,
    ly_do_khoa: cuaSo.trang_thai === TRANG_THAI_CUA_SO.TRONG ? null : cuaSo.trang_thai,
    tre_gio: Number(row.tre_gio) || 0,
    khung_gio: Array.isArray(row.khung_gio) ? row.khung_gio : [],
    // Danh sách lễ tân chỉ trả **tên người đại diện** + cờ đã khai, không trả giấy tờ (CI-25).
    checkin: row.cki_luc
      ? {
          luc: row.cki_luc,
          so_khach: Number(row.cki_so_khach) || 0,
          ghi_chu: row.cki_ghi_chu ?? null,
          khach_dai_dien: row.khach_dai_dien ?? null,
          da_khai_khach: Number(row.so_khach_khai) > 0,
        }
      : null,
    checkout: row.cko_luc
      ? {
          luc: row.cko_luc,
          ghi_chu: row.cko_ghi_chu ?? null,
        }
      : null,
    canh_bao: canhBaoCuaSuat(row),
  };
}

/** Một dòng `checkin_hdks` → payload FE, kèm khách lưu trú vừa ghi (CI-21). */
function toCheckinItem(row, khach = []) {
  return {
    don_vi: Number(row.pdd_donvi),
    so_khach: Number(row.cki_so_khach) || 0,
    luc: row.cki_luc,
    ghi_chu: row.cki_ghi_chu ?? null,
    khach,
  };
}

/** Gom khách theo suất để gắn vào payload sau khi ghi (một nguồn: `toKhachItem`). */
function gomKhachTheoSuat(rows = []) {
  const theoSuat = new Map();
  for (const row of rows) {
    const donVi = Number(row.pdd_donvi);
    if (!theoSuat.has(donVi)) theoSuat.set(donVi, []);
    theoSuat.get(donVi).push(toKhachItem(row));
  }
  return theoSuat;
}

const CheckinKSService = {
  /**
   * Danh sách suất phòng của một ngày + tổng quan + phân trang server.
   * @param {string} ksMa mã khách sạn từ token
   * @param {object} query kết quả `validateLeTanQuery`
   */
  getPage: async (ksMa, query) => {
    // Đơn quá hạn giữ chỗ phải biến khỏi danh sách trước khi đọc (UC-KH-THANHTOAN-01).
    await ThanhToanService.quetDonQuaHan();

    const bayGio = new Date();
    const ngay = query.ngay || formatDateOnly(bayGio);
    const boLoc = { ...query, ngay, bayGio };

    const [rows, total, tongQuan, khungGioRows] = await Promise.all([
      CheckinKSModel.getSuatPage(ksMa, boLoc),
      CheckinKSModel.countSuat(ksMa, boLoc),
      CheckinKSModel.getTongQuan(ksMa, boLoc),
      CheckinKSModel.getKhungGio(ksMa),
    ]);

    return {
      items: rows.map((row) => toSuatItem(row, bayGio)),
      meta: {
        ...buildMeta(boLoc, total),
        ngay,
        gio_server: bayGio.toISOString(),
        khung_gio: khungGioRows.map(moTaKhungGio),
        tong_quan: tongQuan,
      },
    };
  },

  /**
   * Nhận phòng một hay nhiều suất của **một** đơn (CI-11), kèm khách lưu trú của từng suất.
   * Mọi bước kiểm và ghi nằm trong cùng transaction: một suất/khách lỗi ⇒ không ghi gì.
   * Ngoài **cửa sổ nhận phòng** của suất (sớm hơn giờ vào / bằng-quá giờ trả) ⇒ `409` (CI-30).
   *
   * @param {string} ksMa
   * @param {string} hdksMa
   * @param {{suat:Array<{donVi:number, khach:object[], soKhach:number}>, ghiChu:string|null}} body
   */
  checkin: async (ksMa, hdksMa, body) => {
    await ThanhToanService.quetDonQuaHan();

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const don = await CheckinKSModel.khoaDon(client, hdksMa);
      if (!don || don.ks_ma !== ksMa) throw AppError.notFound('Không tìm thấy đơn');
      if (don.ttd_ma === TTD_DA_HUY) {
        throw new AppError('CONFLICT', 409, 'Đơn đã huỷ, không nhận phòng được');
      }
      if (don.hdks_trangthai_tt === TT_HOAN_TIEN) {
        throw new AppError('CONFLICT', 409, 'Đơn đã hoàn tiền, không nhận phòng được');
      }
      if (don.hdks_trangthai_tt !== TT_DA_THANH_TOAN) {
        throw new AppError('CONFLICT', 409, 'Đơn chưa thanh toán nên chưa nhận phòng được');
      }

      const suatCuaDon = await CheckinKSModel.getSuatCuaDon(client, hdksMa);
      if (!suatCuaDon.length) {
        throw new AppError(
          'CONFLICT',
          409,
          'Đơn chưa được gán phòng vật lý, không nhận phòng được'
        );
      }

      const theoDonVi = new Map();
      for (const row of suatCuaDon) {
        const donVi = Number(row.pdd_donvi);
        if (!theoDonVi.has(donVi)) theoDonVi.set(donVi, []);
        theoDonVi.get(donVi).push(row);
      }

      const daNhan = await CheckinKSModel.getCheckinCuaDon(client, hdksMa);
      const daNhanSet = new Set(daNhan.map((row) => Number(row.pdd_donvi)));

      const ngoaiDon = body.suat.filter((item) => !theoDonVi.has(item.donVi));
      if (ngoaiDon.length) {
        throw AppError.validation(
          ngoaiDon.map((item) => ({
            field: 'suat',
            message: `Suất ${item.donVi} không thuộc đơn này`,
          })),
          'Suất phòng không thuộc đơn này'
        );
      }

      const daCoRoi = body.suat.find((item) => daNhanSet.has(item.donVi));
      if (daCoRoi) {
        throw new AppError(
          'CONFLICT',
          409,
          `Suất ${daCoRoi.donVi} của đơn ${hdksMa} đã nhận phòng`
        );
      }

      // Cửa sổ nhận phòng: chỉ nhận từ mốc vào **sớm nhất** tới **trước** mốc trả muộn nhất của
      // suất (tính trên mọi khung giờ của suất, kể cả khung qua đêm) — CI-30. Không cho nhận
      // sớm và không cho nhận sau giờ trả; tính bằng giờ server, không nhận giờ từ client.
      const bayGioNhan = new Date();
      for (const item of body.suat) {
        const cuaSo = cuaSoNhanPhong(theoDonVi.get(item.donVi) || [], bayGioNhan);
        if (cuaSo.trang_thai === TRANG_THAI_CUA_SO.CHUA_TOI) {
          throw new AppError(
            'CONFLICT',
            409,
            `Suất ${item.donVi} của đơn ${hdksMa}: chưa tới giờ nhận phòng (từ ${moTaMoc(
              cuaSo.batDau
            )})`
          );
        }
        if (cuaSo.trang_thai === TRANG_THAI_CUA_SO.QUA_GIO_RA) {
          throw new AppError(
            'CONFLICT',
            409,
            `Suất ${item.donVi} của đơn ${hdksMa}: đã quá giờ trả phòng (${moTaMoc(
              cuaSo.ketThuc
            )}), không nhận phòng được`
          );
        }
      }

      // Chỉ chặn khi phòng vật lý đang bị **đơn khác** đã thanh toán, chưa huỷ chiếm chồng giờ.
      const chonSet = new Set(body.suat.map((item) => item.donVi));
      const trungPhong = await CheckinKSModel.getSuatTrungPhong(client, hdksMa);
      const xungDot = trungPhong.find(
        (row) =>
          chonSet.has(Number(row.pdd_donvi)) &&
          row.hdks_trangthai_tt === TT_DA_THANH_TOAN &&
          row.ttd_khac !== TTD_DA_HUY
      );
      if (xungDot) {
        const phongSo = theoDonVi.get(Number(xungDot.pdd_donvi))[0]?.phong_so || 'này';
        throw new AppError(
          'CONFLICT',
          409,
          `Phòng ${phongSo} đang có đơn ${xungDot.hdks_khac} dùng lúc ${xungDot.vao_khac}–${xungDot.ra_khac}`
        );
      }

      await CheckinKSModel.insertNhieu(client, {
        hdksMa,
        ksMa,
        suat: body.suat,
        ghiChu: body.ghiChu,
      });

      const sauKhiGhi = await CheckinKSModel.getCheckinCuaDon(client, hdksMa);
      const khachRows = await CheckinKSModel.getKhachCuaDon(client, hdksMa);
      await client.query('COMMIT');

      const khachTheoSuat = gomKhachTheoSuat(khachRows);
      const bayGio = new Date();
      const checkin = sauKhiGhi
        .filter((row) => chonSet.has(Number(row.pdd_donvi)))
        .map((row) =>
          toCheckinItem(row, khachTheoSuat.get(Number(row.pdd_donvi)) || [])
        );

      // Cảnh báo chỉ để hiển thị, không chặn (CI-09). `SOM_GIO` **không còn sinh ra** vì lượt
      // nhận phòng ngoài cửa sổ đã bị chặn `409` (CI-30).
      const canhBao = [];
      for (const item of body.suat) {
        const rows = theoDonVi.get(item.donVi) || [];
        const { qua_gio: quaGio } = canhBaoThoiGian({
          batDau: mocSomNhat(rows),
          bayGio,
        });
        if (quaGio) {
          canhBao.push({ don_vi: item.donVi, loai: CANH_BAO_SUAT.QUA_GIO, so_phut: quaGio });
        }

        const sucChua = Number(rows[0]?.phong_succhua) || 0;
        if (sucChua && item.khach.length > sucChua) {
          canhBao.push({
            don_vi: item.donVi,
            loai: CANH_BAO_SUAT.VUOT_SUC_CHUA,
            so_khach: item.khach.length,
            suc_chua: sucChua,
          });
        }
      }

      return { hdks_ma: hdksMa, checkin, canh_bao: canhBao };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /**
   * Sửa **toàn bộ** danh sách khách của một suất đang ở (CI-24).
   * Suất chưa nhận / đã trả ⇒ `409`; đơn huỷ/hoàn tiền ⇒ `409`; khách sạn khác ⇒ `404`.
   * `cki_so_khach` cập nhật theo số khách mới trong cùng transaction.
   *
   * @param {string} ksMa
   * @param {string} hdksMa
   * @param {number} donVi
   * @param {{khach:object[]}} body kết quả `validateKhachBody`
   */
  suaKhach: async (ksMa, hdksMa, donVi, body) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const don = await CheckinKSModel.khoaDon(client, hdksMa);
      if (!don || don.ks_ma !== ksMa) throw AppError.notFound('Không tìm thấy đơn');
      if (don.ttd_ma === TTD_DA_HUY) {
        throw new AppError('CONFLICT', 409, 'Đơn đã huỷ, không sửa khách được');
      }
      if (don.hdks_trangthai_tt === TT_HOAN_TIEN) {
        throw new AppError('CONFLICT', 409, 'Đơn đã hoàn tiền, không sửa khách được');
      }

      // `donVi` phải là suất **của đơn này** (E5 - 422); chỉ khi suất thuộc đơn mà chưa
      // nhận phòng mới là E16 - 409, để giao diện báo đúng việc cần làm.
      const suatCuaDon = await CheckinKSModel.getSuatCuaDon(client, hdksMa);
      if (!suatCuaDon.some((item) => Number(item.pdd_donvi) === donVi)) {
        throw AppError.validation(
          [{ field: 'donVi', message: `Suất ${donVi} không thuộc đơn này` }],
          'Suất phòng không thuộc đơn này'
        );
      }

      const row = await CheckinKSModel.getCheckinCuaSuat(client, hdksMa, donVi);
      if (!row) {
        throw new AppError(
          'CONFLICT',
          409,
          `Suất ${donVi} chưa nhận phòng nên chưa sửa khách được`
        );
      }
      if (row.cko_luc) {
        throw new AppError(
          'CONFLICT',
          409,
          `Suất ${donVi} đã trả phòng, huỷ trả phòng trước khi sửa khách`
        );
      }

      const daGhi = await CheckinKSModel.thayKhach(client, {
        hdksMa,
        donVi,
        khach: body.khach,
      });
      const khachRows = await CheckinKSModel.getKhachCuaDon(client, hdksMa);
      await client.query('COMMIT');

      return {
        hdks_ma: hdksMa,
        don_vi: donVi,
        so_khach: Number(daGhi?.cki_so_khach) || body.khach.length,
        luc_cap_nhat: daGhi?.cki_capnhat ?? null,
        khach: (gomKhachTheoSuat(khachRows).get(Number(donVi)) || []).map((item) => ({
          ...item,
        })),
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /**
   * Trả phòng một hay nhiều suất của **một** đơn (CI-13..CI-16).
   * Điều kiện: đơn đã thanh toán, chưa huỷ/hoàn tiền, suất **đã nhận** và **chưa trả**.
   * Trả sớm luôn được (CI-15); mọi kiểm tra + ghi nằm trong cùng transaction.
   *
   * @param {string} ksMa
   * @param {string} hdksMa
   * @param {{suat:Array<{donVi:number}>, ghiChu:string|null}} body
   */
  checkout: async (ksMa, hdksMa, body) => {
    await ThanhToanService.quetDonQuaHan();

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const don = await CheckinKSModel.khoaDon(client, hdksMa);
      if (!don || don.ks_ma !== ksMa) throw AppError.notFound('Không tìm thấy đơn');
      if (don.ttd_ma === TTD_DA_HUY) {
        throw new AppError('CONFLICT', 409, 'Đơn đã huỷ, không trả phòng được');
      }
      if (don.hdks_trangthai_tt === TT_HOAN_TIEN) {
        throw new AppError('CONFLICT', 409, 'Đơn đã hoàn tiền, không trả phòng được');
      }
      if (don.hdks_trangthai_tt !== TT_DA_THANH_TOAN) {
        throw new AppError('CONFLICT', 409, 'Đơn chưa thanh toán nên chưa trả phòng được');
      }

      const suatCuaDon = await CheckinKSModel.getSuatCuaDon(client, hdksMa);
      if (!suatCuaDon.length) {
        throw new AppError(
          'CONFLICT',
          409,
          'Đơn chưa được gán phòng vật lý, không trả phòng được'
        );
      }

      const theoDonVi = new Set(suatCuaDon.map((row) => Number(row.pdd_donvi)));
      const ngoaiDon = body.suat.filter((item) => !theoDonVi.has(item.donVi));
      if (ngoaiDon.length) {
        throw AppError.validation(
          ngoaiDon.map((item) => ({
            field: 'suat',
            message: `Suất ${item.donVi} không thuộc đơn này`,
          })),
          'Suất phòng không thuộc đơn này'
        );
      }

      // Khoá từng dòng nhận phòng: chưa nhận / đã trả đều không trả tiếp được.
      for (const item of body.suat) {
        const row = await CheckinKSModel.getCheckinCuaSuat(client, hdksMa, item.donVi);
        if (!row) {
          throw new AppError(
            'CONFLICT',
            409,
            `Suất ${item.donVi} chưa nhận phòng nên chưa trả phòng được`
          );
        }
        if (row.cko_luc) {
          throw new AppError('CONFLICT', 409, `Suất ${item.donVi} của đơn ${hdksMa} đã trả phòng`);
        }
      }

      const daGhi = await CheckinKSModel.updateCheckout(client, {
        hdksMa,
        ksMa,
        suat: body.suat,
        ghiChu: body.ghiChu,
      });
      if (daGhi.length !== body.suat.length) {
        throw new AppError('CONFLICT', 409, 'Suất phòng vừa thay đổi, vui lòng tải lại');
      }

      // Trả **đủ** mọi suất ⇒ đơn hoàn thành: ghi mốc `TTD03` trong **cùng** transaction
      // (`DH-03`). Đơn quá ngày mà chưa trả suất nào do sweep `danhDauHoanThanhQuaNgay` lo
      // (`DH-04`), nên ở đây chỉ xét nhánh "đã trả hết".
      if (don.ttd_ma !== TTD_HOAN_THANH) {
        const conLai = await CheckinKSModel.demSuatChuaTra(client, hdksMa);
        if (conLai === 0) {
          await CheckinKSModel.insertTrangThaiHeThong(client, {
            hdksMa,
            ttdMa: TTD_HOAN_THANH,
            ghiChu: `${GHI_CHU_HE_THONG_TTD03} đã trả đủ các suất phòng`,
          });
        }
      }

      await client.query('COMMIT');

      return {
        hdks_ma: hdksMa,
        checkout: daGhi.map((row) => ({
          don_vi: Number(row.pdd_donvi),
          luc: row.cko_luc,
          ghi_chu: row.cko_ghi_chu ?? null,
        })),
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /**
   * Huỷ trả phòng một suất (CI-19): chỉ khi suất **đã trả** và **chưa có** nhận xét phòng.
   * Suất chưa nhận / chưa trả ⇒ `404`; đã có đánh giá ⇒ `409`.
   */
  huyCheckout: async (ksMa, hdksMa, donVi) => {
    await ThanhToanService.quetDonQuaHan();

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const don = await CheckinKSModel.khoaDon(client, hdksMa);
      if (!don || don.ks_ma !== ksMa) throw AppError.notFound('Không tìm thấy đơn');

      const row = await CheckinKSModel.getCheckinCuaSuat(client, hdksMa, donVi);
      if (!row) throw AppError.notFound('Suất phòng chưa nhận phòng');
      if (!row.cko_luc) throw AppError.notFound('Suất phòng chưa trả phòng');

      if (await CheckinKSModel.coDanhGiaPhongCuaSuat(client, hdksMa, donVi)) {
        throw new AppError(
          'CONFLICT',
          409,
          'Phòng đã được khách đánh giá nên không huỷ trả phòng được'
        );
      }

      await CheckinKSModel.xoaCheckout(client, hdksMa, donVi, ksMa);

      // Đơn rời khỏi "Hoàn thành" khi còn suất chưa trả (`DH-05`). Nếu đơn **đã qua ngày**
      // thì lần quét kế tiếp sẽ ghi lại `TTD03` — đúng luật `DH-04` (quá ngày = hoàn thành).
      if (don.ttd_ma === TTD_HOAN_THANH) {
        await CheckinKSModel.xoaTrangThaiHeThong(client, hdksMa, TTD_HOAN_THANH);
      }

      await client.query('COMMIT');

      return { hdks_ma: hdksMa, don_vi: donVi, da_xoa: true };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  /**
   * Huỷ nhận phòng một suất (CI-10).
   * Suất chưa nhận ⇒ `404`; đơn của khách sạn khác ⇒ `404` như không tồn tại.
   * Suất **đã trả phòng** ⇒ `409`: huỷ trả phòng trước để không xoá mất dấu trả phòng (CI-19).
   * Khách lưu trú của suất bị xoá theo FK `ON DELETE CASCADE` (CI-23).
   */
  huyCheckin: async (ksMa, hdksMa, donVi) => {
    await ThanhToanService.quetDonQuaHan();

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const don = await CheckinKSModel.khoaDon(client, hdksMa);
      if (!don || don.ks_ma !== ksMa) throw AppError.notFound('Không tìm thấy đơn');

      const row = await CheckinKSModel.getCheckinCuaSuat(client, hdksMa, donVi);
      if (!row) throw AppError.notFound('Suất phòng chưa nhận phòng');
      if (row.cko_luc) {
        throw new AppError(
          'CONFLICT',
          409,
          'Suất phòng đã trả phòng, huỷ trả phòng trước khi huỷ nhận phòng'
        );
      }

      await CheckinKSModel.xoaCheckin(client, hdksMa, donVi, ksMa);
      await client.query('COMMIT');

      return { hdks_ma: hdksMa, don_vi: donVi, da_xoa: true };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
};

module.exports = CheckinKSService;
