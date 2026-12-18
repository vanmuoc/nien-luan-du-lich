// src/pages/hotel/ChiTietDatPhong.jsx
import { useParams } from 'react-router-dom';
import DauDon from '../../components/hotel/datphong/DauDon';
import KhoiPhongDon from '../../components/hotel/datphong/KhoiPhongDon';
import KhoiDichVuDon from '../../components/hotel/datphong/KhoiDichVuDon';
import KhoiNhanPhongDon from '../../components/hotel/datphong/KhoiNhanPhongDon';
import LichSuDon from '../../components/hotel/datphong/LichSuDon';
import TomTatThanhToan from '../../components/hotel/datphong/TomTatThanhToan';
import ThongTinKhach from '../../components/hotel/datphong/ThongTinKhach';
import KhoiDanhGiaDon from '../../components/hotel/datphong/KhoiDanhGiaDon';
import TrangThaiChiTietDon, {
  QuayLai,
} from '../../components/hotel/datphong/TrangThaiChiTietDon';
import HopThoaiSuaKhach from '../../components/datphong/HopThoaiSuaKhach';
import { useChiTietDonDatPhong } from '../../hooks/useChiTietDonDatPhong';
import { useDanhGiaCuaDonKS } from '../../hooks/useDanhGiaCuaDonKS';
import { useSuaKhach } from '../../hooks/useSuaKhach';

/**
 * Chi tiết một đơn khách đặt của khách sạn (UC-KS-DONHANG-01).
 *
 * Bố cục hai cột (≥1024px): cột trái là nội dung đơn (phòng đã đặt, dịch vụ, suất phòng
 * vật lý + khách lưu trú, lịch sử trạng thái); cột phải **dính** là tóm tắt tiền, liên hệ
 * và **nhận xét của khách cho đơn này** (chỉ đọc + dẫn sang `/hotel/danh-gia` để trả lời).
 * `< 1024px` xếp một cột, phần tóm tắt đứng trước để thấy tiền ngay.
 *
 * - `cuaKhachSan = true` ⇒ endpoint khách sạn trả đủ tên/số phòng và giá khách sạn nhận.
 * - Mỗi phòng có liên kết `/phong/:phongMa` (tab mới) khi BE báo `cong_khai`
 *   (UC-KS-DONHANG-01 §5).
 * - Suất đang ở có nút **Sửa khách** → `PUT .../checkin/:donVi/khach` (`CI-24`).
 * - Đơn của khách sạn khác ⇒ BE trả 404, trang hiện "Không tìm thấy đơn".
 */
const ChiTietDatPhongKS = () => {
  const { hdksMa } = useParams();
  const { data, loading, error, reload } = useChiTietDonDatPhong(hdksMa, {
    cuaKhachSan: true,
  });
  const suaKhach = useSuaKhach(hdksMa, { onSaved: reload });
  const danhGia = useDanhGiaCuaDonKS(hdksMa);

  if (loading) return <TrangThaiChiTietDon dangTai />;
  if (error) return <TrangThaiChiTietDon error={error} onRetry={reload} />;
  if (!data) return <TrangThaiChiTietDon />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <QuayLai />
        <a
          href="#danh-gia-don"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-outline-variant px-3 text-sm font-medium text-on-surface transition hover:bg-surface-container-low sm:min-h-9"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            reviews
          </span>
          Nhận xét của khách{danhGia.total ? ` (${danhGia.total})` : ''}
        </a>
      </div>

      <DauDon don={data} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)] lg:items-start xl:grid-cols-[minmax(0,1fr)_24rem] 3xl:grid-cols-[minmax(0,1fr)_30rem]">
        <aside className="order-first space-y-4 lg:order-none lg:col-start-2 lg:row-start-1 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto lg:pr-1">
          <TomTatThanhToan don={data} />
          <ThongTinKhach don={data} />
          <KhoiDanhGiaDon
            id="danh-gia-don"
            duLieu={{ items: danhGia.items, total: danhGia.total }}
            loading={danhGia.loading}
            error={danhGia.error}
            onRetry={danhGia.reload}
          />
        </aside>

        <div className="space-y-4 lg:col-start-1 lg:row-start-1">
          <KhoiPhongDon don={data} />
          <KhoiDichVuDon don={data} />
          <KhoiNhanPhongDon phongVatLy={data.phongVatLy} onSuaKhach={suaKhach.mo} />
          <LichSuDon lichSu={data.lichSuTrangThai} />
        </div>
      </div>

      <HopThoaiSuaKhach
        isOpen={suaKhach.dangMo}
        onClose={suaKhach.dong}
        suat={suaKhach.suat}
        khach={suaKhach.khach}
        dsLoi={suaKhach.dsLoi}
        onThem={suaKhach.them}
        onXoa={suaKhach.xoa}
        onDoi={suaKhach.doi}
        submitting={suaKhach.dangGui}
        error={suaKhach.loi}
        onSubmit={suaKhach.luu}
      />
    </div>
  );
};

export default ChiTietDatPhongKS;
