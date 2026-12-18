// src/components/thongke/ChonKhachSan.jsx
import { NHAN_LOC, O_LOC } from './thongKeFormat';

/**
 * Ô chọn khách sạn của 2 trang thống kê sàn (UC-ADM-THONGKE-01).
 * Chỉ nhận props, không gọi API (FE-CP-01): page truyền danh sách từ `useKhachSanLoc`.
 * Giá trị rỗng = **tất cả khách sạn** (gộp toàn sàn).
 */
const ChonKhachSan = ({ giaTri = '', onChange, danhSach = [], loading = false, error }) => (
  <label className="min-w-0">
    <span className={NHAN_LOC}>Khách sạn</span>
    <select
      value={giaTri}
      onChange={(event) => onChange(event.target.value)}
      disabled={loading}
      className={O_LOC}
    >
      <option value="">Tất cả khách sạn</option>
      {danhSach.map((item) => (
        <option key={item.ma} value={item.ma}>
          {item.ten}
        </option>
      ))}
    </select>
    {error ? (
      <span className="mt-1 block text-xs text-error">
        Không tải được danh sách khách sạn: {error.message}
      </span>
    ) : null}
  </label>
);

export default ChonKhachSan;
