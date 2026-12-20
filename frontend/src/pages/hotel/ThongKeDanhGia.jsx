// src/pages/hotel/ThongKeDanhGia.jsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  useDanhGiaTongQuan,
  useDanhGiaTheoThoiGian,
  useDanhGiaTheoNhom,
  useBoLocDanhGia,
} from '../../hooks/useThongKeDanhGia';
import Pagination from '../../components/common/Pagination';
import ChonKhachSan from '../../components/thongke/ChonKhachSan';
import { danhGiaKSService } from '../../services/khachsan/danhGiaKSService';
import { thongKeKSService } from '../../services/khachsan/thongKeKSService';
import { thongKeSanService } from '../../services/san/thongKeSanService';
import {
  O_LOC,
  NHAN_LOC,
  diem,
  dauThang,
  homNay,
  luiNgay,
  dinhDangNgay,
  khoangKy,
} from '../../components/thongke/thongKeFormat';
import {
  TheSoLieu,
  TheDiem,
  ChipLoc,
  ThanhTyLe,
  TaiKhoi,
  LoiKhoi,
  Bang,
  Th,
  Td,
  CanhBao,
} from '../../components/thongke/ThongKeUI';

const LOAI = [
  { value: 'all', label: 'Tất cả' },
  { value: 'phong', label: 'Phòng' },
  { value: 'dichvu', label: 'Dịch vụ' },
  { value: 'vesinh', label: 'Vệ sinh' },
  { value: 'phucvu', label: 'Phục vụ' },
];

const SAO = [
  { value: 'all', label: 'Mọi số sao' },
  { value: '5', label: '5 sao' },
  { value: '4', label: '4 sao' },
  { value: '3', label: '3 sao' },
  { value: '2', label: '2 sao' },
  { value: '1', label: '1 sao' },
];

const TRANG_THAI = [
  { value: 'tat_ca', label: 'Tất cả' },
  { value: 'chua', label: 'Chưa phản hồi' },
  { value: 'da', label: 'Đã phản hồi' },
];

const NHOM_THOI_GIAN = [
  { value: 'ngay', label: 'Theo ngày' },
  { value: 'thang', label: 'Theo tháng' },
  { value: 'nam', label: 'Theo năm' },
];

const NHOM_PHAN_TICH = [
  { value: 'loai', label: 'Loại nhận xét' },
  { value: 'sao', label: 'Số sao' },
  { value: 'khu', label: 'Khu' },
  { value: 'phong', label: 'Phòng' },
  { value: 'dichvu', label: 'Dịch vụ' },
  { value: 'danh_muc_dich_vu', label: 'Danh mục dịch vụ' },
];

/** Preset khoảng ngày của hàng lọc (TK-16). */
const PRESET_NGAY = [
  { value: 'hom_nay', label: 'Hôm nay' },
  { value: 'bay_ngay', label: '7 ngày' },
  { value: 'thang_nay', label: 'Tháng này' },
  { value: 'nam_nay', label: 'Năm nay' },
];

/** Khoảng ngày của từng preset; luôn tính theo hôm nay, không lưu ngày cứng. */
const khoangPreset = (value) => {
  const hom = homNay();
  if (value === 'bay_ngay') return { tuNgay: luiNgay(6), denNgay: hom };
  if (value === 'thang_nay') return { tuNgay: dauThang(), denNgay: hom };
  if (value === 'nam_nay') return { tuNgay: `${hom.slice(0, 4)}-01-01`, denNgay: hom };
  return { tuNgay: hom, denNgay: hom };
};

/** Giá trị mặc định: ghi URL thì xoá tham số thay vì lưu giá trị mặc định. */
const GIA_TRI_MAC_DINH = {
  loai: 'all',
  sao: 'all',
  tt: 'tat_ca',
  nhomTg: 'ngay',
  nhomPt: 'loai',
  ksMa: '',
  khuMa: '',
  phongMa: '',
  dvksMa: '',
  dmdvksMa: '',
  tuNgay: '',
  denNgay: '',
};

const chonTrongDanhSach = (raw, danhSach, macDinh) =>
  raw && danhSach.some((item) => item.value === raw) ? raw : macDinh;

/** Đọc bộ lọc từ URL; thiếu ngày thì mặc định đầu tháng → hôm nay (như trước đây). */
const docLoc = (searchParams, laSan) => ({
  tuNgay: searchParams.get('tuNgay') || dauThang(),
  denNgay: searchParams.get('denNgay') || homNay(),
  loai: chonTrongDanhSach(searchParams.get('loai'), LOAI, 'all'),
  sao: chonTrongDanhSach(searchParams.get('sao'), SAO, 'all'),
  trangThai: chonTrongDanhSach(searchParams.get('tt'), TRANG_THAI, 'tat_ca'),
  khuMa: searchParams.get('khuMa') || '',
  phongMa: searchParams.get('phongMa') || '',
  dvksMa: searchParams.get('dvksMa') || '',
  dmdvksMa: searchParams.get('dmdvksMa') || '',
  ksMa: laSan ? searchParams.get('ksMa') || '' : '',
});

