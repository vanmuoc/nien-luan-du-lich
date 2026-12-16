// src/pages/khachhang/ChiTietDonHang.jsx
import { Link, useParams } from "react-router-dom";
import ChiTietDon from "../../components/datphong/ChiTietDon";
import { useChiTietDonDatPhong } from "../../hooks/useChiTietDonDatPhong";

/**
 * Chi tiết một đơn của khách (UC-KH-TAIKHOAN-03).
 *
 * BE ẩn tên/số phòng vật lý với màn khách ⇒ `ChiTietDon` để `hienPhong = false`.
 * Đơn của khách khác trả 404 ⇒ trang hiện lỗi "Không tìm thấy đơn", không lộ dữ liệu.
 */
const ChiTietDonHang = () => {
  const { hdksMa } = useParams();
  const { data, loading, error, reload } = useChiTietDonDatPhong(hdksMa);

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

  return (
    <div className="space-y-4">
      {quayLai}
      <ChiTietDon don={data} />
    </div>
  );
};

export default ChiTietDonHang;
