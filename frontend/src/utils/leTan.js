// src/utils/leTan.js
/**
 * Hàm thuần cho màn "Lễ tân - nhận phòng / trả phòng" (UC-KS-CHECKIN-01, UC-KS-TRAPHONG-01).
 * Chỉ đổi nhãn/màu và mô tả dữ liệu BE đã trả — không gọi API, không đọc state
 * (FE-CP-01).
 */

import { formatNgay, formatThoiDiem } from './donDatPhong';
import { gioPhut, ngayCong, ngayIso } from './traCuuPhong';

/** Số khách tối đa một suất — khớp `CI_SO_KHACH_TOI_DA` bên backend. */
export const SO_KHACH_TOI_DA = 20;

/**
 * Số khách tối đa **khai được** cho một suất (`CI-26`): sức chứa phòng
 * (`phong.phong_succhua`), nhưng không quá trần 20 khách/suất.
 *
 * Phòng chưa khai sức chứa ⇒ chỉ còn trần 20. Server vẫn nhận tới 20 khách và chỉ
 * cảnh báo `VUOT_SUC_CHUA` (`CI-09`); con số này chỉ dùng để **tắt nút Thêm khách**.
 */
export const soKhachToiDaSuat = (suat) => {
  const sucChua = Number(suat?.phong_succhua);
  if (!Number.isFinite(sucChua) || sucChua <= 0) return SO_KHACH_TOI_DA;
  return Math.min(SO_KHACH_TOI_DA, Math.trunc(sucChua));
};

/** Giới hạn trường khách lưu trú — khớp hằng số `CI_*` của backend (CI-21). */
export const HOTEN_TOI_DA = 50;
export const GIAYTO_TOI_DA = 20;
export const QUOCTICH_TOI_DA = 50;
export const DIACHI_TOI_DA = 200;
export const QUOCTICH_MAC_DINH = 'Việt Nam';

/** Loại giấy tờ — khớp CHECK `ckk_loaigiayto`. */
export const LOAI_GIAY_TO = {
  CCCD: 'CCCD',
  HOCHIEU: 'HOCHIEU',
  KHAC: 'KHAC',
};

export const NHAN_LOAI_GIAY_TO = {
  [LOAI_GIAY_TO.CCCD]: 'CCCD',
  [LOAI_GIAY_TO.HOCHIEU]: 'Hộ chiếu',
  [LOAI_GIAY_TO.KHAC]: 'Giấy tờ khác',
};

export const DS_LOAI_GIAY_TO = Object.values(LOAI_GIAY_TO).map((value) => ({
  value,
  label: NHAN_LOAI_GIAY_TO[value],
}));

/** Giới tính — khớp CHECK `ckk_gioitinh`. */
export const GIOI_TINH = {
  NAM: 'NAM',
  NU: 'NU',
  KHAC: 'KHAC',
};

export const NHAN_GIOI_TINH = {
  [GIOI_TINH.NAM]: 'Nam',
  [GIOI_TINH.NU]: 'Nữ',
  [GIOI_TINH.KHAC]: 'Khác',
};

export const DS_GIOI_TINH = Object.values(GIOI_TINH).map((value) => ({
  value,
  label: NHAN_GIOI_TINH[value],
}));

/** Một khách trống cho biểu mẫu khai khách lúc nhận phòng (CI-21). */
export const taoKhachTrong = () => ({
  hoTen: '',
  loaiGiayTo: LOAI_GIAY_TO.CCCD,
  soGiayTo: '',
  ngaySinh: '',
  gioiTinh: GIOI_TINH.NAM,
  quocTich: QUOCTICH_MAC_DINH,
  queQuan: '',
  thuongTru: '',
});

/** Khách đã lưu (payload `phongVatLy[].khach`) → dữ liệu biểu mẫu để sửa (CI-24). */
export const khachTuDuLieu = (khach = {}) => ({
  hoTen: khach.ho_ten ?? '',
  loaiGiayTo: khach.loai_giay_to || LOAI_GIAY_TO.CCCD,
  soGiayTo: khach.so_giay_to ?? '',
  ngaySinh: khach.ngay_sinh ?? '',
  gioiTinh: khach.gioi_tinh || GIOI_TINH.NAM,
  quocTich: khach.quoc_tich || QUOCTICH_MAC_DINH,
  queQuan: khach.que_quan ?? '',
  thuongTru: khach.thuong_tru ?? '',
});

