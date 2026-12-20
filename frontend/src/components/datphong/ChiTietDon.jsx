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
import { NHAN_GIOI_TINH, NHAN_LOAI_GIAY_TO } from '../../utils/leTan';

/**
 * Khối chi tiết một đơn đặt phòng + dịch vụ, dùng chung cho màn **khách**
 * (UC-KH-TAIKHOAN-03) và màn **khách sạn** (UC-KS-DONHANG-01).
 *
 * - Chỉ nhận props, không gọi API (FE-CP-01).
 * - `hienPhong = false` cho màn khách: BE chỉ trả `phong_ten`/`cong_khai` (không trả số phòng
 *   vật lý), nên `hienTenPhong` bật cột **Phòng** với tên phòng bán được + liên kết mở
 *   `/phong/:phongMa` ở tab mới khi phòng còn công khai (`DH-01`, `DH-02`).
 *   Màn khách **không bao giờ** nhận `phongVatLy`/khách lưu trú (`CI-12`, `CI-25`).
 * - `hienPhong = true` cho màn khách sạn: hiện tên/số phòng và **giá khách sạn nhận**
 *   (`giathue`) để đối soát với phần khách trả (`dongia`), kèm **phí sàn** của đơn,
 *   khối **khách lưu trú** đã khai của từng suất và nút **Sửa khách** khi suất đang ở.
 * - `thanhToanSlot` là chỗ trang khách gắn nút/hộp thoại thanh toán QR; component không
 *   tự gọi API thanh toán (FE-CP-01).
 * - `onSuaKhach` do trang khách sạn truyền vào (mở hộp thoại sửa khách); component chỉ
 *   gọi lại, không tự lưu (`CI-24`).
 *
 * @param {{don: object, hienPhong?: boolean, hienTenPhong?: boolean,
 *   thanhToanSlot?: import('react').ReactNode,
 *   onSuaKhach?: ((suat: object) => void)|null}} props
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

/**
 * Tên phòng ở màn **khách**: link mở trang phòng công khai ở tab mới khi BE báo
 * `cong_khai = true`; phòng đã ngừng nhận đặt thì chỉ hiện tên + ổ khoá (không tạo link 404).
 */
