// src/components/khachhang/KhoiDatPhong.jsx
import { useMemo, useState } from "react";
import PhongLichGiaCongKhai from "./PhongLichGiaCongKhai";
import ChonSoLuongPhong from "./ChonSoLuongPhong";
import FormDatPhong from "../datphong/FormDatPhong";
import { formatVnd } from "../hotel/phong/phongShared";
import { tongTienDichVuTheoNgay, tongTienPhong } from "./datPhong";

/** Mặc định rỗng dùng chung — tránh tạo `Set` mới mỗi lần render. */
const EMPTY_SET = new Set();

/**
 * Bảng lịch giá + dòng tạm tính + nút đặt phòng (UC-KH-DATPHONG-01, UC-KH-DATPHONG-03).
 *
 * - **Chỉ nhận props**: trang (`ChiTietPhong`) giữ state lựa chọn vì khối `ChonDichVu` nằm
 *   phía trên (ngay dưới tiện nghi) mà dòng tạm tính ở đây vẫn phải cộng chung cả tiền phòng
 *   lẫn tiền dịch vụ.
 * - Tổng tiền tính bằng hàm thuần `datPhong.js` để kiểm được bằng `node`.
 * - Dưới bảng có khối **“Khung giờ đã chọn”** (`ChonSoLuongPhong`): chọn **số phòng** cho
 *   từng ô trong cùng khung giờ (mặc định 1) — UC-KH-DATPHONG-03.
 * - Dòng tạm tính tách rõ “Tiền phòng” và “Dịch vụ”; nút **Đặt phòng** mở popup
 *   `FormDatPhong` (popup tự kiểm đăng nhập, tự gọi API).
 * - `onDatXong` do trang truyền: xoá lựa chọn + tải lại lịch giá để thấy tồn mới.
 */
const KhoiDatPhong = ({
  phong = null,
  lichGia = [],
  khungGio = [],
  dichVu = [],
  daChon = EMPTY_SET,
  soLuongTheoO = {},
  onDoiChon,
  onDoiSoLuongO,
  onBoO,
  soLuongTheoNgay = {},
  onBoChonTatCa,
  onDatXong,
}) => {
  const [moForm, setMoForm] = useState(false);

  const tienPhong = useMemo(
    () => tongTienPhong({ lichGia, khungGio, daChon, soLuongTheoO }),
    [lichGia, khungGio, daChon, soLuongTheoO]
  );

  const tienDichVu = useMemo(
    () => tongTienDichVuTheoNgay(dichVu, soLuongTheoNgay),
    [dichVu, soLuongTheoNgay]
  );

  const tongTien = tienPhong.tong + tienDichVu.tong;
  const coChon = tienPhong.soO > 0 || tienDichVu.soSuat > 0;
  // Đơn đặt phòng bắt buộc kèm ít nhất một khung giờ (dịch vụ không đứng riêng — chốt 16/12/2026).
  const duDieuKienDat = tienPhong.soO > 0;

  return (
    <div className="space-y-4">
      <PhongLichGiaCongKhai
        lichGia={lichGia}
        khungGio={khungGio}
        daChon={daChon}
        soLuongTheoO={soLuongTheoO}
        onDoiChon={onDoiChon}
      />

      <ChonSoLuongPhong
        lichGia={lichGia}
        khungGio={khungGio}
        daChon={daChon}
        soLuongTheoO={soLuongTheoO}
        onDoiSoLuong={onDoiSoLuongO}
        onBoO={onBoO}
      />

      {/* Tổng hợp lựa chọn + nút đặt phòng */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border border-outline-variant/70 bg-surface-container-low px-3 py-2 sm:px-4">
        {coChon ? (
          <>
            <p className="text-sm text-on-surface">
              Đã chọn{" "}
              <span className="font-semibold text-primary">{tienPhong.soO}</span> khung giờ
              {tienPhong.soPhong > tienPhong.soO && (
                <>
                  {" · "}
                  <span className="font-semibold text-primary">{tienPhong.soPhong}</span> phòng
                </>
              )}
              {tienDichVu.soSuat > 0 && (
                <>
                  {" · "}
                  <span className="font-semibold text-primary">{tienDichVu.soSuat}</span> suất dịch
                  vụ ({tienDichVu.soNgay} ngày)
                </>
              )}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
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

              <button
                type="button"
                onClick={() => setMoForm(true)}
                disabled={!duDieuKienDat}
                title={
                  duDieuKienDat
                    ? "Đặt phòng và dịch vụ đã chọn"
                    : "Chọn ít nhất một khung giờ phòng"
                }
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10"
              >
                <span className="material-symbols-outlined text-[18px]">event_available</span>
                Đặt phòng
              </button>
            </div>
          </>
        ) : (
          <p className="text-sm text-on-surface-variant">
            Bấm vào ô giá để chọn khung giờ, chọn thêm dịch vụ nếu cần.
          </p>
        )}
      </div>

      {tienDichVu.soSuat > 0 && tienPhong.soO === 0 && (
        <p className="text-xs text-on-surface-variant">
          Dịch vụ đặt kèm phòng — chọn thêm ít nhất một khung giờ phòng để gửi đơn.
        </p>
      )}

      {moForm && (
        <FormDatPhong
          isOpen={moForm}
          onClose={() => setMoForm(false)}
          phong={phong}
          lichGia={lichGia}
          khungGio={khungGio}
          dichVu={dichVu}
          daChon={daChon}
          soLuongTheoO={soLuongTheoO}
          soLuongTheoNgay={soLuongTheoNgay}
          onDatXong={onDatXong}
        />
      )}
    </div>
  );
};

export default KhoiDatPhong;