/** Biểu mẫu → payload gửi BE (trim, điền mặc định — đúng hợp đồng `validateCheckinBody`). */
export const khachGuiLen = (khach = {}) => ({
  hoTen: String(khach.hoTen ?? '').trim(),
  loaiGiayTo: khach.loaiGiayTo || LOAI_GIAY_TO.CCCD,
  soGiayTo: String(khach.soGiayTo ?? '').trim(),
  ngaySinh: khach.ngaySinh || '',
  gioiTinh: khach.gioiTinh || GIOI_TINH.NAM,
  quocTich: String(khach.quocTich ?? '').trim() || QUOCTICH_MAC_DINH,
  queQuan: String(khach.queQuan ?? '').trim(),
  thuongTru: String(khach.thuongTru ?? '').trim(),
});

/** Nhãn trường bắt buộc của một khách — dùng cho kiểm nhanh phía FE (CI-21). */
const NHAN_TRUONG_KHACH = [
  ['hoTen', 'họ tên'],
  ['soGiayTo', 'số giấy tờ'],
  ['ngaySinh', 'ngày sinh'],
  ['queQuan', 'quê quán'],
  ['thuongTru', 'thường trú'],
];

/** Trả về nhãn các trường còn trống của một khách; `[]` khi đã đủ. */
export const truongKhachThieu = (khach = {}) =>
  NHAN_TRUONG_KHACH.filter(([field]) => !String(khach[field] ?? '').trim()).map(
    ([, nhan]) => nhan
  );

/** Định dạng số giấy tờ — khớp `checkinKSValidator` (CI-21, CI-27). */
const CCCD_RE = /^\d{12}$/;
const HOCHIEU_RE = /^[A-Za-z0-9]{6,12}$/;
const GIAY_TO_KHAC_MIN = 3;

/**
 * Lỗi **định dạng** của một khách, báo ngay trên giao diện (`CI-27`).
 * Chỉ xét trường đã nhập — trường trống do `truongKhachThieu` lo; server vẫn kiểm lại (E15).
 *
 * @returns {Record<string, string>} `{soGiayTo?, ngaySinh?}` → câu báo lỗi
 */
export const loiDinhDangKhach = (khach = {}) => {
  const loi = {};

  const soGiayTo = String(khach.soGiayTo ?? '').trim();
  if (soGiayTo) {
    const loai = khach.loaiGiayTo || LOAI_GIAY_TO.CCCD;
    if (loai === LOAI_GIAY_TO.CCCD && !CCCD_RE.test(soGiayTo)) {
      loi.soGiayTo = 'CCCD phải gồm đúng 12 chữ số';
    } else if (loai === LOAI_GIAY_TO.HOCHIEU && !HOCHIEU_RE.test(soGiayTo)) {
      loi.soGiayTo = 'Hộ chiếu phải gồm 6–12 chữ/số';
    } else if (loai === LOAI_GIAY_TO.KHAC && soGiayTo.length < GIAY_TO_KHAC_MIN) {
      loi.soGiayTo = `Giấy tờ khác phải có ít nhất ${GIAY_TO_KHAC_MIN} ký tự`;
    }
  }

  const ngaySinh = String(khach.ngaySinh ?? '').trim();
  if (ngaySinh && ngaySinh > ngayIso()) {
    loi.ngaySinh = 'Ngày sinh không được ở tương lai';
  }

  return loi;
};

/**
 * `errors[]` của `POST .../checkin` → câu hiển thị có **vị trí** (`CI-28`):
 * `suat[0].khach[1].soGiayTo` ⇒ `Suất 1 · khách 2: CCCD phải gồm đúng 12 chữ số`.
 *
 * @param {{message?: string, errors?: Array<{field?: string, message?: string}>}} apiError
 * @param {Array<{don_vi: number}>} suats suất **đúng thứ tự** đã gửi trong request
 */
