// src/utils/traCuuPhong.js
/**
 * Hàm thuần cho màn "Tra cứu phòng trống" (UC-KS-TRACUU-01).
 * Không gọi API, không đọc state (FE-CP-01) — chỉ định dạng và gom nhóm dữ liệu
 * mà BE đã trả.
 */

import { formatNgay } from './donDatPhong';

/** Chu kỳ tự làm mới, khớp `CHU_KY_LAM_MOI_GIAY` bên backend (TON-18). */
export const CHU_KY_LAM_MOI_GIAY = 20;

export const TRANG_THAI_O = {
  TRONG: 'TRONG',
  DA_BAN: 'DA_BAN',
  GIU_CHO: 'GIU_CHO',
  KHONG_BAN: 'KHONG_BAN',
  LOI_CAU_HINH: 'LOI_CAU_HINH',
  /** Phòng (hoặc phòng đại diện của nhóm) đang vô hiệu — `VH-05`. */
  VO_HIEU: 'VO_HIEU',
};

/**
 * Bốn trạng thái con của ô **đã bán** (TON-21). BE suy ra bằng giờ server rồi trả
 * `nhan_trang_thai` + `tre_phut`; FE **chỉ đổi nhãn**, không tự tính lại giờ.
 */
export const TRANG_THAI_NHAN = {
  CHUA_NHAN: 'CHUA_NHAN',
  QUA_GIO: 'QUA_GIO',
  DANG_O: 'DANG_O',
  DA_TRA: 'DA_TRA',
};

/** `2026-12-16` theo giờ máy ⇒ `YYYY-MM-DD` (không dùng `toISOString`). */
export const ngayIso = (date = new Date()) => {
  const nam = date.getFullYear();
  const thang = String(date.getMonth() + 1).padStart(2, '0');
  const ngay = String(date.getDate()).padStart(2, '0');
  return `${nam}-${thang}-${ngay}`;
};

/** Ngày cách hôm nay `soNgay` ngày (âm = trước). */
export const ngayCong = (soNgay, goc = new Date()) => {
  const date = new Date(goc.getFullYear(), goc.getMonth(), goc.getDate() + soNgay);
  return ngayIso(date);
};

/** `HH:MM` của một mốc thời gian ISO/`timestamp`; rỗng ⇒ `''`. */
export const gioPhut = (value) => {
  if (!value) return '';
  const date = new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

/** Dải 7 ngày để chọn nhanh: hôm nay .. hôm nay + 6. */
export const dsNgayGoiY = (homNay = ngayIso()) => {
  const [nam, thang, ngay] = homNay.split('-').map(Number);
  const goc = new Date(nam, thang - 1, ngay);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(goc.getFullYear(), goc.getMonth(), goc.getDate() + index);
    const iso = ngayIso(date);
    const nhan =
      index === 0
        ? 'Hôm nay'
        : index === 1
          ? 'Ngày mai'
          : date.toLocaleDateString('vi-VN', { weekday: 'short' });
    return { ngay: iso, nhan, thu: formatNgay(iso).slice(0, 5) };
  });
};

/** Nhãn ngày đang xem: `Hôm nay · 16/12/2026`. */
export const nhanNgayDangXem = (ngay) => {
  const homNay = ngayIso();
  if (ngay === homNay) return `Hôm nay · ${formatNgay(ngay)}`;
  if (ngay === ngayCong(1)) return `Ngày mai · ${formatNgay(ngay)}`;
  return formatNgay(ngay);
};

/** `Date.now()` ⇒ `HH:MM:SS` — nhãn "Cập nhật lúc" của hai chế độ xem. */
export const gioCapNhat = (moc) => {
  if (!moc) return '';
  const date = new Date(moc);
  const hai = (so) => String(so).padStart(2, '0');
  return `${hai(date.getHours())}:${hai(date.getMinutes())}:${hai(date.getSeconds())}`;
};

/**
 * Nhãn trạng thái **nhận phòng** của ô đã bán — TON-21.
 * `Chờ nhận` / `Quá giờ 12′` / `Đang ở 14:05` / `Đã trả 11:20`; ô không phải
 * `DA_BAN` (hoặc BE chưa trả) ⇒ `''`.
 * @param {object|null} o ô lưới hoặc payload chi tiết ô
 */
export const nhanNhan = (o) => {
  const gioNhan = gioPhut(o?.checkin_luc ?? o?.don?.checkin?.luc);
  const gioTra = gioPhut(o?.checkout_luc ?? o?.don?.checkout?.luc);

  switch (o?.nhan_trang_thai) {
    case TRANG_THAI_NHAN.CHUA_NHAN:
      return 'Chờ nhận';
    case TRANG_THAI_NHAN.QUA_GIO:
      return o.tre_phut > 0 ? `Quá giờ ${o.tre_phut}′` : 'Quá giờ';
    case TRANG_THAI_NHAN.DANG_O:
      return gioNhan ? `Đang ở ${gioNhan}` : 'Đang ở';
    case TRANG_THAI_NHAN.DA_TRA:
      return gioTra ? `Đã trả ${gioTra}` : 'Đã trả';
    default:
      return '';
  }
};

