// src/pages/admin/ThongKeDoanhThuSan.jsx
import ThongKeDoanhThu from '../hotel/ThongKeDoanhThu';
import { useKhachSanLoc } from '../../hooks/useKhachSanLoc';

/**
 * Thống kê doanh thu nhìn từ sàn (UC-ADM-THONGKE-01).
 *
 * Dùng lại nguyên trang của khách sạn (UC-KS-THONGKE-01) ở chế độ `laSan` để giao diện
 * giống hệt, chỉ thêm bộ lọc khách sạn. Trang này là nơi duy nhất gọi API danh sách
 * khách sạn nên trang của khách sạn không bị gọi endpoint chỉ dành cho admin (`SEC-10`).
 */
const ThongKeDoanhThuSan = () => {
  const boLocKhachSan = useKhachSanLoc();
  return <ThongKeDoanhThu laSan boLocKhachSan={boLocKhachSan} />;
};

export default ThongKeDoanhThuSan;
