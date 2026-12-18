// src/pages/hotel/ThongKeDanhGia.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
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
} from '../../components/thongke/thongKeFormat';
import {
  TheSoLieu,
  TaiKhoi,
  LoiKhoi,
  RongKhoi,
  Bang,
  Th,
  Td,
  CanhBao,
} from '../../components/thongke/ThongKeUI';

/** `Date` → `YYYY-MM-DD` theo giờ máy (không dùng toISOString). */
const ngayISO = (date) => {
  const thang = String(date.getMonth() + 1).padStart(2, '0');
  const ngay = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${thang}-${ngay}`;
};

const homNay = () => ngayISO(new Date());
const dauThang = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
};

const LOAI = [
  { value: 'all', label: 'Cả 4 loại' },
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
  { value: 'tat_ca', label: 'Mọi phản hồi' },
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

const locBanDau = (laSan = false) => ({
  tuNgay: dauThang(),
  denNgay: homNay(),
  khuMa: '',
  phongMa: '',
  dvksMa: '',
  dmdvksMa: '',
  loai: 'all',
  sao: 'all',
  trangThai: 'tat_ca',
  ...(laSan ? { ksMa: '' } : {}),
});

/** Bộ lọc con gắn với một khách sạn cụ thể - đổi khách sạn phải xoá. */
const LOC_THEO_KHACH_SAN = ['khuMa', 'phongMa', 'dvksMa', 'dmdvksMa'];

/**
 * Thống kê nhận xét của khách sạn (UC-KS-THONGKE-02) và của sàn
 * (UC-ADM-THONGKE-01 — `laSan`, dùng lại đúng giao diện, thêm bộ lọc khách sạn).
 *
 * Gồm cả 4 loại: phòng, dịch vụ, vệ sinh, phục vụ. Lọc theo thời gian, khu, phòng,
 * dịch vụ, danh mục, loại, số sao và trạng thái phản hồi. Khi lọc theo khu/phòng,
 * nhận xét vệ sinh/phục vụ (không gắn khu/phòng) không xuất hiện - bấm “Toàn khách sạn”
 * để xem lại. Trang chỉ đọc; phản hồi thực hiện ở màn Nhận xét của khách.
 *
 * `boLocKhachSan` do trang admin truyền vào (kết quả `useKhachSanLoc`); trang khách sạn
 * không truyền nên không gọi API danh sách khách sạn.
 */
const ThongKeDanhGia = ({ laSan = false, boLocKhachSan }) => {
  const nguon = laSan ? thongKeSanService : danhGiaKSService;
  const nguonBoLoc = laSan ? thongKeSanService : thongKeKSService;

  const [boLoc, setBoLoc] = useState(() => locBanDau(laSan));
  const [nhap, setNhap] = useState(() => locBanDau(laSan));
  const [loiNhap, setLoiNhap] = useState('');
  const [nhomThoiGian, setNhomThoiGian] = useState('ngay');
  const [nhomPhanTich, setNhomPhanTich] = useState('loai');

  const boLocData = useBoLocDanhGia(boLoc.ksMa || '', nguonBoLoc);
  const tongQuan = useDanhGiaTongQuan(boLoc, nguon);

  const thoiGian = useDanhGiaTheoThoiGian({ ...boLoc, nhom: nhomThoiGian }, nguon);
  const theoNhom = useDanhGiaTheoNhom({ ...boLoc, nhom: nhomPhanTich }, nguon);

  const doiNhap = (field, value) => {
    setNhap((cu) => {
      const next = { ...cu, [field]: value };
      if (field === 'khuMa') next.phongMa = '';
      if ((field === 'khuMa' || field === 'phongMa') && value) {
        if (next.loai === 'vesinh' || next.loai === 'phucvu') next.loai = 'all';
      }
      return next;
    });
  };

  const resetTrang = () => {
    if (thoiGian.page !== 1) thoiGian.setPage(1);
    if (theoNhom.page !== 1) theoNhom.setPage(1);
  };

  const apDung = (event) => {
    event.preventDefault();
    if (nhap.tuNgay && nhap.denNgay && nhap.tuNgay > nhap.denNgay) {
      setLoiNhap('Từ ngày phải trước hoặc bằng đến ngày.');
      return;
    }
    setLoiNhap('');
    // Lọc theo khu/phòng thì vệ sinh/phục vụ không gắn khu/phòng ⇒ đưa về "Cả 4 loại".
    const locTheoKhuPhong = Boolean(nhap.khuMa || nhap.phongMa);
    const loaiHopLe =
      locTheoKhuPhong && (nhap.loai === 'vesinh' || nhap.loai === 'phucvu')
        ? 'all'
        : nhap.loai;
    const next = { ...nhap, loai: loaiHopLe };
    // Đổi khách sạn ⇒ khu/phòng/dịch vụ của khách sạn cũ không còn giá trị.
    if (laSan && next.ksMa !== boLoc.ksMa) {
      LOC_THEO_KHACH_SAN.forEach((field) => {
        next[field] = '';
      });
    }
    setNhap(next);
    setBoLoc({ ...next });
    resetTrang();
  };

  const chonToanKhachSan = () => {
    setNhap((cu) => ({ ...cu, khuMa: '', phongMa: '' }));
    setBoLoc((cu) => ({ ...cu, khuMa: '', phongMa: '' }));
    resetTrang();
  };

  const doiNhomThoiGian = (value) => {
    setNhomThoiGian(value);
    if (thoiGian.page !== 1) thoiGian.setPage(1);
  };

  const doiNhomPhanTich = (value) => {
    setNhomPhanTich(value);
    if (theoNhom.page !== 1) theoNhom.setPage(1);
  };

  const tuyChon = boLocData.data || {};
  const khuList = tuyChon.khu || [];
  const phongList = (tuyChon.phong || []).filter(
    (item) => !nhap.khuMa || item.khu_ma === nhap.khuMa
  );
  const danhMucList = tuyChon.danh_muc_dich_vu || [];
  const dichVuList = (tuyChon.dich_vu || []).filter(
    (item) => !nhap.dmdvksMa || item.dmdvks_ma === nhap.dmdvksMa
  );

  const data = tongQuan.data || {};
  const dangTai = tongQuan.loading && !tongQuan.data;
  const dangLocKhuPhong = Boolean(boLoc.khuMa || boLoc.phongMa);

  return (
    <div className="min-h-dvh w-full overflow-y-auto bg-background p-4 sm:p-6">
      <div className="mx-auto flex w-full max-w-content flex-col gap-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-headline-md font-headline-md font-bold text-on-surface">
              Thống kê đánh giá
            </h1>
            <p className="mt-1 text-body-sm text-on-surface-variant">
              Bốn loại độc lập: phòng, dịch vụ, vệ sinh, phục vụ. Trang chỉ đọc.
              {laSan ? ' Chọn “Tất cả khách sạn” để xem toàn sàn.' : ''}
            </p>
          </div>
          {laSan ? null : (
            <Link
              to="/hotel/danh-gia"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-outline-variant px-3 text-sm font-semibold text-on-surface transition hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                rate_review
              </span>
              Phản hồi nhận xét
            </Link>
          )}
        </div>

        <form
          onSubmit={apDung}
          className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4">
            <label className="min-w-0">
              <span className={NHAN_LOC}>Từ ngày</span>
              <input
                type="date"
                value={nhap.tuNgay}
                max={nhap.denNgay || undefined}
                onChange={(event) => doiNhap('tuNgay', event.target.value)}
                className={O_LOC}
              />
            </label>
            <label className="min-w-0">
              <span className={NHAN_LOC}>Đến ngày</span>
              <input
                type="date"
                value={nhap.denNgay}
                min={nhap.tuNgay || undefined}
                onChange={(event) => doiNhap('denNgay', event.target.value)}
                className={O_LOC}
              />
            </label>
            {laSan ? (
              <ChonKhachSan
                giaTri={nhap.ksMa || ''}
                onChange={(value) => doiNhap('ksMa', value)}
                danhSach={boLocKhachSan?.data || []}
                loading={boLocKhachSan?.loading}
                error={boLocKhachSan?.error}
              />
            ) : null}
            <label className="min-w-0">
              <span className={NHAN_LOC}>Khu</span>
              <select
                value={nhap.khuMa}
                onChange={(event) => doiNhap('khuMa', event.target.value)}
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
                value={nhap.phongMa}
                onChange={(event) => doiNhap('phongMa', event.target.value)}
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
                value={nhap.dmdvksMa}
                onChange={(event) => {
                  doiNhap('dmdvksMa', event.target.value);
                  doiNhap('dvksMa', '');
                }}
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
                value={nhap.dvksMa}
                onChange={(event) => doiNhap('dvksMa', event.target.value)}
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
            <label className="min-w-0">
              <span className={NHAN_LOC}>Loại nhận xét</span>
              <select
                value={nhap.loai}
                onChange={(event) => doiNhap('loai', event.target.value)}
                className={O_LOC}
              >
                {LOAI.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-0">
              <span className={NHAN_LOC}>Số sao</span>
              <select
                value={nhap.sao}
                onChange={(event) => doiNhap('sao', event.target.value)}
                className={O_LOC}
              >
                {SAO.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-0">
              <span className={NHAN_LOC}>Trạng thái phản hồi</span>
              <select
                value={nhap.trangThai}
                onChange={(event) => doiNhap('trangThai', event.target.value)}
                className={O_LOC}
              >
                {TRANG_THAI.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex min-w-0 items-end">
              <button
                type="submit"
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  filter_alt
                </span>
                Áp dụng
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={chonToanKhachSan}
              aria-pressed={!dangLocKhuPhong}
              className={`min-h-11 rounded-full border px-3 text-sm font-semibold transition sm:min-h-9 ${
                !dangLocKhuPhong
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
              }`}
            >
              Toàn khách sạn
            </button>
            <span className="text-xs text-on-surface-variant">
              Lọc theo khu/phòng chỉ thống kê nhận xét phòng và dịch vụ.
            </span>
          </div>

          {loiNhap ? (
            <p className="mt-3 text-sm font-medium text-error" role="alert">
              {loiNhap}
            </p>
          ) : null}
          {boLocData.error ? (
            <p className="mt-3 text-sm text-error">
              Không tải được danh mục lọc: {boLocData.error.message}
            </p>
          ) : null}
        </form>

        {tongQuan.error ? (
          <LoiKhoi message={tongQuan.error.message} onRetry={tongQuan.reload} />
        ) : null}

        {dangLocKhuPhong ? (
          <CanhBao>
            Đang thống kê theo khu/phòng: chỉ gồm nhận xét phòng và dịch vụ. Nhận xét vệ sinh
            và phục vụ không gắn khu/phòng nên tạm ẩn - bấm <strong>Toàn khách sạn</strong> để xem.
          </CanhBao>
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <TheSoLieu
            nhan="Tổng nhận xét"
            icon="reviews"
            noiBat
            giaTri={dangTai ? '…' : Number(data.so_nhan_xet) || 0}
            ghiChu={`${boLoc.tuNgay} → ${boLoc.denNgay}`}
          />
          <TheSoLieu
            nhan="Điểm phòng"
            icon="star"
            giaTri={dangTai ? '…' : `${diem(data.diem_phong, 1)}/5`}
            ghiChu={`${Number(data.so_phong) || 0} nhận xét`}
          />
          <TheSoLieu
            nhan="Điểm dịch vụ"
            icon="room_service"
            giaTri={dangTai ? '…' : `${diem(data.diem_dichvu, 1)}/5`}
            ghiChu={`${Number(data.so_dichvu) || 0} nhận xét`}
          />
          <TheSoLieu
            nhan="Điểm vệ sinh"
            icon="cleaning_services"
            giaTri={dangTai ? '…' : `${diem(data.diem_vesinh, 2)}/5`}
            ghiChu={`${Number(data.so_vesinh) || 0} nhận xét`}
          />
          <TheSoLieu
            nhan="Điểm phục vụ"
            icon="support_agent"
            giaTri={dangTai ? '…' : `${diem(data.diem_phucvu, 2)}/5`}
            ghiChu={`${Number(data.so_phucvu) || 0} nhận xét`}
          />
          <TheSoLieu
            nhan="Chưa phản hồi"
            icon="mark_chat_unread"
            giaTri={dangTai ? '…' : Number(data.so_chua_phan_hoi) || 0}
            ghiChu="Cần trả lời khách"
          />
          <TheSoLieu
            nhan="Đã phản hồi"
            icon="mark_chat_read"
            giaTri={dangTai ? '…' : Number(data.so_da_phan_hoi) || 0}
            ghiChu={`Tỷ lệ ${Number(data.ty_le_phan_hoi) || 0}%`}
          />
          <TheSoLieu
            nhan="Điểm trung bình"
            icon="grade"
            giaTri={dangTai ? '…' : `${diem(data.diem_trung_binh, 2)}/5`}
            ghiChu="Trên mọi nhận xét khớp bộ lọc"
          />
        </div>

        <section className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-title-lg font-title-lg font-semibold text-on-surface">
                Nhận xét theo thời gian
              </h2>
              <p className="text-xs text-on-surface-variant">
                Mỗi dòng là một kỳ; sắp xếp mới nhất trước.
              </p>
            </div>
            <label className="w-full min-w-0 sm:max-w-[16rem]">
              <span className="sr-only">Nhóm thời gian</span>
              <select
                value={nhomThoiGian}
                onChange={(event) => doiNhomThoiGian(event.target.value)}
                className={O_LOC}
              >
                {NHOM_THOI_GIAN.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {thoiGian.loading ? (
            <TaiKhoi soDong={4} />
          ) : thoiGian.error ? (
            <LoiKhoi message={thoiGian.error} onRetry={thoiGian.reload} />
          ) : thoiGian.items.length === 0 ? (
            <RongKhoi>Chưa có nhận xét nào khớp bộ lọc.</RongKhoi>
          ) : (
            <>
              <Bang minWidthClass="min-w-[64rem]">
                <thead>
                  <tr className="bg-surface-container-low">
                    <Th dau>Kỳ</Th>
                    <Th canPhai>Tổng</Th>
                    <Th canPhai>Điểm TB</Th>
                    <Th canPhai>Phòng</Th>
                    <Th canPhai>Dịch vụ</Th>
                    <Th canPhai>Vệ sinh</Th>
                    <Th canPhai>Phục vụ</Th>
                    <Th canPhai>Chưa PH</Th>
                    <Th canPhai>Đã PH</Th>
                  </tr>
                </thead>
                <tbody>
                  {thoiGian.items.map((row) => (
                    <tr key={row.ky} className="hover:bg-surface-container-low/60">
                      <Td dau>{row.nhan}</Td>
                      <Td canPhai className="font-semibold">
                        {row.so_nhan_xet}
                      </Td>
                      <Td canPhai>{diem(row.diem_trung_binh)}</Td>
                      <Td canPhai>{row.so_phong}</Td>
                      <Td canPhai>{row.so_dichvu}</Td>
                      <Td canPhai>{row.so_vesinh}</Td>
                      <Td canPhai>{row.so_phucvu}</Td>
                      <Td canPhai>{row.so_chua_phan_hoi}</Td>
                      <Td canPhai>{row.so_da_phan_hoi}</Td>
                    </tr>
                  ))}
                </tbody>
              </Bang>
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
              </p>
            </div>
            <label className="w-full min-w-0 sm:max-w-[16rem]">
              <span className="sr-only">Nhóm phân tích</span>
              <select
                value={nhomPhanTich}
                onChange={(event) => doiNhomPhanTich(event.target.value)}
                className={O_LOC}
              >
                {NHOM_PHAN_TICH.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {theoNhom.loading ? (
            <TaiKhoi soDong={4} />
          ) : theoNhom.error ? (
            <LoiKhoi message={theoNhom.error} onRetry={theoNhom.reload} />
          ) : theoNhom.items.length === 0 ? (
            <RongKhoi>Chưa có dữ liệu cho nhóm đã chọn.</RongKhoi>
          ) : (
            <>
              <Bang minWidthClass="min-w-[62rem]">
                <thead>
                  <tr className="bg-surface-container-low">
                    <Th dau>Nhóm</Th>
                    <Th canPhai>Tổng</Th>
                    <Th canPhai>Điểm TB</Th>
                    <Th canPhai>Phòng</Th>
                    <Th canPhai>Dịch vụ</Th>
                    <Th canPhai>Vệ sinh</Th>
                    <Th canPhai>Phục vụ</Th>
                    <Th canPhai>Chưa PH</Th>
                    <Th canPhai>Đã PH</Th>
                  </tr>
                </thead>
                <tbody>
                  {theoNhom.items.map((row) => (
                    <tr key={row.ma} className="hover:bg-surface-container-low/60">
                      <Td dau>
                        <span className="block break-words">{row.ten}</span>
                        <span className="block font-mono text-xs text-on-surface-variant">
                          {row.ma}
                        </span>
                      </Td>
                      <Td canPhai className="font-semibold">
                        {row.so_nhan_xet}
                      </Td>
                      <Td canPhai>{diem(row.diem_trung_binh)}</Td>
                      <Td canPhai>{row.so_phong}</Td>
                      <Td canPhai>{row.so_dichvu}</Td>
                      <Td canPhai>{row.so_vesinh}</Td>
                      <Td canPhai>{row.so_phucvu}</Td>
                      <Td canPhai>{row.so_chua_phan_hoi}</Td>
                      <Td canPhai>{row.so_da_phan_hoi}</Td>
                    </tr>
                  ))}
                </tbody>
              </Bang>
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
  );
};

export default ThongKeDanhGia;