/** Nhãn một ô lưới theo trạng thái (TON-13, TON-21). */
export const nhanO = (o) => {
  if (!o) return '—';
  switch (o.trang_thai) {
    case TRANG_THAI_O.TRONG:
      return 'Trống';
    case TRANG_THAI_O.DA_BAN:
      return nhanNhan(o) || 'Đã bán';
    case TRANG_THAI_O.GIU_CHO: {
      const gio = gioPhut(o.han_thanh_toan);
      return gio ? `Giữ chỗ ${gio}` : 'Giữ chỗ';
    }
    case TRANG_THAI_O.LOI_CAU_HINH:
      return 'Lỗi cấu hình';
    case TRANG_THAI_O.VO_HIEU:
      return 'Vô hiệu';
    case TRANG_THAI_O.KHONG_BAN:
    default:
      return '—';
  }
};

/**
 * Lớp màu của một ô: ưu tiên token theme; ba trạng thái con của ô đã bán dùng palette
 * Tailwind cho dễ phân biệt (`TON-25`) — **chưa nhận / quá giờ = hổ phách**, **đang ở =
 * xanh dương**, **đã trả = nền đỏ nhạt** sẵn có của nhóm đã bán.
 */
export const lopO = (o, { dangChon = false, nhay = false } = {}) => {
  const trangThai = o?.trang_thai ?? TRANG_THAI_O.KHONG_BAN;
  const nhan = trangThai === TRANG_THAI_O.DA_BAN ? o?.nhan_trang_thai : null;
  const dangO = nhan === TRANG_THAI_NHAN.DANG_O;
  const choNhan = nhan === TRANG_THAI_NHAN.CHUA_NHAN || nhan === TRANG_THAI_NHAN.QUA_GIO;

  const nen = dangO
    ? 'border-blue-300 bg-blue-100 text-blue-900 hover:bg-blue-200'
    : choNhan
      ? 'border-amber-300 bg-amber-100 text-amber-900 hover:bg-amber-200'
      : {
        [TRANG_THAI_O.TRONG]:
          'border-tertiary/25 bg-tertiary-fixed/40 text-on-tertiary-fixed hover:bg-tertiary-fixed/60',
        [TRANG_THAI_O.DA_BAN]:
          'border-error/30 bg-error-container text-on-error-container hover:bg-error-container/80',
        [TRANG_THAI_O.GIU_CHO]:
          'border-secondary/30 bg-secondary-fixed text-on-secondary-fixed-variant hover:bg-secondary-fixed-dim',
        [TRANG_THAI_O.KHONG_BAN]:
          'border-outline-variant/40 bg-surface-container-low text-outline hover:bg-surface-container',
        [TRANG_THAI_O.LOI_CAU_HINH]:
          'border-error bg-error-container/70 text-on-error-container ring-1 ring-error hover:bg-error-container',
        // `VH-05`: phòng đang vô hiệu — nền xám + chữ gạch ngang để không lẫn với "không bán".
        [TRANG_THAI_O.VO_HIEU]:
          'border-outline bg-surface-container-high text-on-surface-variant line-through decoration-outline hover:bg-surface-container-highest',
      }[trangThai];

  return [
    'flex min-h-11 w-full flex-col items-start justify-center gap-0.5 rounded-lg border px-2 py-1.5 text-left text-label-sm font-semibold transition-colors sm:min-h-10',
    nen,
    dangChon ? 'ring-2 ring-primary ring-offset-1' : '',
    nhay ? 'animate-pulse' : '',
  ]
    .filter(Boolean)
    .join(' ');
};

/** Gom phòng của **trang hiện tại** thành Khu → Tầng → nhóm phòng bán được. */
export const gomNhomPhong = (items = []) => {
  const khuList = [];

  for (const phong of items) {
    let khu = khuList.find((item) => item.khu_ma === phong.khu_ma);
    if (!khu) {
      khu = { khu_ma: phong.khu_ma, khu_ten: phong.khu_ten, tang: [] };
      khuList.push(khu);
    }

    let tang = khu.tang.find((item) => item.tang_stt === phong.tang_stt);
    if (!tang) {
      tang = { tang_stt: phong.tang_stt, tang_ten: phong.tang_ten, nhom: [] };
      khu.tang.push(tang);
    }

    let nhom = tang.nhom.find((item) => item.ban_ma === phong.phong_ban_ma);
    if (!nhom) {
      nhom = {
        ban_ma: phong.phong_ban_ma,
        ban_ten: phong.phong_ban_ten,
        so_phong_vat_ly: phong.so_phong_vat_ly,
        phong: [],
      };
      tang.nhom.push(nhom);
    }

    nhom.phong.push(phong);
  }

  return khuList;
};

