// src/components/datphong/ChiTietDon.jsx
import {
  formatNgay,
  formatThoiDiem,
  formatTien,
  lopTrangThai,
  lopTrangThaiTien,
  nhanTrangThai,
  nhanTrangThaiTien,
} from '../../utils/donDatPhong';

/**
 * Khối chi tiết một đơn đặt phòng + dịch vụ, dùng chung cho màn **khách**
 * (UC-KH-TAIKHOAN-03) và màn **khách sạn** (UC-KS-DONHANG-01).
 *
 * - Chỉ nhận props, không gọi API (FE-CP-01).
 * - `hienPhong = false` cho màn khách: BE đã bỏ `phong_ten`/`phong_so` khỏi payload nên
 *   component cũng không vẽ hai trường đó; bảng phòng chỉ hiện khung giờ, ngày, số lượng, tiền.
 * - `hienPhong = true` cho màn khách sạn: hiện tên/số phòng và **giá khách sạn nhận**
 *   (`giathue`) để đối soát với phần khách trả (`dongia`), kèm **phí sàn** của đơn.
 * - `thanhToanSlot` là chỗ trang khách gắn nút/hộp thoại thanh toán QR; component không
 *   tự gọi API thanh toán (FE-CP-01).
 *
 * @param {{don: object, hienPhong?: boolean, thanhToanSlot?: import('react').ReactNode}} props
 */

const O_NHAN = 'min-w-0';
const NHAN = 'text-xs uppercase tracking-wide text-outline';
const GIA_TRI = 'mt-0.5 break-words text-sm font-medium text-on-surface';

/** Một dòng "nhãn — giá trị" trong lưới thông tin đơn. */
const ThongTin = ({ nhan, children }) => (
  <div className={O_NHAN}>
    <dt className={NHAN}>{nhan}</dt>
    <dd className={GIA_TRI}>{children || '—'}</dd>
  </div>
);

