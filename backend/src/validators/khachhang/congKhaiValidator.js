// src/validators/khachhang/congKhaiValidator.js
const { AppError } = require('../../shared/errors/AppError');
const { parsePaging } = require('../../shared/utils/paging');
const { formatDateOnly, nextDateOnly } = require('../../shared/utils/dateOnly');
const { str, readInt, readDate } = require('../common');

const TU_KHOA_MAX = 50;
const MA_TINH_MAX = 10;
const MA_PHONG_MAX = 10;
const MA_KHACHSAN_MAX = 10;
const MA_DANH_MUC_MAX = 10;
const SO_NGAY_MIN = 1;
const SO_NGAY_MAX = 30;
const SO_NGAY_MAC_DINH = 14;
/** Khoảng ngày tối đa của một lần tìm phòng (UC-KH-TIMKIEM-01 §4). */
const SO_NGAY_TIM_KIEM_MAX = 30;
const SO_NGUOI_MAX = 50;
const SO_PHONG_MAX = 10;

/** Mã nghiệp vụ dạng chuỗi (`KS00000002`, `DMP0000005`): chữ, số, gạch dưới. */
const MA_HOP_LE = /^[A-Za-z0-9_]+$/;

function fail(errors) {
  throw new AppError('VALIDATION_ERROR', 422, 'Dữ liệu không hợp lệ', errors);
}

/**
 * Đọc một ngày `YYYY-MM-DD` và kiểm thêm **ngày có thật trong lịch**:
 * `new Date('2026-02-31')` vẫn ra một mốc hợp lệ (03/03) nên phải so lại chuỗi.
 *
 * @returns {string|null} `null` khi không gửi hoặc ngày sai (đã đẩy lỗi)
 */
function docNgay(errors, field, raw) {
  const ngay = readDate(errors, field, raw);
  if (!ngay) return null;

  const moc = new Date(`${ngay}T00:00:00`);
  if (Number.isNaN(moc.getTime()) || formatDateOnly(moc) !== ngay) {
    errors.push({ field, message: 'Ngày không tồn tại trong lịch' });
    return null;
  }
  return ngay;
}

/** Số ngày của khoảng `[nhan, tra)`, tính theo UTC để không lệch vì giờ mùa hè. */
function soNgayGiua(nhan, tra) {
  return Math.round((Date.parse(`${tra}T00:00:00Z`) - Date.parse(`${nhan}T00:00:00Z`)) / 86400000);
}

/**
 * Query danh sách phòng công khai: phân trang + tìm theo tên phòng/khách sạn + lọc tỉnh.
 * `ks`/`dmp` là filter của trang khách sạn (tab Phòng, UC-KH-KHACHSAN-01 §4).
 * `nhan`/`tra`/`soNguoi`/`soPhong` là bộ lọc thanh tìm kiếm (UC-KH-TIMKIEM-01 §4).
 * `page`/`pageSize` do `parsePaging` kẹp về khoảng hợp lệ (API-07).
 *
 * Ngày nhận và ngày trả phải đi **cùng cặp**; nhận = trả nghĩa là tìm trong đúng ngày đó
 * (sản phẩm bán theo khung giờ, không bán theo đêm). `tra` trả ra luôn **lớn hơn** `nhan`
 * để model sinh đúng danh sách ngày `[nhan, tra)`.
 */