/** Tên hiển thị của một mã trong danh mục lọc; chưa tải xong thì hiện mã. */
const tenTheoMa = (danhSach, ma) => {
  const item = (danhSach || []).find((dong) => dong.ma === ma);
  return item ? item.ten : ma;
};

/** Ô “số lượng + điểm” của một loại trong bảng (dùng dữ liệu API đang trả, TK-16). */
const OSoLoai = ({ so, diemSo }) => {
  const soLuong = Number(so) || 0;
  return (
    <>
      <span className="font-semibold">{soLuong}</span>
      {soLuong > 0 ? (
        <span className="block text-[11px] font-normal text-on-surface-variant">
          {diem(diemSo, 1)}★
        </span>
      ) : null}
    </>
  );
};

/** Các loại nhận xét của một dòng để vẽ thẻ trên mobile. */
const loaiCuaDong = (row) => [
  { nhan: 'Phòng', so: row.so_phong, diemSo: row.diem_phong },
  { nhan: 'Dịch vụ', so: row.so_dichvu, diemSo: row.diem_dichvu },
  { nhan: 'Vệ sinh', so: row.so_vesinh, diemSo: row.diem_vesinh },
  { nhan: 'Phục vụ', so: row.so_phucvu, diemSo: row.diem_phucvu },
];

/**
 * Thống kê nhận xét của khách sạn (UC-KS-THONGKE-02) và của sàn
 * (UC-ADM-THONGKE-01 — `laSan`, dùng lại đúng giao diện, thêm bộ lọc khách sạn).
 *
 * Gồm cả 4 loại: phòng, dịch vụ, vệ sinh, phục vụ. Bộ lọc (ngày, khu, phòng, dịch vụ,
 * danh mục, loại, số sao, trạng thái phản hồi) nằm trên **URL** và **áp dụng ngay**
 * (`TK-16`): F5/chia sẻ liên kết giữ đúng bộ lọc, đổi lọc tự về trang 1. Bảng có thẻ
 * dọc cho màn < 640px; bấm kỳ/nhóm mở `/hotel/danh-gia` đã lọc sẵn. Trang chỉ đọc;
 * phản hồi thực hiện ở màn Nhận xét của khách.
 *
 * `boLocKhachSan` do trang admin truyền vào (kết quả `useKhachSanLoc`); trang khách sạn
 * không truyền nên không gọi API danh sách khách sạn.
 */