/** Bảng chi tiết dùng chung cho dòng phòng và dòng dịch vụ. */
const BangChiTiet = ({ caption, cot, dong, rong }) => {
  if (!dong.length) {
    return (
      <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-5 text-center text-sm text-on-surface-variant">
        {rong}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-outline-variant/60">
      <table className="w-full min-w-[34rem] border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="bg-surface-container-low text-on-surface">
            {cot.map((item) => (
              <th
                key={item.key}
                scope="col"
                className={`border-b border-outline-variant/60 px-3 py-2 font-semibold ${
                  item.so ? 'text-right' : 'text-left'
                } ${item.an ? 'hidden sm:table-cell' : ''}`}
              >
                {item.nhan}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dong.map((row) => (
            <tr key={row.key} className="odd:bg-surface-container-lowest even:bg-surface-container-low/40">
              {cot.map((item) => (
                <td
                  key={item.key}
                  className={`border-b border-outline-variant/40 px-3 py-2 ${
                    item.so ? 'whitespace-nowrap text-right tabular-nums' : 'text-left'
                  } ${item.an ? 'hidden sm:table-cell' : ''}`}
                >
                  {row[item.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const ChiTietDon = ({ don, hienPhong = false, thanhToanSlot = null }) => {
  if (!don) return null;

  const phong = Array.isArray(don.phong) ? don.phong : [];
  const dichVu = Array.isArray(don.dichVu) ? don.dichVu : [];
  const lichSu = Array.isArray(don.lichSuTrangThai) ? don.lichSuTrangThai : [];

  const cotPhong = [
    { key: 'ngay', nhan: 'Ngày' },
    ...(hienPhong ? [{ key: 'phong', nhan: 'Phòng', an: true }] : []),
    { key: 'khungGio', nhan: 'Khung giờ' },
    { key: 'soLuong', nhan: 'SL', so: true },
    { key: 'dongia', nhan: 'Đơn giá', so: true },
    ...(hienPhong ? [{ key: 'giathue', nhan: 'KS nhận', so: true, an: true }] : []),
    { key: 'thanhTien', nhan: 'Thành tiền', so: true },
  ];

  const dongPhong = phong.map((row, index) => ({
    key: `${row.phong_ma}-${row.kg_ma}-${row.ngay}-${index}`,
    ngay: formatNgay(row.ngay),
    phong: row.phong_ten ? `${row.phong_ten}${row.phong_so ? ` (${row.phong_so})` : ''}` : row.phong_ma,
    khungGio: row.kg_ten || row.kg_ma,
    soLuong: row.so_luong,
    dongia: formatTien(row.dongia),
    giathue: formatTien(row.giathue),
    thanhTien: formatTien(row.thanh_tien),
  }));

  const cotDichVu = [
    { key: 'ngay', nhan: 'Ngày' },
    { key: 'ten', nhan: 'Dịch vụ' },
    { key: 'soLuong', nhan: 'SL', so: true },
    { key: 'dongia', nhan: 'Đơn giá', so: true },
    ...(hienPhong ? [{ key: 'giathue', nhan: 'KS nhận', so: true, an: true }] : []),
    { key: 'thanhTien', nhan: 'Thành tiền', so: true },
  ];

  const dongDichVu = dichVu.map((row, index) => ({
    key: `${row.dvks_ma}-${row.ngay}-${index}`,
    ngay: formatNgay(row.ngay),
    ten: row.dvks_ten || row.dvks_ma,
    soLuong: row.so_luong,
    dongia: formatTien(row.dongia),
    giathue: formatTien(row.giathue),
    thanhTien: formatTien(row.thanh_tien),
  }));

  return (
    <div className="space-y-4">
      {/* ===== Đầu đơn: mã, trạng thái, tổng tiền ===== */}
      <section className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-on-surface sm:text-xl">{don.hdks_ma}</h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${lopTrangThai(
                  don.ttd_ma
                )}`}
              >
                {nhanTrangThai(don)}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${lopTrangThaiTien(
                  don.trang_thai_tt
                )}`}
              >
                {nhanTrangThaiTien(don.trang_thai_tt)}
              </span>
            </div>
            <p className="mt-1 text-xs text-on-surface-variant">
              Đặt lúc {formatThoiDiem(don.hdks_thoidiemlaphd) || '—'}
            </p>
          </div>

          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-outline">Tổng thanh toán</p>
            <p className="text-xl font-bold text-primary sm:text-2xl">
              {formatTien(don.tong_tien_thanhtoan)}
            </p>
          </div>
        </div>

        <dl className="mt-4 grid gap-3 border-t border-outline-variant/60 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <ThongTin nhan="Khách sạn">{don.ks_ten}</ThongTin>
          <ThongTin nhan="Khách đặt">{don.hdks_tenkhach}</ThongTin>
          <ThongTin nhan="Điện thoại">{don.hdks_sdt}</ThongTin>
          <ThongTin nhan="Email">{don.hdks_email}</ThongTin>
          <ThongTin nhan="Tiền phòng">{formatTien(don.tong_tien_phong)}</ThongTin>
          <ThongTin nhan="Tiền dịch vụ">{formatTien(don.tong_tien_dichvu)}</ThongTin>
          {hienPhong && <ThongTin nhan="Phí sàn (KS trả)">{formatTien(don.phi_san)}</ThongTin>}
          {don.trang_thai_tt === 'CHUA_THANH_TOAN' && don.han_thanh_toan && (
            <ThongTin nhan="Hạn thanh toán">{formatThoiDiem(don.han_thanh_toan)}</ThongTin>
          )}
          <div className="sm:col-span-2 lg:col-span-3">
            <dt className={NHAN}>Ghi chú</dt>
            <dd className="mt-0.5 whitespace-pre-line break-words text-sm text-on-surface-variant">
              {don.hdks_ghichu || '—'}
            </dd>
          </div>
        </dl>
      </section>

      {/* ===== Thanh toán QR: do trang truyền vào (màn khách) ===== */}
      {thanhToanSlot}

      {/* ===== Chi tiết phòng ===== */}
      <section className="space-y-2">
        <h3 className="text-base font-semibold text-on-surface">
          Phòng đã đặt
          <span className="ml-2 text-sm font-normal text-on-surface-variant">
            {phong.length} dòng
          </span>
        </h3>
        <BangChiTiet
          caption="Các dòng phòng của đơn"
          cot={cotPhong}
          dong={dongPhong}
          rong="Đơn không có dòng phòng nào."
        />
      </section>

      {/* ===== Chi tiết dịch vụ ===== */}
      <section className="space-y-2">
        <h3 className="text-base font-semibold text-on-surface">
          Dịch vụ đã đặt
          <span className="ml-2 text-sm font-normal text-on-surface-variant">
            {dichVu.length} dòng
          </span>
        </h3>
        <BangChiTiet
          caption="Các dòng dịch vụ của đơn"
          cot={cotDichVu}
          dong={dongDichVu}
          rong="Đơn không kèm dịch vụ nào."
        />
      </section>

      {/* ===== Lịch sử trạng thái ===== */}
      <section className="space-y-2">
        <h3 className="text-base font-semibold text-on-surface">Trạng thái đơn</h3>
        {lichSu.length ? (
          <ol className="space-y-2">
            {lichSu.map((row, index) => (
              <li
                key={`${row.ttd_ma}-${row.thoidiem}-${index}`}
                className="flex min-w-0 items-start gap-3 rounded-xl border border-outline-variant/60 bg-surface-container-lowest px-3 py-2"
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-container/15 text-primary">
                  <span className="material-symbols-outlined text-[16px]">flag</span>
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface">{row.ttd_ten}</p>
                  <p className="text-xs text-on-surface-variant">
                    {formatThoiDiem(row.thoidiem) || '—'}
                    {row.ghi_chu ? ` · ${row.ghi_chu}` : ''}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-5 text-center text-sm text-on-surface-variant">
            Chưa có mốc trạng thái nào.
          </p>
        )}
      </section>
    </div>
  );
};

export default ChiTietDon;