/** `Phòng Phổ Thông · 5 phòng · AA.105–AA.109` (không ghi "còn X/Y" — §11). */
export const moTaNhomPhong = (nhom) => {
  const soPhong = nhom.phong.map((phong) => phong.phong_so || phong.phong_ten);
  const dau = soPhong[0] || '';
  const cuoi = soPhong[soPhong.length - 1] || '';
  const dai = dau && cuoi ? ` · ${dau === cuoi ? dau : `${dau}–${cuoi}`}` : '';
  return `${nhom.ban_ten} · ${nhom.phong.length} phòng${dai}`;
};

/**
 * Chuỗi "Sao chép tình trạng" — đúng một trong các dạng ở §5.2.
 * @param {object|null} chiTiet payload `GET /api/ton-phong-ks/chi-tiet`
 */
export const chuoiTinhTrang = (chiTiet) => {
  const phong = chiTiet?.phong;
  const kg = chiTiet?.kg;
  if (!phong || !kg) return '';

  const dau = `${phong.phong_so || phong.phong_ten} · ${phong.phong_ban_ten} · ${formatNgay(
    chiTiet.ngay
  )} · ${kg.gio}`;

  switch (chiTiet.trang_thai) {
    case TRANG_THAI_O.DA_BAN: {
      // Kèm trạng thái con (chờ nhận / quá giờ / đang ở / đã trả) — TON-21.
      const con = nhanNhan(chiTiet);
      return `${dau}: đã bán (${chiTiet.don?.hdks_ma ?? '—'}${
        con ? ` · ${con.toLowerCase()}` : ''
      }).`;
    }
    case TRANG_THAI_O.GIU_CHO: {
      const gio = gioPhut(chiTiet.don?.hdks_hanthanhtoan);
      return `${dau}: đang giữ chỗ${gio ? ` đến ${gio}` : ''}.`;
    }
    case TRANG_THAI_O.LOI_CAU_HINH:
      return `${dau}: lỗi cấu hình bảng giá.`;
    case TRANG_THAI_O.VO_HIEU:
      return `${dau}: đang vô hiệu, không bán.`;
    case TRANG_THAI_O.KHONG_BAN:
      return `${dau}: không bán.`;
    case TRANG_THAI_O.TRONG:
    default:
      return `${dau}: còn trống.`;
  }
};

/** Nhãn tồn dịch vụ của một ngày (TON-17). */
export const nhanTonDichVu = (cell) => {
  if (!cell) return '—';
  if (cell.con_lai === null) return 'Không giới hạn';
  if (cell.con_lai <= 0) return 'Hết';
  return `còn ${cell.con_lai}/${cell.toi_da}`;
};

/** Lớp màu ô tồn dịch vụ. */
export const lopTonDichVu = (cell) => {
  if (!cell) return 'text-outline';
  if (cell.con_lai === null) return 'text-tertiary';
  if (cell.con_lai <= 0) return 'text-error';
  if (cell.toi_da > 0 && cell.con_lai / cell.toi_da <= 0.2) return 'text-secondary';
  return 'text-on-surface';
};

/** Câu cảnh báo đầu trang từ `meta.canh_bao` (§7 A5, A7). */
export const moTaCanhBao = (canhBao) => {
  if (canhBao?.loai === 'nhom_khong_phong') {
    return `Nhóm ${canhBao.ban_ten} chưa có phòng vật lý nào — nhóm này không hiện trong lưới.`;
  }
  if (canhBao?.loai === 'loi_cau_hinh') {
    return `Nhóm ${canhBao.ban_ten} khai ${canhBao.tran} suất nhưng chỉ có ${canhBao.so_phong_vat_ly} phòng vật lý — đơn vào nhóm bị chặn bán.`;
  }
  if (canhBao?.loai === 'tat_ca_vo_hieu') {
    // `VH-10`: cảnh báo chỉ bật khi **mọi** khung giờ của nhóm đều hết phòng mở bán.
    if (canhBao.dai_dien_vo_hieu === true) {
      return `Phòng đại diện ${canhBao.ban_ten} đang vô hiệu — khách không thấy nhóm này trong danh sách tìm kiếm.`;
    }
    const soKhungGio = Number(canhBao.so_khung_gio) || 0;
    return soKhungGio > 0
      ? `Nhóm ${canhBao.ban_ten} hết phòng ở cả ${soKhungGio} khung giờ — khách vẫn thấy nhóm nhưng khung giờ nào cũng báo “Hết”.`
      : `Nhóm ${canhBao.ban_ten} đang vô hiệu cả ${canhBao.so_phong_vat_ly} phòng vật lý — khách vẫn thấy nhóm nhưng báo “Hết phòng”.`;
  }
  return '';
};
