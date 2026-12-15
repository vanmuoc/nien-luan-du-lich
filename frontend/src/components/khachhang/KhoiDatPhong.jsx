// src/components/khachhang/KhoiDatPhong.jsx
import { useMemo } from "react";
import PhongLichGiaCongKhai from "./PhongLichGiaCongKhai";
import { formatVnd } from "../hotel/phong/phongShared";
import { tongTienDichVuTheoNgay, tongTienPhong } from "./datPhong";

/** Mặc định rỗng dùng chung — tránh tạo `Set` mới mỗi lần render. */
const EMPTY_SET = new Set();

/**
 * Bảng lịch giá + dòng tạm tính (UC-KH-DATPHONG-01).
 *
 * - **Chỉ nhận props**: trang (`ChiTietPhong`) giữ state lựa chọn vì khối `ChonDichVu` nằm
 *   phía trên (ngay dưới tiện nghi) mà dòng tạm tính ở đây vẫn phải cộng chung cả tiền phòng
 *   lẫn tiền dịch vụ.
 * - Tổng tiền tính bằng hàm thuần `datPhong.js` để kiểm được bằng `node`.
 * - Dòng tạm tính tách rõ “Tiền phòng” và “Dịch vụ”.
 */
const KhoiDatPhong = ({
  lichGia = [],
  khungGio = [],
  dichVu = [],
  daChon = EMPTY_SET,
  onDoiChon,
  soLuongTheoNgay = {},
  onBoChonTatCa,
}) => {
  const tienPhong = useMemo(
    () => tongTienPhong({ lichGia, khungGio, daChon }),
    [lichGia, khungGio, daChon]
  );

  const tienDichVu = useMemo(
    () => tongTienDichVuTheoNgay(dichVu, soLuongTheoNgay),
    [dichVu, soLuongTheoNgay]
  );

  const tongTien = tienPhong.tong + tienDichVu.tong;
  const coChon = tienPhong.soO > 0 || tienDichVu.soSuat > 0;

  return (
    <div className="space-y-4">
      <PhongLichGiaCongKhai
        lichGia={lichGia}
        khungGio={khungGio}
        daChon={daChon}
        onDoiChon={onDoiChon}
      />

      {/* Tổng hợp lựa chọn — chỗ sẽ nối API đặt phòng sau này */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border border-outline-variant/70 bg-surface-container-low px-3 py-2 sm:px-4">
        {coChon ? (
          <>
            <p className="text-sm text-on-surface">
              Đã chọn{" "}
              <span className="font-semibold text-primary">{tienPhong.soO}</span> khung giờ
              {tienDichVu.soSuat > 0 && (
                <>
                  {" · "}
                  <span className="font-semibold text-primary">{tienDichVu.soSuat}</span> suất dịch
                  vụ ({tienDichVu.soNgay} ngày)
                </>
              )}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <p className="text-xs text-on-surface-variant">
                Tiền phòng {formatVnd(tienPhong.tong)} đ
                {tienDichVu.soSuat > 0
                  ? ` · Dịch vụ ${formatVnd(tienDichVu.tong)} đ`
                  : ""}
              </p>

              <p className="text-sm text-on-surface-variant">
                Tạm tính{" "}
                <span
                  aria-live="polite"
                  className="text-base font-bold text-primary"
                >
                  {formatVnd(tongTien)} đ
                </span>
              </p>

              <button
                type="button"
                onClick={onBoChonTatCa}
                className="rounded-lg px-2 py-1 text-xs font-medium text-on-surface-variant underline decoration-dotted hover:text-primary"
              >
                Bỏ chọn
              </button>
            </div>
          </>
        ) : (
          <p className="text-sm text-on-surface-variant">
            Bấm vào ô giá để chọn khung giờ, chọn thêm dịch vụ nếu cần.
          </p>
        )}
      </div>
    </div>
  );
};

export default KhoiDatPhong;
