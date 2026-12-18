// src/components/hotel/datphong/KhoiPhongDon.jsx
import TheMuc from './TheMuc';
import ThePhongDaDat from './ThePhongDaDat';
import { gomPhongTheoMa } from '../../../utils/donDatPhong';

/**
 * Khối "Phòng đã đặt" của trang chi tiết đơn khách sạn (UC-KS-DONHANG-01).
 *
 * Mỗi dòng hoá đơn là một cặp ngày + khung giờ; gom theo phòng bán được để khách sạn đọc
 * theo phòng thay vì một bảng dài. `gomPhongTheoMa` là hàm thuần trong `utils/donDatPhong`
 * (không phải business rule trong component — FE-CP-01).
 *
 * @param {{don:object}} props
 */
const KhoiPhongDon = ({ don }) => {
  const dong = Array.isArray(don?.phong) ? don.phong : [];
  const nhom = gomPhongTheoMa(dong);

  return (
    <TheMuc
      tieuDe="Phòng đã đặt"
      icon="bed"
      phuDe={nhom.length ? `${nhom.length} phòng · ${dong.length} dòng đặt` : ''}
    >
      {nhom.length ? (
        <>
          <p className="mb-3 text-xs text-on-surface-variant">
            Bấm <strong>Xem trang phòng</strong> để mở trang công khai của phòng ở tab mới
            (chỉ mở được khi phòng đã được sàn duyệt).
          </p>
          <ul className="space-y-3">
            {nhom.map((phong) => (
              <ThePhongDaDat key={phong.phong_ma} phong={phong} />
            ))}
          </ul>
        </>
      ) : (
        <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-5 text-center text-sm text-on-surface-variant">
          Đơn không có dòng phòng nào.
        </p>
      )}
    </TheMuc>
  );
};

export default KhoiPhongDon;
