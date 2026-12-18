// src/components/datphong/FormDatPhong.jsx
import { useContext, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import CenterModal from '../common/CenterModal';
import ThanhToanQR from './ThanhToanQR';
import XacNhanKhungGio from './XacNhanKhungGio';
import { AuthContext } from '../../contexts/AuthContext';
import { datPhongService } from '../../services/khachhang/datPhongService';
import {
  conLaiCuaO,
  daHetPhong,
  dsDichVuDaChon,
  dsPhongDaChon,
  ngayThieuPhongCuaDichVu,
  tapNgayPhongHopLe,
  tongTienDichVuTheoNgay,
  tongTienPhong,
} from '../khachhang/datPhong';
import { khungGioSomNhat } from '../khachhang/phongLichGia';
import { formatNgay, formatTien } from '../../utils/donDatPhong';
import { toApiError } from '../../config/http';

const inputCls =
  'min-h-11 w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface transition focus:border-primary focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:cursor-not-allowed disabled:bg-surface-container-high disabled:text-on-surface-variant';
const labelCls = 'mb-1 block text-sm font-medium text-on-surface';

/** Lỗi/thông báo trong form (không dùng toast để không mất khi cuộn). */
const Alert = ({ msg }) => {
  if (!msg) return null;
  return (
    <div role="alert" className="rounded-lg bg-error-container p-3 text-sm text-on-error-container">
      {msg}
    </div>
  );
};

/**
 * Popup xác nhận đặt phòng + dịch vụ (UC-KH-DATPHONG-03).
 *
 * - **Chỉ nhận props**; dữ liệu chọn (ô giờ + số suất dịch vụ) do trang chi tiết phòng giữ.
 * - Người đặt **bắt buộc có tài khoản khách** (chốt 16/12/2026): chưa đăng nhập thì popup chỉ
 *   hiện lời mời đăng nhập, không hiện form.
 * - Không gửi giá lên server: BE tự đọc giá từ CSDL rồi tính phí sàn (`giaKhachTra`).
 *
 * @param {{isOpen:boolean, onClose:Function, phong:object|null, lichGia:Array, khungGio:Array,
 *   dichVu:Array, daChon:Set<string>, soLuongTheoO?:Record<string, number>,
 *   soLuongTheoNgay:object, onDatXong?:(don:object)=>void}} props
 */
const FormDatPhong = ({
  isOpen,
  onClose,
  phong,
  lichGia = [],
  khungGio = [],
  dichVu = [],
  daChon,
  soLuongTheoO = {},
  soLuongTheoNgay = {},
  onDatXong,
}) => {
  const { user } = useContext(AuthContext);
  const laKhach = String(user?.role || '').toLowerCase() === 'customer';
  // Trang đang xem để đăng nhập/tạo tài khoản xong quay lại đúng phòng.
  const { pathname } = useLocation();
  const from = pathname;

  const [form, setForm] = useState(() => ({
    tenKhach: user?.KH_Ten || '',
    sdt: user?.KH_SDT || '',
    email: user?.KH_Email || '',
    ghiChu: '',
  }));
  const [submitting, setSubmitting] = useState(false);
  const [loi, setLoi] = useState('');
  const [ketQua, setKetQua] = useState(null);
  // Bước xác nhận khung giờ (`DP-03`): mở giữa form và lần gọi API tạo đơn.
  const [moXacNhan, setMoXacNhan] = useState(false);
  const [thongTinGio, setThongTinGio] = useState(null);
  // Chỉ `true` khi webhook SePay xác nhận tiền về ⇒ mới coi là đặt phòng thành công.
  const [daTra, setDaTra] = useState(false);

  const tienPhong = useMemo(
    () => tongTienPhong({ lichGia, khungGio, daChon, soLuongTheoO }),
    [lichGia, khungGio, daChon, soLuongTheoO]
  );
  const tienDichVu = useMemo(
    () => tongTienDichVuTheoNgay(dichVu, soLuongTheoNgay),
    [dichVu, soLuongTheoNgay]
  );

  const dsPhong = useMemo(
    () => dsPhongDaChon({ lichGia, khungGio, daChon, soLuongTheoO }),
    [lichGia, khungGio, daChon, soLuongTheoO]
  );
  const dsDichVu = useMemo(
    () => dsDichVuDaChon(dichVu, soLuongTheoNgay),
    [dichVu, soLuongTheoNgay]
  );

  // Ô vừa bán hết ở tab khác / bị người khác đặt trước, hoặc khách chọn quá tồn còn lại
  // (đổi tab rồi quay lại) ⇒ chặn ngay trên FE, BE vẫn kiểm lại lần nữa trong transaction.
  const conOHet = useMemo(() => {
    for (const ngay of lichGia) {
      for (const kg of khungGio) {
        const khoa = `${ngay.ngay}|${kg.kg_ma}`;
        if (!daChon?.has?.(khoa)) continue;

        const muc = (ngay.mucGia || []).find((item) => item.kg_ma === kg.kg_ma);
        if (daHetPhong(muc)) return true;

        // Khách chọn quá tồn còn lại (dữ liệu tồn vừa đổi ở tab khác) ⇒ cũng chặn.
        const conLai = conLaiCuaO(muc);
        const daChonSo = Math.trunc(Number(soLuongTheoO?.[khoa] ?? 1));
        if (conLai !== null && Number.isFinite(daChonSo) && daChonSo > conLai) return true;
      }
    }
    return false;
  }, [lichGia, khungGio, daChon, soLuongTheoO]);

  /**
   * Dịch vụ chỉ mua được cho **đúng ngày** đã có khung giờ phòng (L5, chốt 18/12/2026).
   * Bỏ hết phòng của một ngày thì dòng dịch vụ **vẫn còn** (L7′) nhưng phải chặn ở đây
   * trước khi gọi API.
   */
  const ngayThieuPhong = useMemo(
    () => ngayThieuPhongCuaDichVu(dsDichVu, tapNgayPhongHopLe({ daChon })),
    [dsDichVu, daChon]
  );

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  /**
   * Đóng popup. Đơn đã tạo (đã trả tiền hoặc vừa huỷ giữ chỗ) thì báo trang cha xoá lựa chọn +
   * tải lại lịch giá **một lần** — không tải lại ngay sau khi gửi để màn QR không bị thay
   * bằng skeleton. Sau khi đóng thì xoá `ketQua`/`daTra`: mở lại popup phải là **form mới**
   * (dữ liệu liên hệ đã nhập vẫn còn), không phải màn QR của đơn vừa bị xoá.
   */
  const handleClose = () => {
    if (ketQua) onDatXong?.(ketQua);
    setKetQua(null);
    setDaTra(false);
    onClose?.();
  };

  /**
   * Giữ chỗ đã kết thúc mà chưa có tiền (khách đóng hộp thoại hoặc hết 2 phút — `TT-04`,
   * `TT-05`): BE đã xoá đơn tạm, nên bỏ `ketQua` để lần mở sau hiện lại form với dữ liệu
   * đã nhập thay vì mã QR của một đơn không còn tồn tại.
   */
  const handleDaHuy = () => {
    setKetQua(null);
    setDaTra(false);
  };

  /**
   * Bấm **Đặt phòng** trong form: kiểm lựa chọn rồi mở cửa sổ **xác nhận khung giờ**
   * (`DP-03`). Chưa gọi API, chưa giữ tồn — đóng cửa sổ là không có gì xảy ra.
   */
  const handleSubmit = (event) => {
    event.preventDefault();
    setLoi('');

    if (!dsPhong.length) {
      setLoi('Chọn ít nhất một khung giờ phòng trước khi đặt.');
      return;
    }
    if (conOHet) {
      setLoi('Có khung giờ vừa hết phòng. Đóng popup và chọn lại ô khác.');
      return;
    }
    // L7′: dòng dịch vụ còn nhưng ngày đó không còn khung giờ phòng ⇒ chặn ở đây, BE trả 422.
    if (ngayThieuPhong.length) {
      setLoi(
        `Dịch vụ ngày ${ngayThieuPhong.map((ngay) => formatNgay(ngay)).join(', ')} ` +
          'chưa có khung giờ phòng. Chọn lại phòng cho ngày đó hoặc bỏ suất dịch vụ.'
      );
      return;
    }

    // Mốc "bây giờ" lấy tại lúc bấm nút, không lấy lúc mở form (`DP-01`).
    setThongTinGio(khungGioSomNhat({ dsPhong, khungGio }));
    setMoXacNhan(true);
  };

  /** Bấm **Xác nhận & thanh toán** trong cửa sổ: mới thật sự tạo đơn + giữ tồn (`DP-03`). */
  const taoDon = async () => {
    if (submitting) return;

    setSubmitting(true);
    setLoi('');
    try {
      const data = await datPhongService.create({
        phong_ma: phong?.phong_ma,
        phong: dsPhong,
        dichVu: dsDichVu,
        tenKhach: form.tenKhach.trim(),
        sdt: form.sdt.trim(),
        email: form.email.trim(),
        ghiChu: form.ghiChu.trim(),
      });
      setMoXacNhan(false);
      setKetQua(data);
    } catch (error) {
      const apiError = toApiError(error);
      // Lỗi (`409` hết phòng, `422` …) hiện trong form như trước — một chỗ báo lỗi duy nhất.
      setMoXacNhan(false);
      setLoi(apiError.errors?.[0]?.message || apiError.message);
    } finally {
      setSubmitting(false);
    }
  };

  /** Đóng cửa sổ xác nhận ⇒ về lại form; dữ liệu đã nhập còn nguyên, chưa có đơn nào. */
  const quayLai = () => {
    if (submitting) return;
    setMoXacNhan(false);
  };

  const tieuDe = ketQua ? 'Đặt phòng thành công' : laKhach ? 'Xác nhận đặt phòng' : 'Cần đăng nhập';

  /**
   * Đơn vừa tạo ⇒ hiện thẳng mã QR, khách không phải vào "Tài khoản của tôi" rồi bấm
   * "Thanh toán QR" nữa. **Chưa nhận tiền thì chưa phải đặt xong**: đóng hộp thoại là huỷ
   * giữ chỗ (BE hoàn tồn). Webhook SePay báo tiền về ⇒ `daTra` ⇒ màn "Đặt phòng thành công".
   */
  if (ketQua && !daTra) {
    return (
      <ThanhToanQR
        don={ketQua}
        open={isOpen}
        huyKhiDong
        laDatPhong
        onPaid={() => setDaTra(true)}
        onDaHuy={handleDaHuy}
        onClose={handleClose}
      />
    );
  }

  /**
   * Cửa sổ **xác nhận khung giờ** (`DP-03`): đứng giữa form và lần gọi API tạo đơn.
   * `Esc`/bấm nền = quay lại form (giữ dữ liệu đã nhập), **không** tạo đơn.
   */
  if (moXacNhan) {
    return (
      <CenterModal isOpen={isOpen} onClose={quayLai} ariaLabel="Xác nhận khung giờ" size="md">
        <XacNhanKhungGio
          thongTin={thongTinGio}
          phong={phong}
          soKhungGio={dsPhong.length}
          soPhong={dsPhong.reduce((tong, item) => tong + item.soLuong, 0)}
          tongTien={tienPhong.tong + tienDichVu.tong}
          submitting={submitting}
          onXacNhan={taoDon}
          onQuayLai={quayLai}
        />
      </CenterModal>
    );
  }

  return (
    <CenterModal
      isOpen={isOpen}
      onClose={handleClose}
      ariaLabel={tieuDe}
      size={ketQua ? "sm" : laKhach ? "lg" : "sm"}
    >
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-outline-variant/60 bg-surface-container-low px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-on-surface sm:text-lg">{tieuDe}</h2>
          <p className="truncate text-xs text-on-surface-variant">
            {phong?.phong_ten || 'Phòng đang xem'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Đóng"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition hover:bg-surface-container-lowest"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </header>

      {/* ===== Chưa đăng nhập: chỉ mời đăng nhập, không hiện form ===== */}
      {!laKhach ? (
        <div className="flex flex-auto flex-col items-center justify-center gap-3 overflow-y-auto px-4 py-8 text-center sm:px-6">
          <span className="material-symbols-outlined text-4xl text-outline-variant">
            account_circle
          </span>
          <p className="text-base font-semibold text-on-surface">
            Bạn cần đăng nhập để đặt phòng
          </p>
          <p className="max-w-reading text-sm text-on-surface-variant">
            Đơn đặt phòng gắn với tài khoản khách để bạn xem lại và quản lý đơn trong mục
            “Tài khoản của tôi”.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Link
              to="/login"
              state={{ from }}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
            >
              Đăng nhập
            </Link>
            <Link
              to="/register"
              state={{ from }}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-outline-variant px-5 text-sm font-medium text-on-surface transition hover:bg-surface-container-low"
            >
              Tạo tài khoản
            </Link>
          </div>
        </div>
      ) : ketQua ? (
        /* ===== Đã nhận tiền: đặt phòng mới thành công ===== */
        <div className="flex flex-auto flex-col items-center justify-center gap-3 overflow-y-auto px-4 py-8 text-center sm:px-6">
          <span className="material-symbols-outlined text-4xl text-emerald-600">check_circle</span>
          <p className="text-base font-semibold text-on-surface">Đặt phòng thành công</p>
          <p className="text-sm text-on-surface-variant">
            Đơn <span className="font-semibold text-on-surface">{ketQua.hdks_ma}</span> đã thanh
            toán{' '}
            <span className="font-bold text-primary">{formatTien(ketQua.tong_tien_thanhtoan)}</span>
          </p>
          <p className="text-xs text-on-surface-variant">
            {formatTien(ketQua.tong_tien_phong)} tiền phòng
            {ketQua.tong_tien_dichvu > 0
              ? ` · ${formatTien(ketQua.tong_tien_dichvu)} tiền dịch vụ`
              : ''}
          </p>
          <p className="max-w-reading text-xs text-on-surface-variant">
            Khách sạn sẽ liên hệ theo số điện thoại bạn để xác nhận. Xem lại đơn bất cứ lúc nào
            trong mục “Tài khoản của tôi”.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Link
              to={`/tai-khoan/don-hang/${encodeURIComponent(ketQua.hdks_ma)}`}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
            >
              Xem đơn vừa đặt
            </Link>
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-outline-variant px-5 text-sm font-medium text-on-surface transition hover:bg-surface-container-low"
            >
              Đóng
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-auto flex-col">
          <div className="min-h-0 flex-auto space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
            <Alert msg={loi} />

            {/* ===== Tóm tắt lựa chọn ===== */}
            <div className="rounded-xl border border-outline-variant/60 bg-surface-container-low px-3 py-2 text-sm">
              <p className="font-medium text-on-surface">
                {dsPhong.length} khung giờ phòng
                {tienPhong.soPhong > dsPhong.length ? ` · ${tienPhong.soPhong} phòng` : ''}
                {dsDichVu.length > 0 ? ` · ${dsDichVu.length} dòng dịch vụ` : ''}
              </p>
              <p className="text-xs text-on-surface-variant">
                {dsPhong.length
                  ? `Ngày ${[...new Set(dsPhong.map((item) => formatNgay(item.ngay)))].join(', ')}`
                  : 'Chưa chọn khung giờ nào.'}
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                Tiền phòng {formatTien(tienPhong.tong)}
                {tienDichVu.tong > 0 ? ` · Dịch vụ ${formatTien(tienDichVu.tong)}` : ''}
                {' · '}
                <span className="font-semibold text-primary">
                  Tạm tính {formatTien(tienPhong.tong + tienDichVu.tong)}
                </span>
              </p>
              {conOHet && (
                <p className="mt-1 text-xs font-semibold text-error">
                  Có khung giờ vừa hết phòng — chọn lại ô khác.
                </p>
              )}
              {ngayThieuPhong.length > 0 && (
                <p className="mt-1 text-xs font-semibold text-error">
                  Dịch vụ ngày {ngayThieuPhong.map((ngay) => formatNgay(ngay)).join(', ')} chưa
                  có khung giờ phòng — chọn lại phòng hoặc bỏ suất dịch vụ.
                </p>
              )}
            </div>

            {/* ===== Liên hệ của khách ===== */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="dp-ten" className={labelCls}>
                  Họ tên khách <span className="text-error">*</span>
                </label>
                <input
                  id="dp-ten"
                  name="tenKhach"
                  type="text"
                  required
                  maxLength={50}
                  autoComplete="name"
                  value={form.tenKhach}
                  onChange={handleChange}
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="dp-sdt" className={labelCls}>
                  Số điện thoại <span className="text-error">*</span>
                </label>
                <input
                  id="dp-sdt"
                  name="sdt"
                  type="tel"
                  inputMode="tel"
                  required
                  maxLength={14}
                  autoComplete="tel"
                  placeholder="0912345678"
                  value={form.sdt}
                  onChange={handleChange}
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="dp-email" className={labelCls}>
                  Email
                </label>
                <input
                  id="dp-email"
                  name="email"
                  type="email"
                  maxLength={100}
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange}
                  className={inputCls}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="dp-ghichu" className={labelCls}>
                  Ghi chú cho khách sạn
                </label>
                <textarea
                  id="dp-ghichu"
                  name="ghiChu"
                  rows={3}
                  maxLength={500}
                  value={form.ghiChu}
                  onChange={handleChange}
                  placeholder="Ví dụ: đến muộn, cần phòng tầng thấp..."
                  className={`${inputCls} min-h-[5rem]`}
                />
                <p className="mt-1 text-xs text-on-surface-variant">
                  {form.ghiChu.length}/500 ký tự.
                </p>
              </div>
            </div>

            <p className="text-xs text-on-surface-variant">
              Giá hiển thị là giá khách trả (đã gồm phí sàn). Tổng cuối cùng do hệ thống tính lại
              theo giá tại thời điểm đặt.
            </p>
          </div>

          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-outline-variant/60 bg-surface-container-low px-4 py-3 sm:px-5">
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-outline-variant px-4 text-sm font-medium text-on-surface transition hover:bg-surface-container-lowest"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || dsPhong.length === 0}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary transition hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span
                className={`material-symbols-outlined text-[18px] ${
                  submitting ? 'animate-spin' : ''
                }`}
              >
                {submitting ? 'progress_activity' : 'event_available'}
              </span>
              {submitting ? 'Đang gửi...' : 'Đặt phòng'}
            </button>
          </footer>
        </form>
      )}
    </CenterModal>
  );
};

export default FormDatPhong;