function validatePhongCongKhaiListQuery(query = {}) {
  const errors = [];

  const q = str(query.q);
  if (q.length > TU_KHOA_MAX) {
    errors.push({ field: 'q', message: `Từ khoá tối đa ${TU_KHOA_MAX} ký tự` });
  }

  const tinh = str(query.tinh);
  if (tinh.length > MA_TINH_MAX) {
    errors.push({ field: 'tinh', message: 'Mã tỉnh không hợp lệ' });
  }

  const ks = str(query.ks);
  if (ks.length > MA_KHACHSAN_MAX || (ks && !MA_HOP_LE.test(ks))) {
    errors.push({ field: 'ks', message: 'Mã khách sạn không hợp lệ' });
  }

  const dmp = str(query.dmp);
  if (dmp.length > MA_DANH_MUC_MAX || (dmp && !MA_HOP_LE.test(dmp))) {
    errors.push({ field: 'dmp', message: 'Mã danh mục không hợp lệ' });
  }

  let nhan = docNgay(errors, 'nhan', query.nhan);
  let tra = docNgay(errors, 'tra', query.tra);
  let soNgay = 0;

  if (nhan && !tra) {
    errors.push({ field: 'tra', message: 'Chọn ngày trả phòng' });
  }
  if (!nhan && tra) {
    errors.push({ field: 'nhan', message: 'Chọn ngày nhận phòng' });
  }

  if (nhan && tra) {
    if (nhan < formatDateOnly(new Date())) {
      errors.push({ field: 'nhan', message: 'Ngày nhận phòng không được trước hôm nay' });
    }

    if (tra < nhan) {
      errors.push({ field: 'tra', message: 'Ngày trả phòng phải sau hoặc bằng ngày nhận' });
      tra = null;
    } else {
      // Nhận = trả ⇒ tìm trong đúng ngày đó (1 ngày), không phải khoảng rỗng.
      soNgay = tra === nhan ? 1 : soNgayGiua(nhan, tra);
      tra = tra === nhan ? nextDateOnly(nhan) : tra;

      if (soNgay > SO_NGAY_TIM_KIEM_MAX) {
        errors.push({
          field: 'tra',
          message: `Khoảng ngày tối đa ${SO_NGAY_TIM_KIEM_MAX} ngày`,
        });
      }
    }
  }

  const soNguoi = readInt(errors, 'soNguoi', query.soNguoi, { min: 1, max: SO_NGUOI_MAX });
  const soPhong = readInt(errors, 'soPhong', query.soPhong, { min: 1, max: SO_PHONG_MAX });

  if (errors.length) fail(errors);

  return {
    ...parsePaging(query),
    q: q || null,
    tinh: tinh || null,
    ks: ks || null,
    dmp: dmp || null,
    nhan: nhan || null,
    tra: tra || null,
    soNgay,
    soNguoi: soNguoi ?? null,
    soPhong: soPhong ?? null,
  };
}

/** `:phongMa` trên URL: chỉ chữ, số, gạch dưới, tối đa 10 ký tự (khớp varchar(10)). */
function validatePhongMaParam(raw) {
  const value = str(raw);
  if (!value) {
    fail([{ field: 'phongMa', message: 'Thiếu mã phòng' }]);
  }
  if (value.length > MA_PHONG_MAX || !MA_HOP_LE.test(value)) {
    fail([{ field: 'phongMa', message: 'Mã phòng không hợp lệ' }]);
  }
  return value;
}

/** `:ksMa` trên URL (trang khách sạn): như `:phongMa` nhưng khớp `khachsan.ks_ma` varchar(10). */
function validateKsMaParam(raw) {
  const value = str(raw);
  if (!value) {
    fail([{ field: 'ksMa', message: 'Thiếu mã khách sạn' }]);
  }
  if (value.length > MA_KHACHSAN_MAX || !MA_HOP_LE.test(value)) {
    fail([{ field: 'ksMa', message: 'Mã khách sạn không hợp lệ' }]);
  }
  return value;
}

/** Query trang chi tiết: `soNgay` 1..30, mặc định 14. */
function validateChiTietPhongQuery(query = {}) {
  const errors = [];
  const soNgay = readInt(errors, 'soNgay', query.soNgay, {
    min: SO_NGAY_MIN,
    max: SO_NGAY_MAX,
  });
  if (errors.length) fail(errors);
  return { soNgay: soNgay ?? SO_NGAY_MAC_DINH };
}

/**
 * Query tab “Dịch vụ” của trang khách sạn: phân trang + lọc theo danh mục dịch vụ.
 * `dmdvks` rỗng ⇒ tất cả dịch vụ của khách sạn.
 */
function validateDichVuKhachSanQuery(query = {}) {
  const errors = [];

  const dmdvks = str(query.dmdvks);
  if (dmdvks.length > MA_DANH_MUC_MAX || (dmdvks && !MA_HOP_LE.test(dmdvks))) {
    errors.push({ field: 'dmdvks', message: 'Mã danh mục dịch vụ không hợp lệ' });
  }

  if (errors.length) fail(errors);

  return {
    ...parsePaging(query),
    dmdvks: dmdvks || null,
  };
}

/**
 * Query gợi ý điểm đến (`GET /api/cong-khai/diem-den?q=`).
 * `q` rỗng ⇒ trả gợi ý mặc định (service giới hạn số mục).
 */
function validateDiemDenQuery(query = {}) {
  const errors = [];
  const q = str(query.q);
  if (q.length > TU_KHOA_MAX) {
    errors.push({ field: 'q', message: `Từ khoá tối đa ${TU_KHOA_MAX} ký tự` });
  }
  if (errors.length) fail(errors);
  return { q };
}

module.exports = {
  validatePhongCongKhaiListQuery,
  validatePhongMaParam,
  validateKsMaParam,
  validateChiTietPhongQuery,
  validateDichVuKhachSanQuery,
  validateDiemDenQuery,
  SO_NGAY_MAC_DINH,
  SO_NGAY_TIM_KIEM_MAX,
};
