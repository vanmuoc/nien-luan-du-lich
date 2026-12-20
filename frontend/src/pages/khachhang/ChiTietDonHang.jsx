// src/pages/khachhang/ChiTietDonHang.jsx
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ChiTietDon from "../../components/datphong/ChiTietDon";
import ThanhToanQR from "../../components/datphong/ThanhToanQR";
import KhoiDanhGiaDon from "../../components/danhgia/KhoiDanhGiaDon";
import { useChiTietDonDatPhong } from "../../hooks/useChiTietDonDatPhong";
import { useDanhGiaDon } from "../../hooks/useDanhGiaDon";
import { coTheThanhToan, formatThoiDiem } from "../../utils/donDatPhong";

/**
 * Chi tiết một đơn của khách (UC-KH-TAIKHOAN-03) + thanh toán QR
 * (UC-KH-THANHTOAN-01).
 *
 * BE chỉ trả tên phòng bán được + cờ `cong_khai` với màn khách (`anThongTinNoiBo`), nên
 * `ChiTietDon` để `hienPhong = false` (không có phòng vật lý/giá khách sạn nhận) và
 * `hienTenPhong` để khách thấy mình đã đặt phòng nào + mở `/phong/:phongMa` ở tab mới
 * (`DH-01`, `DH-02`). Đơn của khách khác trả 404 ⇒ trang hiện lỗi "Không tìm thấy đơn".
 */
const ChiTietDonHang = () => {
  const { hdksMa } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useChiTietDonDatPhong(hdksMa);
  const danhGia = useDanhGiaDon(hdksMa);
  const [moThanhToan, setMoThanhToan] = useState(false);

  const quayLai = (
    <Link
      to="/tai-khoan/don-hang"
      className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
    >
      <span className="material-symbols-outlined text-[18px]">arrow_back</span>
      Danh sách đơn
    </Link>
  );

  if (loading) {
    return (
      <div className="space-y-4">
        {quayLai}
        <div className="animate-pulse space-y-3" aria-hidden="true">
          <div className="h-40 rounded-2xl bg-surface-container-low" />
          <div className="h-32 rounded-xl bg-surface-container-low" />
          <div className="h-24 rounded-xl bg-surface-container-low" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        {quayLai}
        <div
          role="alert"
          className="flex flex-col items-center gap-2 rounded-2xl border border-outline-variant bg-surface-container-low px-4 py-12 text-center"
        >
          <span className="material-symbols-outlined text-4xl text-outline-variant">
            {error.status === 404 ? 'search_off' : 'error'}
          </span>
          <p className="text-base font-semibold text-on-surface">
            {error.status === 404 ? 'Không tìm thấy đơn' : 'Không tải được chi tiết đơn'}
          </p>
          <p className="max-w-reading text-sm text-on-surface-variant">{error.message}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {error.status !== 404 && (
              <button
                type="button"
                onClick={reload}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
              >
                Thử lại
              </button>
            )}
            <Link
              to="/tai-khoan/don-hang"
              className="rounded-lg border border-outline-variant px-4 py-2 text-sm font-medium text-on-surface transition hover:bg-surface-container-lowest"
            >
              Về danh sách đơn
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4">
        {quayLai}
        <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-8 text-center text-sm text-on-surface-variant">
          Chưa có dữ liệu đơn.
        </p>
      </div>
    );
  }

  const thanhToanDuoc = coTheThanhToan(data);

  const thanhToanSlot = thanhToanDuoc ? (
    <section className="flex flex-col gap-3 rounded-2xl border border-primary/40 bg-primary-container/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-on-surface">Đơn chưa thanh toán</p>
        <p className="mt-0.5 text-sm text-on-surface-variant">
          Quét VietQR để giữ phòng. Hạn thanh toán{" "}
          {formatThoiDiem(data.han_thanh_toan) || "—"} — quá hạn đơn tự huỷ và hoàn phòng.
        </p>
      </div>
      <button
        type="button"
        onClick={() => setMoThanhToan(true)}
        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-container"
      >
        <span className="material-symbols-outlined text-[18px]">qr_code_2</span>
        Thanh toán QR
      </button>
    </section>
  ) : null;

  return (
    <div className="space-y-4">
      {quayLai}
      <ChiTietDon don={data} hienTenPhong thanhToanSlot={thanhToanSlot} />
      <KhoiDanhGiaDon
        duLieu={danhGia.data}
        loading={danhGia.loading}
        error={danhGia.error}
        gui={danhGia.gui}
        guiTieuChi={danhGia.guiTieuChi}
        guiAnhPhong={danhGia.guiAnhPhong}
        guiAnhDichVu={danhGia.guiAnhDichVu}
        guiAnhTieuChi={danhGia.guiAnhTieuChi}
        dangGui={danhGia.dangGui}
        onRetry={danhGia.reload}
      />
      <ThanhToanQR
        don={data}
        open={moThanhToan}
        huyKhiDong
        onClose={() => setMoThanhToan(false)}
        onPaid={reload}
        // Huỷ giữ chỗ ⇒ đơn tạm bị xoá, trang chi tiết sẽ `404`; về danh sách thay vì
        // hiện "Không tìm thấy đơn" (`TT-04`).
        onDaHuy={() => navigate("/tai-khoan/don-hang", { replace: true })}
      />
    </div>
  );
};

export default ChiTietDonHang;