export const moTaLoiCheckin = (apiError, suats = []) => {
  const ds = Array.isArray(apiError?.errors) ? apiError.errors : [];
  const nhanSuat = (index) => {
    const donVi = suats[index]?.don_vi;
    return donVi ? `Suất ${donVi}` : `Suất thứ ${index + 1}`;
  };

  const cau = [];
  for (const item of ds) {
    const field = String(item?.field ?? '');
    const message = String(item?.message ?? '').trim();
    if (!message) continue;

    const khopKhach = /^suat\[(\d+)\]\.khach\[(\d+)\]/.exec(field);
    if (khopKhach) {
      cau.push(
        `${nhanSuat(Number(khopKhach[1]))} · khách ${Number(khopKhach[2]) + 1}: ${message}`
      );
      continue;
    }

    const khopSuat = /^suat\[(\d+)\]/.exec(field);
    if (khopSuat) {
      cau.push(`${nhanSuat(Number(khopSuat[1]))}: ${message}`);
      continue;
    }

    cau.push(message);
  }

  return cau.length ? cau.join('; ') : apiError?.message || 'Không gửi được yêu cầu';
};

/**
 * `errors[]` của `PUT .../checkin/:donVi/khach` → câu hiển thị có vị trí khách (`CI-28`).
 * Trường trong response có dạng `khach[1].soGiayTo`.
 */
export const moTaLoiKhach = (apiError) => {
  const ds = Array.isArray(apiError?.errors) ? apiError.errors : [];

  const cau = [];
  for (const item of ds) {
    const field = String(item?.field ?? '');
    const message = String(item?.message ?? '').trim();
    if (!message) continue;

    const khop = /^khach\[(\d+)\]/.exec(field);
    cau.push(khop ? `Khách ${Number(khop[1]) + 1}: ${message}` : message);
  }

  return cau.length ? cau.join('; ') : apiError?.message || 'Không lưu được khách';
};

/**
 * Dòng khách của một suất trên bảng lễ tân (CI-25):
 * `2 khách · Nguyễn Văn A`, hoặc `Chưa khai báo khách` với suất nhận trước migration 038.
 */
export const moTaKhachSuat = (suat) => {
  if (!suat?.checkin) return '';
  if (suat.checkin.da_khai_khach === false) return 'Chưa khai báo khách';
  const so = Number(suat.checkin.so_khach) || 0;
  const ten = suat.checkin.khach_dai_dien;
  return ten ? `${so} khách · ${ten}` : `${so} khách`;
};

/** Số suất tối đa một lượt gửi — khớp `CI_SO_SUAT_TOI_DA`. */
export const SO_SUAT_TOI_DA = 20;

/** Ghi chú tối đa — khớp `CI_GHI_CHU_TOI_DA`. */
export const GHI_CHU_TOI_DA = 500;

/** Trạng thái suất do BE suy ra bằng giờ server (`CI-06`, `CI-17`). */
export const TRANG_THAI_SUAT = {
  GIU_CHO: 'GIU_CHO',
  CHO_NHAN: 'CHO_NHAN',
  QUA_GIO: 'QUA_GIO',
  DANG_O: 'DANG_O',
  DA_TRA: 'DA_TRA',
};

export const NHAN_TRANG_THAI_SUAT = {
  [TRANG_THAI_SUAT.GIU_CHO]: 'Giữ chỗ',
  [TRANG_THAI_SUAT.CHO_NHAN]: 'Chờ nhận',
  [TRANG_THAI_SUAT.QUA_GIO]: 'Quá giờ chưa tới',
  [TRANG_THAI_SUAT.DANG_O]: 'Đang ở',
  [TRANG_THAI_SUAT.DA_TRA]: 'Đã trả phòng',
};

export const LOP_TRANG_THAI_SUAT = {
  [TRANG_THAI_SUAT.GIU_CHO]: 'bg-surface-container text-on-surface-variant',
  [TRANG_THAI_SUAT.CHO_NHAN]: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  [TRANG_THAI_SUAT.QUA_GIO]: 'bg-error-container text-on-error-container',
  [TRANG_THAI_SUAT.DANG_O]: 'bg-tertiary-fixed/60 text-on-tertiary-fixed',
  [TRANG_THAI_SUAT.DA_TRA]: 'bg-surface-container-high text-on-surface-variant',
};

