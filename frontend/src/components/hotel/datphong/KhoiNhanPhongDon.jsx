// src/components/hotel/datphong/KhoiNhanPhongDon.jsx
import TheMuc from './TheMuc';
import SuatPhongVatLy from './SuatPhongVatLy';

/**
 * Khối "Phòng vật lý & khách lưu trú" của trang chi tiết đơn khách sạn
 * (UC-KS-CHECKIN-01, `CI-25`). Mỗi suất là một thẻ đọc được trên mobile.
 *
 * Chỉ nhận props, không gọi API (FE-CP-01).
 *
 * @param {{phongVatLy?:object[], onSuaKhach?:((suat:object)=>void)|null}} props
 */
const KhoiNhanPhongDon = ({ phongVatLy = [], onSuaKhach = null }) => {
  const ds = Array.isArray(phongVatLy) ? phongVatLy : [];

  return (
    <TheMuc
      tieuDe="Phòng vật lý & khách lưu trú"
      icon="key"
      phuDe={ds.length ? `${ds.length} suất` : ''}
    >
      {ds.length ? (
        <ul className="space-y-3">
          {ds.map((suat) => (
            <SuatPhongVatLy key={suat.don_vi} suat={suat} onSuaKhach={onSuaKhach} />
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-5 text-center text-sm text-on-surface-variant">
          Đơn chưa được gán phòng vật lý — chưa thể nhận / trả phòng.
        </p>
      )}
    </TheMuc>
  );
};

export default KhoiNhanPhongDon;