const TenPhongKhach = ({ row }) => {
  const ten = row.phong_ten || row.phong_ma || 'Phòng';

  if (row.cong_khai !== true) {
    return (
      <span
        title="Phòng đã ngừng nhận đặt nên chưa xem được trang phòng."
        className="inline-flex items-center gap-1 text-on-surface-variant"
      >
        {ten}
        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
          lock
        </span>
      </span>
    );
  }

  return (
    <a
      href={`/phong/${encodeURIComponent(row.phong_ma)}`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 font-medium text-primary underline-offset-2 hover:underline focus-visible:rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {ten}
      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
        open_in_new
      </span>
      <span className="sr-only">(mở tab mới)</span>
    </a>
  );
};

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

const ChiTietDon = ({
  don,
  hienPhong = false,
  hienTenPhong = false,
  thanhToanSlot = null,
  onSuaKhach = null,
}) => {
  if (!don) return null;

  const phong = Array.isArray(don.phong) ? don.phong : [];
  const dichVu = Array.isArray(don.dichVu) ? don.dichVu : [];
  const lichSu = Array.isArray(don.lichSuTrangThai) ? don.lichSuTrangThai : [];
  // Chỉ màn khách sạn: từng suất = phòng vật lý + lần nhận phòng thực tế (UC-KS-CHECKIN-01).
  const phongVatLy = Array.isArray(don.phongVatLy) ? don.phongVatLy : [];
  const hienCotPhong = hienPhong || hienTenPhong;

  const cotPhong = [
    { key: 'ngay', nhan: 'Ngày' },
    // Cột phòng màn khách sạn ẩn ở màn hẹp (còn số phòng ở khối suất); màn khách giữ cột này
    // ở mọi bề rộng vì đó là thứ khách cần thấy (`DH-01`).
    ...(hienCotPhong ? [{ key: 'phong', nhan: 'Phòng', an: hienPhong }] : []),
    { key: 'khungGio', nhan: 'Khung giờ' },
    { key: 'soLuong', nhan: 'SL', so: true },
    { key: 'dongia', nhan: 'Đơn giá', so: true },
    ...(hienPhong ? [{ key: 'giathue', nhan: 'KS nhận', so: true, an: true }] : []),
    { key: 'thanhTien', nhan: 'Thành tiền', so: true },
  ];

  const dongPhong = phong.map((row, index) => ({
    key: `${row.phong_ma}-${row.kg_ma}-${row.ngay}-${index}`,
    ngay: formatNgay(row.ngay),
    phong: hienPhong ? (
      row.phong_ten ? `${row.phong_ten}${row.phong_so ? ` (${row.phong_so})` : ''}` : row.phong_ma
    ) : (
      <TenPhongKhach row={row} />
    ),
    khungGio: row.kg_ten || row.kg_ma,
    soLuong: row.so_luong,
    dongia: formatTien(row.dongia),
    giathue: formatTien(row.giathue),
    thanhTien: formatTien(row.thanh_tien),
  }));

  const cotDichVu = [
    { key: 'ngay', nhan: 'Ngày' },
    { key: 'ten', nhan: 'Dịch vụ' },
    { key: 'soLuong', nhan: 'Lượt', so: true },
    { key: 'daDung', nhan: 'Đã dùng', so: true },
    { key: 'dongia', nhan: 'Đơn giá', so: true },
    ...(hienPhong ? [{ key: 'giathue', nhan: 'KS nhận', so: true, an: true }] : []),
    { key: 'thanhTien', nhan: 'Thành tiền', so: true },
  ];

  const dongDichVu = dichVu.map((row, index) => ({
    key: `${row.dvks_ma}-${row.ngay}-${index}`,
    ngay: formatNgay(row.ngay),
    ten: row.dvks_ten || row.dvks_ma,
    soLuong: row.so_luot ?? row.so_luong,
    // Chỉ hiện **số lượt** đã dùng, không lộ ghi chú/khách sạn ghi nhận (DVCI-10).
    daDung: `${Number(row.da_dung ?? 0)}/${Number(row.so_luot ?? row.so_luong ?? 0)}`,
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

      {/* ===== Phòng vật lý & nhận phòng (chỉ màn khách sạn — UC-KS-CHECKIN-01) ===== */}
      {hienPhong && (
        <section className="space-y-2">
          <h3 className="text-base font-semibold text-on-surface">
            Phòng vật lý &amp; nhận phòng
            <span className="ml-2 text-sm font-normal text-on-surface-variant">
              {phongVatLy.length} suất
            </span>
          </h3>
          {phongVatLy.length ? (
            <div className="overflow-x-auto rounded-xl border border-outline-variant/60">
              <table className="w-full min-w-[40rem] border-collapse text-sm">
                <caption className="sr-only">
                  Từng suất phòng vật lý và lần nhận phòng thực tế
                </caption>
                <thead>
                  <tr className="bg-surface-container-low text-on-surface">
                    <th
                      scope="col"
                      className="border-b border-outline-variant/60 px-3 py-2 text-left font-semibold"
                    >
                      Suất
                    </th>
                    <th
                      scope="col"
                      className="border-b border-outline-variant/60 px-3 py-2 text-left font-semibold"
                    >
                      Phòng
                    </th>
                    <th
                      scope="col"
                      className="border-b border-outline-variant/60 px-3 py-2 text-left font-semibold"
                    >
                      Khung giờ
                    </th>
                    <th
                      scope="col"
                      className="border-b border-outline-variant/60 px-3 py-2 text-right font-semibold"
                    >
                      Khách
                    </th>
                    <th
                      scope="col"
                      className="border-b border-outline-variant/60 px-3 py-2 text-left font-semibold"
                    >
                      Nhận phòng
                    </th>
                    <th
                      scope="col"
                      className="border-b border-outline-variant/60 px-3 py-2 text-left font-semibold"
                    >
                      Trả phòng
                    </th>
                    <th
                      scope="col"
                      className="border-b border-outline-variant/60 px-3 py-2 text-left font-semibold"
                    >
                      Ghi chú
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {phongVatLy.map((suat) => {
                    const khungGio = Array.isArray(suat.khung_gio) ? suat.khung_gio : [];
                    return (
                      <tr key={suat.don_vi} className="align-top">
                        <td className="border-b border-outline-variant/40 px-3 py-2 font-semibold text-on-surface">
                          {suat.don_vi}
                        </td>
                        <td className="border-b border-outline-variant/40 px-3 py-2">
                          <span className="font-medium text-on-surface">
                            {suat.phong_so || suat.phong_ma || '—'}
                          </span>
                          <span className="block text-xs text-on-surface-variant">
                            {suat.phong_ten || ''}
                          </span>
                        </td>
                        <td className="border-b border-outline-variant/40 px-3 py-2 text-xs text-on-surface">
                          {khungGio.length ? (
                            <ul className="space-y-0.5">
                              {khungGio.map((kg, index) => (
                                <li key={`${kg.kg_ma}-${kg.ngay}-${index}`}>
                                  {kg.kg_ten || kg.kg_ma} · {formatNgay(kg.ngay)} ·{' '}
                                  {kg.gio_vao}–{kg.gio_ra}
                                  {kg.qua_dem ? ' (+1 ngày)' : ''}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="border-b border-outline-variant/40 px-3 py-2 text-right tabular-nums text-on-surface">
                          {suat.checkin
                            ? `${suat.checkin.so_khach}${
                                suat.phong_succhua ? `/${suat.phong_succhua}` : ''
                              }`
                            : `—${suat.phong_succhua ? `/${suat.phong_succhua}` : ''}`}
                        </td>
                        <td className="border-b border-outline-variant/40 px-3 py-2 text-xs">
                          {suat.checkin ? (
                            <span className="font-medium text-tertiary">
                              {formatThoiDiem(suat.checkin.luc) || '—'}
                            </span>
                          ) : (
                            <span className="text-on-surface-variant">Chưa nhận phòng</span>
                          )}
                        </td>
                        <td className="border-b border-outline-variant/40 px-3 py-2 text-xs">
                          {suat.checkout ? (
                            <>
                              <span className="font-medium text-on-surface">
                                {formatThoiDiem(suat.checkout.luc) || '—'}
                              </span>
                              {suat.checkout.ghi_chu && (
                                <span className="block text-on-surface-variant">
                                  {suat.checkout.ghi_chu}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="text-on-surface-variant">
                              {suat.checkin ? 'Đang ở' : '—'}
                            </span>
                          )}
                        </td>
                        <td className="border-b border-outline-variant/40 px-3 py-2 text-xs text-on-surface-variant">
                          {suat.checkin?.ghi_chu || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-5 text-center text-sm text-on-surface-variant">
              Đơn chưa được gán phòng vật lý — chưa thể nhận / trả phòng.
            </p>
          )}
        </section>
      )}

      {/* ===== Khách lưu trú theo suất (chỉ màn khách sạn — UC-KS-CHECKIN-01, CI-21..CI-25) ===== */}
      {hienPhong && phongVatLy.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-base font-semibold text-on-surface">Khách lưu trú</h3>
          <div className="space-y-2">
            {phongVatLy.map((suat) => {
              const khach = Array.isArray(suat.khach) ? suat.khach : [];
              const dangO = Boolean(suat.checkin) && !suat.checkout;
              return (
                <div
                  key={`khach-${suat.don_vi}`}
                  className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface">
                        Suất {suat.don_vi} · {suat.phong_so || suat.phong_ma || '—'}
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {khach.length
                          ? `${khach.length} khách đã khai`
                          : suat.checkin
                            ? 'Chưa khai báo khách'
                            : 'Chưa nhận phòng'}
                      </p>
                    </div>
                    {dangO && onSuaKhach && (
                      <button
                        type="button"
                        onClick={() => onSuaKhach(suat)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-outline-variant px-3 text-xs font-semibold text-on-surface hover:bg-surface-container-low sm:min-h-9"
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                        Sửa khách
                      </button>
                    )}
                  </div>

                  {khach.length ? (
                    <div className="mt-2 overflow-x-auto rounded-lg border border-outline-variant/60">
                      <table className="w-full min-w-[46rem] border-collapse text-sm">
                        <caption className="sr-only">
                          Khách lưu trú của suất {suat.don_vi}
                        </caption>
                        <thead>
                          <tr className="bg-surface-container-low text-left text-on-surface">
                            <th
                              scope="col"
                              className="sticky left-0 z-10 bg-surface-container-low border-b border-outline-variant/60 px-2 py-2 font-semibold"
                            >
                              #
                            </th>
                            {[
                              'Họ tên',
                              'Giấy tờ',
                              'Ngày sinh',
                              'Giới tính',
                              'Quốc tịch',
                              'Quê quán',
                              'Thường trú',
                            ].map((nhan) => (
                              <th
                                key={nhan}
                                scope="col"
                                className="border-b border-outline-variant/60 px-2 py-2 font-semibold"
                              >
                                {nhan}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {khach.map((nguoi, index) => (
                            <tr key={`${suat.don_vi}-${nguoi.stt ?? index}`}>
                              <td className="sticky left-0 z-10 bg-surface-container-lowest border-b border-outline-variant/40 px-2 py-2 tabular-nums text-on-surface-variant">
                                {nguoi.stt ?? index + 1}
                              </td>
                              <td className="border-b border-outline-variant/40 px-2 py-2 font-medium text-on-surface">
                                {nguoi.ho_ten || '—'}
                              </td>
                              <td className="border-b border-outline-variant/40 px-2 py-2 text-on-surface">
                                {NHAN_LOAI_GIAY_TO[nguoi.loai_giay_to] || nguoi.loai_giay_to || '—'}
                                {nguoi.so_giay_to ? ` · ${nguoi.so_giay_to}` : ''}
                              </td>
                              <td className="border-b border-outline-variant/40 px-2 py-2 text-on-surface">
                                {nguoi.ngay_sinh ? formatNgay(nguoi.ngay_sinh) : '—'}
                              </td>
                              <td className="border-b border-outline-variant/40 px-2 py-2 text-on-surface">
                                {NHAN_GIOI_TINH[nguoi.gioi_tinh] || nguoi.gioi_tinh || '—'}
                              </td>
                              <td className="border-b border-outline-variant/40 px-2 py-2 text-on-surface">
                                {nguoi.quoc_tich || '—'}
                              </td>
                              <td className="border-b border-outline-variant/40 px-2 py-2 text-on-surface">
                                {nguoi.que_quan || '—'}
                              </td>
                              <td className="border-b border-outline-variant/40 px-2 py-2 text-on-surface">
                                {nguoi.thuong_tru || '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      )}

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