/** Nút lọc trạng thái, cùng thứ tự BE sắp xếp (quá giờ → chờ nhận → giữ chỗ → đang ở → đã trả). */
export const LOC_TRANG_THAI = [
  { value: '', label: 'Tất cả' },
  { value: TRANG_THAI_SUAT.QUA_GIO, label: 'Quá giờ' },
  { value: TRANG_THAI_SUAT.CHO_NHAN, label: 'Chờ nhận' },
  { value: TRANG_THAI_SUAT.GIU_CHO, label: 'Giữ chỗ' },
  { value: TRANG_THAI_SUAT.DANG_O, label: 'Đang ở' },
  { value: TRANG_THAI_SUAT.DA_TRA, label: 'Đã trả phòng' },
];

/** Khoá một suất trong state chọn: một phòng vật lý của một đơn (`CI-01`). */
export const khoaSuat = (suat) => `${suat?.hdks_ma ?? ''}|${suat?.don_vi ?? ''}`;

/**
 * Chỉ suất đã thanh toán, chưa nhận phòng **và đang trong cửa sổ nhận phòng** mới tick được để
 * nhận (`CI-02`, `CI-30`).
 */
export const coTheNhan = (suat) =>
  trongCuaSoNhan(suat) &&
  (suat?.trang_thai === TRANG_THAI_SUAT.CHO_NHAN ||
    suat?.trang_thai === TRANG_THAI_SUAT.QUA_GIO);

/** Chỉ suất đã nhận phòng, chưa trả mới tick được để trả (`CI-13`). */
export const coTheTra = (suat) =>
  suat?.trang_thai === TRANG_THAI_SUAT.DANG_O && Boolean(suat?.checkin);

/**
 * BE nói suất đang trong **cửa sổ nhận phòng** (`CI-30`): từ `nhan_tu` tới trước `nhan_den`.
 * Thiếu trường (payload cũ) ⇒ coi như trong cửa sổ để không khoá oan nút.
 */
export const trongCuaSoNhan = (suat) => suat?.nhan_duoc !== false;

/** Lý do khoá nút **Nhận phòng**; chuỗi rỗng khi suất nhận được. */
export const lyDoKhoaNhan = (suat) => {
  if (suat?.ly_do_khoa === 'CHUA_TOI') {
    return `Chưa tới giờ nhận phòng (từ ${formatThoiDiem(suat.nhan_tu) || '—'})`;
  }
  if (suat?.ly_do_khoa === 'QUA_GIO_RA') {
    return `Đã quá giờ trả phòng (${formatThoiDiem(suat.nhan_den) || '—'})`;
  }
  return '';
};

/** Cửa sổ nhận phòng dạng người đọc được: `19/12/2026 06:30 → 19/12/2026 11:00`; rỗng nếu thiếu. */
export const moTaCuaSoNhan = (suat) => {
  const tu = formatThoiDiem(suat?.nhan_tu);
  const den = formatThoiDiem(suat?.nhan_den);
  if (!tu && !den) return '';
  return `${tu || '—'} → ${den || '—'}`;
};

/** Suất tick được khi nhận **hoặc** trả được — một cột chọn duy nhất. */
export const coTheChon = (suat) => coTheNhan(suat) || coTheTra(suat);

export const nhanTrangThaiSuat = (suat) =>
  NHAN_TRANG_THAI_SUAT[suat?.trang_thai] || '—';

export const lopTrangThaiSuat = (suat) =>
  LOP_TRANG_THAI_SUAT[suat?.trang_thai] || 'bg-surface-container text-on-surface-variant';

/** Nhãn ngày đang xem: `Hôm nay · 18/12/2026`. */
export const nhanNgayLeTan = (ngay) => {
  if (!ngay) return '';
  if (ngay === ngayIso()) return `Hôm nay · ${formatNgay(ngay)}`;
  if (ngay === ngayCong(-1)) return `Hôm qua · ${formatNgay(ngay)}`;
  if (ngay === ngayCong(1)) return `Ngày mai · ${formatNgay(ngay)}`;
  return formatNgay(ngay);
};

