// src/pages/hotel/ThongKeDoanhThu.jsx
import { useState } from 'react';
import {
  useDoanhThuTongQuan,
  useDoanhThuTheoThoiGian,
  useDoanhThuTheoNhom,
} from '../../hooks/useThongKeDoanhThu';
import { thongKeKSService } from '../../services/khachsan/thongKeKSService';
import { thongKeSanService } from '../../services/san/thongKeSanService';
import ChonKhachSan from '../../components/thongke/ChonKhachSan';
import Pagination from '../../components/common/Pagination';
import {
  O_LOC,
  NHAN_LOC,
  tien,
} from '../../components/thongke/thongKeFormat';
import {
  TheSoLieu,
  TaiKhoi,
  LoiKhoi,
  RongKhoi,
  Bang,
  Th,
  Td,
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

/** Hai cách tính tiền của một dòng hóa đơn (`TK-03`). */
const CHE_DO = [
  { value: 'ks_nhan', label: 'Thực nhận sau phí' },
  { value: 'khach_tra', label: 'Khách trả' },
];

/** Chỉ hóa đơn đã thanh toán được tính (`TK-04`). */
const NHAN_TRANG_THAI = 'Chỉ tính hóa đơn đã thanh toán';

const NHOM_THOI_GIAN = [
  { value: 'ngay', label: 'Theo ngày' },
  { value: 'thang', label: 'Theo tháng' },
  { value: 'nam', label: 'Theo năm' },
];

const NHOM_PHAN_TICH = [
  { value: 'khu', label: 'Khu' },
  { value: 'danh_muc_phong', label: 'Danh mục phòng' },
  { value: 'loai_phong', label: 'Loại phòng' },
  { value: 'phong', label: 'Phòng' },
  { value: 'danh_muc_dich_vu', label: 'Danh mục dịch vụ' },
  { value: 'dich_vu', label: 'Dịch vụ' },
];

/** Màn sàn có thêm chiều “Khách sạn”: mỗi khách sạn một dòng (`TK-15`). */
const NHOM_PHAN_TICH_SAN = [{ value: 'khach_san', label: 'Khách sạn' }, ...NHOM_PHAN_TICH];

const CHI_TINH = {
  khach_san: 'Tất cả dòng phòng + dịch vụ',
  khu: 'Tất cả dòng phòng + dịch vụ',
  danh_muc_phong: 'Chỉ dòng phòng',
  loai_phong: 'Chỉ dòng phòng',
  phong: 'Chỉ dòng phòng',
  danh_muc_dich_vu: 'Chỉ dòng dịch vụ',
  dich_vu: 'Chỉ dòng dịch vụ',
};

const locBanDau = (laSan = false) => ({
  tuNgay: dauThang(),
  denNgay: homNay(),
  cheDo: 'ks_nhan',
  trangThai: 'da_tt',
  ...(laSan ? { ksMa: '' } : {}),
});

/**
 * Thống kê doanh thu của khách sạn (UC-KS-THONGKE-01) và của sàn
 * (UC-ADM-THONGKE-01 — `laSan`, dùng lại đúng giao diện, thêm bộ lọc khách sạn).
 *
 * Chỉ đọc. Số liệu tính trên dòng hóa đơn theo 2 cách (thực nhận sau phí / khách trả)
 * của hóa đơn **đã thanh toán**. Mốc thời gian là ngày khách thanh toán. Hai bảng đều
 * phân trang phía server.
 *
 * `boLocKhachSan` do trang admin truyền vào (kết quả `useKhachSanLoc`); trang khách sạn
 * không truyền nên không gọi API danh sách khách sạn.
 */
const ThongKeDoanhThu = ({ laSan = false, boLocKhachSan }) => {
  const nguon = laSan ? thongKeSanService : thongKeKSService;

  const [boLoc, setBoLoc] = useState(() => locBanDau(laSan));
  const [nhap, setNhap] = useState(() => locBanDau(laSan));
  const [loiNhap, setLoiNhap] = useState('');
  const [nhomThoiGian, setNhomThoiGian] = useState('ngay');
  const [nhomPhanTich, setNhomPhanTich] = useState('khu');

  const tongQuan = useDoanhThuTongQuan(boLoc, nguon);

  const thoiGian = useDoanhThuTheoThoiGian({ ...boLoc, nhom: nhomThoiGian }, nguon);
  const theoNhom = useDoanhThuTheoNhom({ ...boLoc, nhom: nhomPhanTich }, nguon);

  const doiNhap = (field, value) => setNhap((cu) => ({ ...cu, [field]: value }));

  /** Đổi cách tính là áp dụng ngay (nút gạt), không cần bấm Áp dụng. */
  const doiCheDo = (cheDo) => {
    setNhap((cu) => ({ ...cu, cheDo }));
    setBoLoc((cu) => ({ ...cu, cheDo }));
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
    setBoLoc({ ...nhap });
    if (thoiGian.page !== 1) thoiGian.setPage(1);
    if (theoNhom.page !== 1) theoNhom.setPage(1);
  };

  const doiNhomThoiGian = (value) => {
    setNhomThoiGian(value);
    if (thoiGian.page !== 1) thoiGian.setPage(1);
  };

  const doiNhomPhanTich = (value) => {
    setNhomPhanTich(value);
    if (theoNhom.page !== 1) theoNhom.setPage(1);
  };

  const data = tongQuan.data || {};
  // Trong lúc tải, thẻ không giữ số của bộ lọc trước; khi lỗi không hiện `0 đ` giả.
  const theTien = (value) => (tongQuan.loading ? '…' : tongQuan.error ? '—' : tien(value));
  const theSo = (value) =>
    tongQuan.loading ? '…' : tongQuan.error ? '—' : Number(value) || 0;

  return (
    <div className="min-h-dvh w-full overflow-y-auto bg-background p-4 sm:p-6">
      <div className="mx-auto flex w-full max-w-content flex-col gap-5">
        <div className="min-w-0">
          <h1 className="text-headline-md font-headline-md font-bold text-on-surface">
            Thống kê doanh thu
          </h1>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            Theo ngày khách thanh toán. Đơn vị: đồng.
            {laSan ? ' Chọn “Tất cả khách sạn” để xem toàn sàn.' : ''}
          </p>
        </div>

        <form
          onSubmit={apDung}
          className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4"
        >
          <div
            className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${
              laSan ? 'xl:grid-cols-3 3xl:grid-cols-5' : 'xl:grid-cols-4'
            }`}
          >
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
            <div className="min-w-0">
              <span className={NHAN_LOC}>Trạng thái hóa đơn</span>
              <p className="flex min-h-11 items-center rounded-lg border border-outline-variant bg-surface-container-low px-3 text-sm text-on-surface-variant">
                {NHAN_TRANG_THAI}
              </p>
            </div>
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

          <fieldset className="mt-4 min-w-0">
            <legend className={NHAN_LOC}>Cách tính doanh thu</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CHE_DO.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => doiCheDo(item.value)}
                  aria-pressed={nhap.cheDo === item.value}
                  className={`min-h-11 rounded-lg border px-3 text-sm font-semibold transition ${
                    nhap.cheDo === item.value
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </fieldset>

          {loiNhap ? (
            <p className="mt-3 text-sm font-medium text-error" role="alert">
              {loiNhap}
            </p>
          ) : null}

          <p className="mt-3 text-xs text-on-surface-variant">
            “Khách trả” = đơn giá × số lượng (tiền khách chuyển vào tài khoản khách sạn);
            “Thực nhận sau phí” = giá thuê × số lượng (phần khách sạn giữ lại sau khi trả phí sàn).
          </p>
        </form>

        {tongQuan.error ? (
          <LoiKhoi message={tongQuan.error.message} onRetry={tongQuan.reload} />
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-5">
          <TheSoLieu
            nhan="Tổng doanh thu"
            icon="payments"
            noiBat
            giaTri={theTien(data.tong_doanh_thu)}
            ghiChu={CHE_DO.find((item) => item.value === boLoc.cheDo)?.label}
          />
          <TheSoLieu
            nhan="Doanh thu phòng"
            icon="bed"
            giaTri={theTien(data.doanh_thu_phong)}
            ghiChu={`${Number(data.so_dong_phong) || 0} dòng phòng`}
          />
          <TheSoLieu
            nhan="Doanh thu dịch vụ"
            icon="room_service"
            giaTri={theTien(data.doanh_thu_dichvu)}
            ghiChu={`${Number(data.so_dong_dich_vu) || 0} dòng dịch vụ`}
          />
          <TheSoLieu
            nhan="Phí sàn"
            icon="percent"
            giaTri={theTien(data.phi_san)}
            ghiChu="Chênh lệch khách trả − thực nhận"
          />
          <TheSoLieu
            nhan="Số hóa đơn"
            icon="receipt_long"
            giaTri={theSo(data.so_hoa_don)}
            ghiChu={`${boLoc.tuNgay} → ${boLoc.denNgay}`}
          />
        </div>

        <section className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-title-lg font-title-lg font-semibold text-on-surface">
                Doanh thu theo thời gian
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
            <RongKhoi>Chưa có doanh thu trong khoảng thời gian và bộ lọc đã chọn.</RongKhoi>
          ) : (
            <>
              <Bang minWidthClass="min-w-[60rem]">
                <thead>
                  <tr className="bg-surface-container-low">
                    <Th dau>Kỳ</Th>
                    <Th canPhai>Tổng doanh thu</Th>
                    <Th canPhai>Doanh thu phòng</Th>
                    <Th canPhai>Doanh thu dịch vụ</Th>
                    <Th canPhai>Phí sàn</Th>
                    <Th canPhai>Số hóa đơn</Th>
                    <Th canPhai>Dòng phòng</Th>
                    <Th canPhai>Dòng dịch vụ</Th>
                  </tr>
                </thead>
                <tbody>
                  {thoiGian.items.map((row) => (
                    <tr key={row.ky} className="hover:bg-surface-container-low/60">
                      <Td dau>{row.nhan}</Td>
                      <Td canPhai className="font-semibold">
                        {tien(row.tong_doanh_thu)}
                      </Td>
                      <Td canPhai>{tien(row.doanh_thu_phong)}</Td>
                      <Td canPhai>{tien(row.doanh_thu_dichvu)}</Td>
                      <Td canPhai>{tien(row.phi_san)}</Td>
                      <Td canPhai>{row.so_hoa_don}</Td>
                      <Td canPhai>{row.so_dong_phong}</Td>
                      <Td canPhai>{row.so_dong_dich_vu}</Td>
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
                Doanh thu theo nhóm
              </h2>
              <p className="text-xs text-on-surface-variant">{CHI_TINH[nhomPhanTich]}</p>
            </div>
            <label className="w-full min-w-0 sm:max-w-[16rem]">
              <span className="sr-only">Nhóm phân tích</span>
              <select
                value={nhomPhanTich}
                onChange={(event) => doiNhomPhanTich(event.target.value)}
                className={O_LOC}
              >
                {(laSan ? NHOM_PHAN_TICH_SAN : NHOM_PHAN_TICH).map((item) => (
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
              <Bang minWidthClass="min-w-[64rem]">
                <thead>
                  <tr className="bg-surface-container-low">
                    <Th dau>Nhóm</Th>
                    <Th canPhai>Tổng doanh thu</Th>
                    <Th canPhai>Doanh thu phòng</Th>
                    <Th canPhai>Doanh thu dịch vụ</Th>
                    <Th canPhai>Phí sàn</Th>
                    <Th canPhai>Số hóa đơn</Th>
                    <Th canPhai>Suất phòng</Th>
                    <Th canPhai>Lượt dịch vụ</Th>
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
                        {tien(row.tong_doanh_thu)}
                      </Td>
                      <Td canPhai>{tien(row.doanh_thu_phong)}</Td>
                      <Td canPhai>{tien(row.doanh_thu_dichvu)}</Td>
                      <Td canPhai>{tien(row.phi_san)}</Td>
                      <Td canPhai>{row.so_hoa_don}</Td>
                      <Td canPhai>{row.so_luong_phong}</Td>
                      <Td canPhai>{row.so_luong_dich_vu}</Td>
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

export default ThongKeDoanhThu;
