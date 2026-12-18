// src/pages/admin/ThongKeDanhGiaSan.jsx
import ThongKeDanhGia from '../hotel/ThongKeDanhGia';
import { useKhachSanLoc } from '../../hooks/useKhachSanLoc';

/**
 * Thống kê đánh giá nhìn từ sàn (UC-ADM-THONGKE-01).
 *
 * Dùng lại nguyên trang của khách sạn (UC-KS-THONGKE-02) ở chế độ `laSan` để giao diện
 * giống hệt, chỉ thêm bộ lọc khách sạn. Trang này là nơi duy nhất gọi API danh sách
 * khách sạn nên trang của khách sạn không bị gọi endpoint chỉ dành cho admin (`SEC-10`).
 * Sàn chỉ đọc: không hiện link phản hồi nhận xét.
 */
const ThongKeDanhGiaSan = () => {
  const boLocKhachSan = useKhachSanLoc();
  return <ThongKeDanhGia laSan boLocKhachSan={boLocKhachSan} />;
};

export default ThongKeDanhGiaSan;