/**
 * Mọi khung giờ của suất trong ngày xem, đánh dấu khung của hôm qua (`CI-08`).
 * @returns {Array<{key:string, kg_ten:string, gio:string, qua_dem:boolean, hom_qua:boolean}>}
 */
export const dsKhungGioSuat = (suat, ngayXem = '') =>
  (Array.isArray(suat?.khung_gio) ? suat.khung_gio : []).map((kg, index) => ({
    key: `${suat?.hdks_ma ?? ''}-${suat?.don_vi ?? ''}-${kg.kg_ma ?? ''}-${kg.ngay ?? ''}-${index}`,
    kg_ten: kg.kg_ten || kg.kg_ma || '—',
    gio: `${kg.gio_vao || '—'}–${kg.gio_ra || '—'}`,
    qua_dem: Boolean(kg.qua_dem),
    hom_qua: Boolean(ngayXem && kg.ngay && kg.ngay < ngayXem),
  }));

/** Giờ hẹn (mốc sớm nhất trong ngày) — `HH:MM`, rỗng khi suất chỉ còn phần qua đêm. */
export const gioHen = (suat) => gioPhut(suat?.bat_dau);

/** Giờ trả dự kiến (mốc muộn nhất `pdd_ngay + kg_checkout`) — `HH:MM`. */
export const gioTraDuKien = (suat) => gioPhut(suat?.gio_tra);

/** Giờ khách đã trả thực tế — `HH:MM`, rỗng khi chưa trả. */
export const gioDaTra = (suat) => gioPhut(suat?.checkout?.luc);

/** `2/2` khi đã nhận phòng, `—/2` khi chưa; chỉ hiện sức chứa khi có. */
export const moTaSoKhach = (suat) => {
  const sucChua = suat?.phong_succhua ?? null;
  const daNhan = suat?.checkin?.so_khach;
  const dau = daNhan === undefined || daNhan === null ? '—' : String(daNhan);
  return sucChua === null ? dau : `${dau}/${sucChua}`;
};

/** Cảnh báo của một dòng (chỉ để hiển thị, không chặn — `CI-09`, `CI-18`). */
export const moTaCanhBaoSuat = (suat) => {
  const ds = [];
  const canhBao = Array.isArray(suat?.canh_bao) ? suat.canh_bao : [];
  // Nhãn trạng thái đã là “Quá giờ chưa tới” rồi thì không lặp lại câu cảnh báo.
  if (canhBao.includes('QUA_GIO') && suat?.trang_thai !== TRANG_THAI_SUAT.QUA_GIO) {
    ds.push('Quá giờ chưa tới');
  }
  if (canhBao.includes('TRE_GIO') || Number(suat?.tre_gio) > 0) {
    const phut = Number(suat?.tre_gio) || 0;
    ds.push(`Trễ trả phòng${phut > 0 ? ` · ${phut} phút` : ''}`);
  }
  if (canhBao.includes('VUOT_SUC_CHUA')) {
    ds.push(
      `Vượt sức chứa (${suat?.checkin?.so_khach ?? '—'}/${suat?.phong_succhua ?? '—'})`
    );
  }
  return ds;
};

/** Một phần tử `canh_bao` của lượt `POST .../checkin` → câu hiển thị (`CI-09`). */
export const moTaCanhBaoLuot = (item) => {
  const dau = `Suất ${item?.don_vi ?? '—'}`;
  switch (item?.loai) {
    case 'QUA_GIO':
      return `${dau}: quá giờ chưa tới ${item.so_phut} phút`;
    case 'VUOT_SUC_CHUA':
      return `${dau}: ${item.so_khach} khách vượt sức chứa ${item.suc_chua}`;
    default:
      return '';
  }
};

/** Gom suất đang chọn theo đơn — mỗi đơn một `POST` (transaction theo đơn, `CI-11`). */
export const gomTheoDon = (suatChon = []) => {
  const nhom = [];
  for (const suat of suatChon) {
    let don = nhom.find((item) => item.hdks_ma === suat.hdks_ma);
    if (!don) {
      don = {
        hdks_ma: suat.hdks_ma,
        hdks_tenkhach: suat.hdks_tenkhach,
        suats: [],
      };
      nhom.push(don);
    }
    don.suats.push(suat);
  }
  return nhom;
};
