// src/pages/admin/TaiKhoanNhanTienSan.jsx
import TaiKhoanNhanTienSection from '../../components/common/TaiKhoanNhanTienSection';
import useTaiKhoanNhanTienSan from '../../hooks/useTaiKhoanNhanTienSan';

/**
 * Sàn cấu hình tài khoản ngân hàng **nhận phí sàn** + webhook SePay
 * (UC-ADM-PHISAN-01).
 *
 * Dùng chung khối UI với khách sạn (`TaiKhoanNhanTienSection`), chỉ đổi hook
 * (`/api/tai-khoan-nhan-tien-san`) và nhãn chữ.
 */
const TaiKhoanNhanTienSan = () => (
  <div className="h-full overflow-y-auto bg-background p-4 sm:p-6">
    <TaiKhoanNhanTienSection
      useTaiKhoan={useTaiKhoanNhanTienSan}
      tieuDe="Tài khoản nhận phí sàn"
      moTa="Khách sạn chuyển phí sàn vào tài khoản ngân hàng của sàn. SePay báo về webhook và phiếu thu tự chuyển “Đã thu”. QR trên phiếu dùng tài khoản mặc định."
      nhanTaiKhoan="tài khoản nhận phí sàn"
      nhanMacDinh="Dùng làm tài khoản nhận phí mặc định"
      thongBaoThem="Đã thêm tài khoản nhận phí sàn"
      thongBaoLuu="Đã lưu tài khoản nhận phí sàn"
    />
  </div>
);

export default TaiKhoanNhanTienSan;
