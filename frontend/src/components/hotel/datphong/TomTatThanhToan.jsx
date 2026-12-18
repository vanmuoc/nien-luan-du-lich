// src/components/hotel/datphong/TomTatThanhToan.jsx
import TheMuc from './TheMuc';
import {
  formatThoiDiem,
  formatTien,
  lopTrangThaiTien,
  nhanTrangThaiTien,
  tongTienKsNhan,
} from '../../../utils/donDatPhong';

/** Một dòng "nhãn — số tiền" trong bảng tóm tắt. */
const Dong = ({ nhan, giaTri, dam = false }) => (
  <div className="flex items-start justify-between gap-3">
    <dt className={dam ? 'text-on-surface' : 'text-on-surface-variant'}>{nhan}</dt>
    <dd
      className={`shrink-0 whitespace-nowrap tabular-nums ${
        dam ? 'font-semibold text-on-surface' : 'text-on-surface'
      }`}
    >
      {giaTri}
    </dd>
  </div>
);

/**
 * Cột tóm tắt tiền của trang chi tiết đơn khách sạn (UC-KS-DONHANG-01).
 *
 * "Khách sạn thực nhận" = tổng `giathue` của dòng phòng + dịch vụ (số BE tính sẵn trên
 * từng dòng), không tự trừ lại phí sàn ở FE để tránh lệch khi đơn có mã giảm giá.
 *
 * Chỉ nhận props, không gọi API (FE-CP-01).
 *
 * @param {{don:object}} props
 */
const TomTatThanhToan = ({ don }) => {
  const ksNhan = tongTienKsNhan(don);
  const phiSan = Number(don?.phi_san) || 0;

  return (
    <TheMuc
      tieuDe="Thanh toán"
      icon="payments"
      hanhDong={
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${lopTrangThaiTien(
            don?.trang_thai_tt
          )}`}
        >
          {nhanTrangThaiTien(don?.trang_thai_tt)}
        </span>
      }
    >
      <p className="text-xs uppercase tracking-wide text-outline">Khách sạn thực nhận</p>
      <p className="mt-0.5 text-2xl font-bold tabular-nums text-on-surface">{formatTien(ksNhan)}</p>

      <dl className="mt-3 space-y-1.5 border-t border-outline-variant/60 pt-3 text-sm">
        <Dong nhan="Khách thanh toán" giaTri={formatTien(don?.tong_tien_thanhtoan)} dam />
        <Dong nhan="Tiền phòng" giaTri={formatTien(don?.tong_tien_phong)} />
        <Dong nhan="Tiền dịch vụ" giaTri={formatTien(don?.tong_tien_dichvu)} />
        <Dong nhan="Phí sàn (KS trả)" giaTri={`− ${formatTien(phiSan)}`} />
      </dl>

      {don?.trang_thai_tt === 'CHUA_THANH_TOAN' && don?.han_thanh_toan ? (
        <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-800">
          Hạn thanh toán: {formatThoiDiem(don.han_thanh_toan) || '—'}
        </p>
      ) : null}

      <p className="mt-3 text-xs text-on-surface-variant">
        Số thực nhận là tổng giá thuê của phòng và dịch vụ sau khi trừ phí sàn.
      </p>
    </TheMuc>
  );
};

export default TomTatThanhToan;