const ThongKeDanhGia = ({ laSan = false, boLocKhachSan }) => {
  const nguon = laSan ? thongKeSanService : danhGiaKSService;
  const nguonBoLoc = laSan ? thongKeSanService : thongKeKSService;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const loc = useMemo(() => docLoc(searchParams, laSan), [searchParams, laSan]);
  const nhomThoiGian = chonTrongDanhSach(searchParams.get('nhomTg'), NHOM_THOI_GIAN, 'ngay');
  const nhomPhanTich = chonTrongDanhSach(searchParams.get('nhomPt'), NHOM_PHAN_TICH, 'loai');

  const [ngayDangGo, setNgayDangGo] = useState(() => ({
    tu: loc.tuNgay,
    den: loc.denNgay,
    theo: `${loc.tuNgay}|${loc.denNgay}`,
  }));
  const [loiNgay, setLoiNgay] = useState('');
  const [moNangCao, setMoNangCao] = useState(null);

  /** Ghi bộ lọc lên URL, luôn về trang 1 của cả 2 bảng (`TK-16`, `TK-08`). */
  const ghiLoc = useCallback(
    (thayDoi) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          Object.entries(thayDoi).forEach(([khoa, giaTri]) => {
            const value = giaTri === null || giaTri === undefined ? '' : String(giaTri);
            if (!value || value === GIA_TRI_MAC_DINH[khoa]) params.delete(khoa);
            else params.set(khoa, value);
          });
          params.delete('tPage');
          params.delete('gPage');
          return params;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  // Ô ngày đang gõ chỉ có hiệu lực khi URL chưa đổi từ bên ngoài; URL đổi (bấm preset,
  // back/forward, mở liên kết) ⇒ lấy lại giá trị trên URL ngay khi render, không đồng bộ
  // bằng effect (`react-hooks/set-state-in-effect`).
  const khoaNgay = `${loc.tuNgay}|${loc.denNgay}`;
  const nhapNgay =
    ngayDangGo.theo === khoaNgay
      ? ngayDangGo
      : { tu: loc.tuNgay, den: loc.denNgay, theo: khoaNgay };

  // Gõ ngày: chờ 400ms rồi mới ghi URL, kiểm khoảng ngày tại chỗ (không gọi API lỗi).
  useEffect(() => {
    if (nhapNgay.tu === loc.tuNgay && nhapNgay.den === loc.denNgay) return undefined;

    const hen = setTimeout(() => {
      if (!nhapNgay.tu || !nhapNgay.den) {
        setLoiNgay('Chọn đủ “Từ ngày” và “Đến ngày”.');
        return;
      }
      if (nhapNgay.tu > nhapNgay.den) {
        setLoiNgay('“Từ ngày” phải trước hoặc bằng “Đến ngày”.');
        return;
      }
      setLoiNgay('');
      ghiLoc({ tuNgay: nhapNgay.tu, denNgay: nhapNgay.den });
    }, 400);

    return () => clearTimeout(hen);
  }, [nhapNgay.tu, nhapNgay.den, loc.tuNgay, loc.denNgay, ghiLoc]);

  const boLocData = useBoLocDanhGia(loc.ksMa || '', nguonBoLoc);
  const tongQuan = useDanhGiaTongQuan(loc, nguon);
  const thoiGian = useDanhGiaTheoThoiGian({ ...loc, nhom: nhomThoiGian }, nguon);
  const theoNhom = useDanhGiaTheoNhom({ ...loc, nhom: nhomPhanTich }, nguon);

  const tuyChon = boLocData.data || {};
  const khuList = tuyChon.khu || [];
  const phongList = (tuyChon.phong || []).filter(
    (item) => !loc.khuMa || item.khu_ma === loc.khuMa
  );
  const danhMucList = tuyChon.danh_muc_dich_vu || [];
  const dichVuList = (tuyChon.dich_vu || []).filter(
    (item) => !loc.dmdvksMa || item.dmdvks_ma === loc.dmdvksMa
  );

  const data = tongQuan.data || {};
  const dangTai = tongQuan.loading && !tongQuan.data;
  const soNhanXet = Number(data.so_nhan_xet) || 0;
  const soChua = Number(data.so_chua_phan_hoi) || 0;
  const soTheoLoai = data.so_theo_loai || {};
  const demTheoTrangThai = { tat_ca: soNhanXet, chua: soChua, da: Number(data.so_da_phan_hoi) || 0 };

  const dangLocKhuPhong = Boolean(loc.khuMa || loc.phongMa);
  const coLocNangCao = Boolean(loc.khuMa || loc.phongMa || loc.dvksMa || loc.dmdvksMa);
  const hienNangCao = moNangCao === null ? coLocNangCao : moNangCao;

  const chonPresetNgay = (value) => {
    const khoang = khoangPreset(value);
    setLoiNgay('');
    setNgayDangGo({ ...khoang, theo: `${khoang.tuNgay}|${khoang.denNgay}` });
    ghiLoc(khoang);
  };

  // Vệ sinh/phục vụ không gắn khu/phòng: chọn loại đó thì bỏ lọc khu/phòng (TK-09).
  const chonLoai = (value) => {
    const thayDoi = { loai: value };
    if ((value === 'vesinh' || value === 'phucvu') && dangLocKhuPhong) {
      thayDoi.khuMa = '';
      thayDoi.phongMa = '';
    }
    ghiLoc(thayDoi);
  };

  const chonKhu = (value) => {
    const thayDoi = { khuMa: value, phongMa: '' };
    if (value && (loc.loai === 'vesinh' || loc.loai === 'phucvu')) thayDoi.loai = 'all';
    ghiLoc(thayDoi);
  };

  const chonPhong = (value) => {
    const thayDoi = { phongMa: value };
    if (value && (loc.loai === 'vesinh' || loc.loai === 'phucvu')) thayDoi.loai = 'all';
    ghiLoc(thayDoi);
  };

  const chonDanhMuc = (value) => ghiLoc({ dmdvksMa: value, dvksMa: '' });

  const chonKhachSan = (value) =>
    ghiLoc({ ksMa: value, khuMa: '', phongMa: '', dvksMa: '', dmdvksMa: '' });

  const xoaLoc = () =>
    ghiLoc({
      loai: 'all',
      sao: 'all',
      tt: 'tat_ca',
      khuMa: '',
      phongMa: '',
      dvksMa: '',
      dmdvksMa: '',
    });

  const boChip = (khoa) => {
    if (khoa === 'tt') ghiLoc({ tt: 'tat_ca' });
    else if (khoa === 'sao') ghiLoc({ sao: 'all' });
    else if (khoa === 'khuMa') ghiLoc({ khuMa: '', phongMa: '' });
    else ghiLoc({ [khoa]: '' });
  };

  const chips = [];
  if (loc.sao !== 'all') chips.push({ khoa: 'sao', nhan: `${loc.sao} sao` });
  if (loc.trangThai !== 'tat_ca') {
    chips.push({
      khoa: 'tt',
      nhan: loc.trangThai === 'chua' ? 'Chưa phản hồi' : 'Đã phản hồi',
    });
  }
  if (loc.khuMa) chips.push({ khoa: 'khuMa', nhan: `Khu: ${tenTheoMa(khuList, loc.khuMa)}` });
  if (loc.phongMa) {
    chips.push({ khoa: 'phongMa', nhan: `Phòng: ${tenTheoMa(phongList, loc.phongMa)}` });
  }
  if (loc.dmdvksMa) {
    chips.push({ khoa: 'dmdvksMa', nhan: `Danh mục: ${tenTheoMa(danhMucList, loc.dmdvksMa)}` });
  }
  if (loc.dvksMa) {
    chips.push({ khoa: 'dvksMa', nhan: `Dịch vụ: ${tenTheoMa(dichVuList, loc.dvksMa)}` });
  }
  const coLoc = chips.length > 0 || loc.loai !== 'all';

  /** Liên kết sang màn nhận xét chi tiết, giữ nguyên bộ lọc hiện tại (TK-16). */
  const linkDanhGia = (thayDoi = {}) => {
    const params = new URLSearchParams();
    if (loc.tuNgay) params.set('tuNgay', loc.tuNgay);
    if (loc.denNgay) params.set('denNgay', loc.denNgay);
    if (loc.loai !== 'all') params.set('loai', loc.loai);
    if (loc.sao !== 'all') params.set('sao', loc.sao);
    if (loc.trangThai !== 'tat_ca') params.set('tt', loc.trangThai);
    if (loc.khuMa) params.set('khuMa', loc.khuMa);
    if (loc.phongMa) params.set('phongMa', loc.phongMa);
    if (loc.dvksMa) params.set('dvksMa', loc.dvksMa);
    if (loc.dmdvksMa) params.set('dmdvksMa', loc.dmdvksMa);
    Object.entries(thayDoi).forEach(([khoa, giaTri]) => {
      if (giaTri) params.set(khoa, giaTri);
      else params.delete(khoa);
    });
    const query = params.toString();
    return `/hotel/danh-gia${query ? `?${query}` : ''}`;
  };

  const linkTraLoi = linkDanhGia({ tt: 'chua' });

  const linkTuKy = (row) => {
    if (laSan) return null;
    const khoang = khoangKy(nhomThoiGian, row.ky);
    return khoang.tuNgay ? linkDanhGia(khoang) : null;
  };

  const linkTuNhom = (row) => {
    if (laSan) return null;
    if (nhomPhanTich === 'loai') return linkDanhGia({ loai: row.ma });
    if (nhomPhanTich === 'sao') return linkDanhGia({ sao: row.ma });
    if (nhomPhanTich === 'phong') return linkDanhGia({ phongMa: row.ma });
    if (nhomPhanTich === 'dichvu') return linkDanhGia({ dvksMa: row.ma });
    if (nhomPhanTich === 'danh_muc_dich_vu') return linkDanhGia({ dmdvksMa: row.ma });
    // Khu đặc biệt không có mã thật ⇒ không lọc được.
    if (row.ma === 'NHIEU_KHU' || row.ma === 'CHUA_XEP_KHU') return null;
    return linkDanhGia({ khuMa: row.ma });
  };

  const boLocKhuPhong = () => ghiLoc({ khuMa: '', phongMa: '' });
  const moRong90Ngay = () => ghiLoc({ tuNgay: luiNgay(89), denNgay: homNay() });

  /** Hai nút của khối rỗng: nới thời gian và bỏ lọc khu/phòng (nếu đang lọc). */
  const khoiRong = (nhan) => (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-10 text-center">
      <p className="text-sm text-on-surface-variant">{nhan}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <ChipLoc onClick={moRong90Ngay}>Mở rộng 90 ngày</ChipLoc>
        {dangLocKhuPhong ? (
          <ChipLoc onClick={boLocKhuPhong}>Bỏ lọc khu/phòng</ChipLoc>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh w-full overflow-y-auto bg-background p-4 sm:p-6">
      <div className="mx-auto flex w-full max-w-content flex-col gap-5">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <h1 className="text-headline-md font-headline-md font-bold text-on-surface">
              Thống kê đánh giá
            </h1>
            <p className="mt-1 text-body-sm text-on-surface-variant">
              Bốn loại độc lập: phòng, dịch vụ, vệ sinh, phục vụ. Bộ lọc áp dụng ngay và được
              giữ trên đường dẫn. Trang chỉ đọc.
              {laSan ? ' Chọn “Tất cả khách sạn” để xem toàn sàn.' : ''}
            </p>
          </div>
          {laSan ? null : (
            <Link
              to={linkTraLoi}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-outline-variant px-3 text-sm font-semibold text-on-surface transition hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                rate_review
              </span>
              Phản hồi nhận xét{soChua > 0 ? ` (${soChua})` : ''}
            </Link>
          )}
        </div>

        <section
          aria-label="Bộ lọc thống kê đánh giá"
          className="flex flex-col gap-4 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4"
        >
          {laSan ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <ChonKhachSan
                giaTri={loc.ksMa}
                onChange={chonKhachSan}
                danhSach={boLocKhachSan?.data || []}
                loading={boLocKhachSan?.loading}
                error={boLocKhachSan?.error}
              />
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
                Thời gian
              </span>
              {PRESET_NGAY.map((preset) => {
                const khoang = khoangPreset(preset.value);
                return (
                  <ChipLoc
                    key={preset.value}
                    active={khoang.tuNgay === loc.tuNgay && khoang.denNgay === loc.denNgay}
                    onClick={() => chonPresetNgay(preset.value)}
                  >
                    {preset.label}
                  </ChipLoc>
                );
              })}
              <span className="ml-auto text-xs text-on-surface-variant">
                {dinhDangNgay(loc.tuNgay)} – {dinhDangNgay(loc.denNgay)}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="min-w-0">
                <span className={NHAN_LOC}>Từ ngày</span>
                <input
                  type="date"
                  value={nhapNgay.tu}
                  max={nhapNgay.den || undefined}
                  onChange={(event) => setNgayDangGo({ ...nhapNgay, tu: event.target.value })}
                  className={O_LOC}
                />
              </label>
              <label className="min-w-0">
                <span className={NHAN_LOC}>Đến ngày</span>
                <input
                  type="date"
                  value={nhapNgay.den}
                  min={nhapNgay.tu || undefined}
                  onChange={(event) => setNgayDangGo({ ...nhapNgay, den: event.target.value })}
                  className={O_LOC}
                />
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
              Loại nhận xét
            </span>
            <div className="flex flex-wrap gap-1.5">
              {LOAI.map((item) => (
                <ChipLoc
                  key={item.value}
                  active={loc.loai === item.value}
                  onClick={() => chonLoai(item.value)}
                >
                  {item.label}
                  <span className="text-xs font-bold">
                    {item.value === 'all' ? soNhanXet : Number(soTheoLoai[item.value]) || 0}
                  </span>
                </ChipLoc>
              ))}
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
                Số sao
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SAO.map((item) => (
                  <ChipLoc
                    key={item.value}
                    active={loc.sao === item.value}
                    onClick={() => ghiLoc({ sao: item.value })}
                  >
                    {item.label}
                  </ChipLoc>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
                Phản hồi
              </span>
              <div className="flex flex-wrap gap-1.5">
                {TRANG_THAI.map((item) => (
                  <ChipLoc
                    key={item.value}
                    active={loc.trangThai === item.value}
                    onClick={() => ghiLoc({ tt: item.value })}
                  >
                    {item.label}
                    <span className="text-xs font-bold">{demTheoTrangThai[item.value]}</span>
                  </ChipLoc>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-outline-variant/60 pt-3">
            {chips.map((chip) => (
              <ChipLoc
                key={chip.khoa}
                onClick={() => boChip(chip.khoa)}
                title={`Bỏ lọc ${chip.nhan}`}
              >
                <span className="min-w-0 truncate">{chip.nhan}</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  close
                </span>
              </ChipLoc>
            ))}

            <ChipLoc
              active={hienNangCao}
              onClick={() => setMoNangCao(!hienNangCao)}
              title="Khu, phòng, danh mục và dịch vụ"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                tune
              </span>
              Bộ lọc nâng cao
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {hienNangCao ? 'expand_less' : 'expand_more'}
              </span>
            </ChipLoc>

            {coLoc ? (
              <button
                type="button"
                onClick={xoaLoc}
                className="ml-auto min-h-11 rounded-lg px-3 text-sm font-semibold text-primary underline-offset-2 transition hover:underline sm:min-h-9"
              >
                Xoá bộ lọc
              </button>
            ) : null}
          </div>

          {hienNangCao ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <label className="min-w-0">
                <span className={NHAN_LOC}>Khu</span>
                <select
                  value={loc.khuMa}
                  onChange={(event) => chonKhu(event.target.value)}
                  className={O_LOC}
                >
                  <option value="">Toàn khách sạn</option>
                  {khuList.map((item) => (
                    <option key={item.ma} value={item.ma}>
                      {item.ten}
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-w-0">
                <span className={NHAN_LOC}>Phòng</span>
                <select
                  value={loc.phongMa}
                  onChange={(event) => chonPhong(event.target.value)}
                  className={O_LOC}
                >
                  <option value="">Mọi phòng</option>
                  {phongList.map((item) => (
                    <option key={item.ma} value={item.ma}>
                      {item.ten}
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-w-0">
                <span className={NHAN_LOC}>Danh mục dịch vụ</span>
                <select
                  value={loc.dmdvksMa}
                  onChange={(event) => chonDanhMuc(event.target.value)}
                  className={O_LOC}
                >
                  <option value="">Mọi danh mục</option>
                  {danhMucList.map((item) => (
                    <option key={item.ma} value={item.ma}>
                      {item.ten}
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-w-0">
                <span className={NHAN_LOC}>Dịch vụ</span>
                <select
                  value={loc.dvksMa}
                  onChange={(event) => ghiLoc({ dvksMa: event.target.value })}
                  className={O_LOC}
                >
                  <option value="">Mọi dịch vụ</option>
                  {dichVuList.map((item) => (
                    <option key={item.ma} value={item.ma}>
                      {item.ten}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : null}

          {loiNgay ? (
            <p className="text-sm font-medium text-error" role="alert">
              {loiNgay}
            </p>
          ) : null}
          {boLocData.error ? (
            <p className="text-sm text-error">
              Không tải được danh mục lọc: {boLocData.error.message}
            </p>
          ) : null}
        </section>

        {tongQuan.error ? (
          <LoiKhoi message={tongQuan.error.message} onRetry={tongQuan.reload} />
        ) : null}

        {dangLocKhuPhong ? (
          <CanhBao>
            Đang thống kê theo khu/phòng: chỉ gồm nhận xét phòng và dịch vụ. Nhận xét vệ sinh
            và phục vụ không gắn khu/phòng nên tạm ẩn - bấm <strong>Xoá bộ lọc</strong> để xem.
          </CanhBao>
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <TheSoLieu
            nhan="Tổng nhận xét"
            icon="reviews"
            noiBat
            giaTri={dangTai ? '…' : soNhanXet}
            ghiChu={`${dinhDangNgay(loc.tuNgay)} → ${dinhDangNgay(loc.denNgay)}`}
          />
          <TheSoLieu
            nhan="Điểm trung bình"
            icon="grade"
            giaTri={dangTai ? '…' : `${diem(data.diem_trung_binh)}/5`}
            ghiChu="Trên mọi nhận xét khớp bộ lọc"
          />
          <div className="flex flex-col rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4">
            <div className="flex items-center gap-2 text-on-surface-variant">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                mark_chat_unread
              </span>
              <p className="text-xs font-semibold uppercase tracking-wide">Chưa phản hồi</p>
            </div>
            <p className="mt-1 text-xl font-bold text-on-surface sm:text-2xl">
              {dangTai ? '…' : soChua}
            </p>
            <p className="mt-0.5 text-xs text-on-surface-variant">Cần trả lời khách</p>
            {!laSan && !dangTai && soChua > 0 ? (
              <Link
                to={linkTraLoi}
                className="mt-2 inline-flex min-h-9 w-fit items-center gap-1 rounded-lg bg-primary px-3 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
              >
                Trả lời
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            ) : null}
          </div>
          <TheSoLieu
            nhan="Đã phản hồi"
            icon="mark_chat_read"
            giaTri={dangTai ? '…' : Number(data.so_da_phan_hoi) || 0}
            ghiChu={`Tỷ lệ ${Number(data.ty_le_phan_hoi) || 0}%`}
          />
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
            Điểm theo loại
          </h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <TheDiem
              nhan="Phòng"
              icon="star"
              giaTri={dangTai ? null : data.diem_phong}
              soLuong={Number(data.so_phong) || 0}
            />
            <TheDiem
              nhan="Dịch vụ"
              icon="room_service"
              giaTri={dangTai ? null : data.diem_dichvu}
              soLuong={Number(data.so_dichvu) || 0}
            />
            <TheDiem
              nhan="Vệ sinh"
              icon="cleaning_services"
              giaTri={dangTai ? null : data.diem_vesinh}
              soLuong={Number(data.so_vesinh) || 0}
            />
            <TheDiem
              nhan="Phục vụ"
              icon="support_agent"
              giaTri={dangTai ? null : data.diem_phucvu}
              soLuong={Number(data.so_phucvu) || 0}
            />
          </div>
        </div>

        <div className="grid gap-5 3xl:grid-cols-2 3xl:items-start">
          <section className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-title-lg font-title-lg font-semibold text-on-surface">
                  Nhận xét theo thời gian
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Mỗi dòng là một kỳ; mới nhất trước.
                  {laSan ? '' : ' Bấm kỳ để mở danh sách nhận xét của kỳ đó.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {NHOM_THOI_GIAN.map((item) => (
                  <ChipLoc
                    key={item.value}
                    active={nhomThoiGian === item.value}
                    onClick={() => ghiLoc({ nhomTg: item.value })}
                  >
                    {item.label}
                  </ChipLoc>
                ))}
              </div>
            </div>

            {thoiGian.loading ? (
              <TaiKhoi soDong={4} />
            ) : thoiGian.error ? (
              <LoiKhoi message={thoiGian.error} onRetry={thoiGian.reload} />
            ) : thoiGian.items.length === 0 ? (
              khoiRong(
                `Không có nhận xét nào trong ${dinhDangNgay(loc.tuNgay)} – ${dinhDangNgay(
                  loc.denNgay
                )}.`
              )
            ) : (
              <>
                <div className="flex flex-col gap-2 sm:hidden">
                  {thoiGian.items.map((row) => {
                    const link = linkTuKy(row);
                    const noiDung = (
                      <>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold text-on-surface">{row.nhan}</span>
                          <span className="text-xs text-on-surface-variant">
                            {row.so_nhan_xet} nhận xét · TB {diem(row.diem_trung_binh)}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {loaiCuaDong(row).map((loai) => (
                            <span
                              key={loai.nhan}
                              className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2 py-0.5 text-xs text-on-surface-variant"
                            >
                              {loai.nhan}
                              <b className="font-semibold text-on-surface">
                                {Number(loai.so) || 0}
                              </b>
                              {Number(loai.so) > 0 ? (
                                <span>· {diem(loai.diemSo, 1)}</span>
                              ) : null}
                            </span>
                          ))}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                          <span className="font-medium text-amber-700">
                            Chưa PH {row.so_chua_phan_hoi}
                          </span>
                          <span className="font-medium text-emerald-700">
                            Đã PH {row.so_da_phan_hoi}
                          </span>
                        </div>
                      </>
                    );
                    return (
                      <article
                        key={row.ky}
                        className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-3"
                      >
                        {link ? (
                          <Link to={link} className="block">
                            {noiDung}
                          </Link>
                        ) : (
                          noiDung
                        )}
                      </article>
                    );
                  })}
                </div>

                <div className="hidden sm:block">
                  <Bang minWidthClass="min-w-[36rem] lg:min-w-[64rem]">
                    <thead>
                      <tr className="bg-surface-container-low">
                        <Th dau>Kỳ</Th>
                        <Th canPhai>Tổng</Th>
                        <Th canPhai>Điểm TB</Th>
                        <Th canPhai>Phòng</Th>
                        <Th canPhai className="hidden lg:table-cell">
                          Dịch vụ
                        </Th>
                        <Th canPhai className="hidden lg:table-cell">
                          Vệ sinh
                        </Th>
                        <Th canPhai className="hidden lg:table-cell">
                          Phục vụ
                        </Th>
                        <Th canPhai>Chưa PH</Th>
                        <Th canPhai>Đã PH</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {thoiGian.items.map((row) => {
                        const link = linkTuKy(row);
                        return (
                          <tr
                            key={row.ky}
                            onClick={link ? () => navigate(link) : undefined}
                            className={`hover:bg-surface-container-low/60 ${
                              link ? 'cursor-pointer' : ''
                            }`}
                          >
                            <Td dau>
                              {link ? (
                                <Link
                                  to={link}
                                  onClick={(event) => event.stopPropagation()}
                                  className="text-primary underline-offset-2 hover:underline"
                                >
                                  {row.nhan}
                                </Link>
                              ) : (
                                row.nhan
                              )}
                            </Td>
                            <Td canPhai className="font-semibold">
                              {row.so_nhan_xet}
                            </Td>
                            <Td canPhai>{diem(row.diem_trung_binh)}</Td>
                            <Td canPhai>
                              <OSoLoai so={row.so_phong} diemSo={row.diem_phong} />
                            </Td>
                            <Td canPhai className="hidden lg:table-cell">
                              <OSoLoai so={row.so_dichvu} diemSo={row.diem_dichvu} />
                            </Td>
                            <Td canPhai className="hidden lg:table-cell">
                              <OSoLoai so={row.so_vesinh} diemSo={row.diem_vesinh} />
                            </Td>
                            <Td canPhai className="hidden lg:table-cell">
                              <OSoLoai so={row.so_phucvu} diemSo={row.diem_phucvu} />
                            </Td>
                            <Td canPhai>{row.so_chua_phan_hoi}</Td>
                            <Td canPhai>
                              {row.so_da_phan_hoi}
                              <ThanhTyLe
                                tu={row.so_chua_phan_hoi}
                                mau={row.so_da_phan_hoi}
                                nhan="Tỷ lệ đã phản hồi"
                              />
                            </Td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Bang>
                </div>

                <Pagination
                  page={thoiGian.page}
                  pageSize={thoiGian.pageSize}
                  total={thoiGian.total}
                  totalPages={thoiGian.totalPages}
                  totalLabel="kỳ"
                  onPageChange={thoiGian.setPage}
                  onPageSizeChange={thoiGian.setPageSize}
                  stacked
                />
              </>
            )}
          </section>

          <section className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-title-lg font-title-lg font-semibold text-on-surface">
                  Nhận xét theo nhóm
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Nhóm “Khu” không gồm vệ sinh/phục vụ vì hai loại này không gắn khu.
                  {laSan ? '' : ' Bấm tên nhóm để mở danh sách nhận xét đã lọc.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {NHOM_PHAN_TICH.map((item) => (
                  <ChipLoc
                    key={item.value}
                    active={nhomPhanTich === item.value}
                    onClick={() => ghiLoc({ nhomPt: item.value })}
                  >
                    {item.label}
                  </ChipLoc>
                ))}
              </div>
            </div>

            {theoNhom.loading ? (
              <TaiKhoi soDong={4} />
            ) : theoNhom.error ? (
              <LoiKhoi message={theoNhom.error} onRetry={theoNhom.reload} />
            ) : theoNhom.items.length === 0 ? (
              khoiRong('Chưa có dữ liệu cho nhóm đã chọn.')
            ) : (
              <>
                <div className="flex flex-col gap-2 sm:hidden">
                  {theoNhom.items.map((row) => {
                    const link = linkTuNhom(row);
                    const noiDung = (
                      <>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="min-w-0 break-words text-sm font-semibold text-on-surface">
                            {row.ten}
                          </span>
                          <span className="text-xs text-on-surface-variant">
                            {row.so_nhan_xet} nhận xét · TB {diem(row.diem_trung_binh)}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {loaiCuaDong(row).map((loai) => (
                            <span
                              key={loai.nhan}
                              className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2 py-0.5 text-xs text-on-surface-variant"
                            >
                              {loai.nhan}
                              <b className="font-semibold text-on-surface">
                                {Number(loai.so) || 0}
                              </b>
                              {Number(loai.so) > 0 ? (
                                <span>· {diem(loai.diemSo, 1)}</span>
                              ) : null}
                            </span>
                          ))}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                          <span className="font-medium text-amber-700">
                            Chưa PH {row.so_chua_phan_hoi}
                          </span>
                          <span className="font-medium text-emerald-700">
                            Đã PH {row.so_da_phan_hoi}
                          </span>
                        </div>
                      </>
                    );
                    return (
                      <article
                        key={row.ma}
                        className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-3"
                      >
                        {link ? (
                          <Link to={link} className="block">
                            {noiDung}
                          </Link>
                        ) : (
                          noiDung
                        )}
                      </article>
                    );
                  })}
                </div>

                <div className="hidden sm:block">
                  <Bang minWidthClass="min-w-[36rem] lg:min-w-[64rem]">
                    <thead>
                      <tr className="bg-surface-container-low">
                        <Th dau>Nhóm</Th>
                        <Th canPhai>Tổng</Th>
                        <Th canPhai>Điểm TB</Th>
                        <Th canPhai>Phòng</Th>
                        <Th canPhai className="hidden lg:table-cell">
                          Dịch vụ
                        </Th>
                        <Th canPhai className="hidden lg:table-cell">
                          Vệ sinh
                        </Th>
                        <Th canPhai className="hidden lg:table-cell">
                          Phục vụ
                        </Th>
                        <Th canPhai>Chưa PH</Th>
                        <Th canPhai>Đã PH</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {theoNhom.items.map((row) => {
                        const link = linkTuNhom(row);
                        return (
                          <tr
                            key={row.ma}
                            onClick={link ? () => navigate(link) : undefined}
                            className={`hover:bg-surface-container-low/60 ${
                              link ? 'cursor-pointer' : ''
                            }`}
                          >
                            <Td dau>
                              {link ? (
                                <Link
                                  to={link}
                                  onClick={(event) => event.stopPropagation()}
                                  className="break-words text-primary underline-offset-2 hover:underline"
                                >
                                  {row.ten}
                                </Link>
                              ) : (
                                <span className="break-words">{row.ten}</span>
                              )}
                            </Td>
                            <Td canPhai className="font-semibold">
                              {row.so_nhan_xet}
                            </Td>
                            <Td canPhai>{diem(row.diem_trung_binh)}</Td>
                            <Td canPhai>
                              <OSoLoai so={row.so_phong} diemSo={row.diem_phong} />
                            </Td>
                            <Td canPhai className="hidden lg:table-cell">
                              <OSoLoai so={row.so_dichvu} diemSo={row.diem_dichvu} />
                            </Td>
                            <Td canPhai className="hidden lg:table-cell">
                              <OSoLoai so={row.so_vesinh} diemSo={row.diem_vesinh} />
                            </Td>
                            <Td canPhai className="hidden lg:table-cell">
                              <OSoLoai so={row.so_phucvu} diemSo={row.diem_phucvu} />
                            </Td>
                            <Td canPhai>{row.so_chua_phan_hoi}</Td>
                            <Td canPhai>
                              {row.so_da_phan_hoi}
                              <ThanhTyLe
                                tu={row.so_chua_phan_hoi}
                                mau={row.so_da_phan_hoi}
                                nhan="Tỷ lệ đã phản hồi"
                              />
                            </Td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Bang>
                </div>

                <Pagination
                  page={theoNhom.page}
                  pageSize={theoNhom.pageSize}
                  total={theoNhom.total}
                  totalPages={theoNhom.totalPages}
                  totalLabel="nhóm"
                  onPageChange={theoNhom.setPage}
                  onPageSizeChange={theoNhom.setPageSize}
                  stacked
                />
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default ThongKeDanhGia;
