// frontend/src/components/common/Voucher/VoucherDetailDrawer.jsx
import ImageThumb from "../ImageThumb";
import { SAN_VOUCHER_FIELDS, pickField } from "./voucherFields";
import { useEffect } from "react";

const VoucherDetailDrawer = ({
  isOpen,
  onClose,
  voucher,
  fields = SAN_VOUCHER_FIELDS,
}) => {
  useEffect(() => {
    if (!isOpen || !voucher) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, voucher, onClose]);

  if (!voucher) return null;

  const ma = pickField(voucher, fields, "ma") || "N/A";
  const ten = pickField(voucher, fields, "ten");
  const hinhAnh = pickField(voucher, fields, "hinhanh");
  const phanTram = Number(pickField(voucher, fields, "phanTram")) || 0;
  const giamToiDa = Number(pickField(voucher, fields, "giamToiDa")) || 0;
  const donToiThieu = Number(pickField(voucher, fields, "donToiThieu")) || 0;
  const trangThai = Boolean(pickField(voucher, fields, "trangthai"));
  const soLuongBanDau = Number(pickField(voucher, fields, "soLuongBanDau")) || 0;
  const soLuongConLai = Number(pickField(voucher, fields, "soLuongConLai")) || 0;
  const thoiDiemBatDau = pickField(voucher, fields, "batdau");
  const thoiDiemKetThuc = pickField(voucher, fields, "ketthuc");
  const moTa = pickField(voucher, fields, "mota");
  const chuSoHuu = voucher[fields.chuSoHuu] || "N/A";

  const formatDate = (dateStr) => {
    if (!dateStr) return "N/A";
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return "N/A";
    return date.toLocaleString("vi-VN");
  };

  const formatCurrency = (value) => {
    return `${Number(value || 0).toLocaleString("vi-VN")} ₫`;
  };

  return (
    <div
      className={`fixed inset-y-0 right-0 z-40 flex items-center justify-center ${
        isOpen ? "" : "pointer-events-none"
      }`}
      style={{ left: "var(--sidebar-offset, 0px)" }}
      inert={!isOpen}
    >
      <div
        className={`absolute inset-0 bg-[#0F172A]/40 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      ></div>

      <aside
        className={`relative z-10 flex max-h-[80dvh] w-full max-w-[min(92vw,450px)] flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-2xl transition-all duration-200 sm:max-w-[min(80%,450px)] ${
          isOpen ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Chi tiết mã giảm giá"
      >
        <div className="p-6 border-b border-outline-variant/60 flex items-center justify-between bg-surface-container-low">
          <div>
            <h2 className="text-headline-md font-headline-md font-bold text-on-surface">
              Chi Tiết Mã Giảm Giá
            </h2>
            <p className="text-body-sm font-body-sm text-outline mt-0.5">
              Thông tin chi tiết về chương trình khuyến mãi
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-surface-container text-outline hover:text-on-surface flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="min-h-0 flex-auto overflow-y-auto p-6 space-y-6">
          <div className="flex flex-col items-center justify-center p-6 bg-surface-container-low rounded-xl border border-outline-variant/50">
            <ImageThumb
              src={hinhAnh}
              name={ten || ma}
              alt={ten || ma}
              className="w-full h-32 mb-4 border border-outline-variant/30"
              imgClassName="object-cover"
              textClassName="text-4xl"
            />
            <h3 className="font-mono font-bold text-2xl text-primary tracking-widest border-2 border-dashed border-primary/40 px-4 py-2 rounded-lg bg-surface-container-lowest">
              {ma}
            </h3>
            <p className="text-label-sm text-outline mt-2 uppercase tracking-wide">
              Mã Giảm Giá
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-label-sm font-label-sm text-outline block mb-1">
                Tên chương trình
              </label>
              <p className="text-body-md font-semibold text-on-surface">
                {ten || "Chưa cập nhật"}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-label-sm font-label-sm text-outline block mb-1">
                  Phần trăm giảm
                </label>
                <p className="text-body-md font-semibold text-primary">
                  {phanTram}%
                </p>
              </div>
              <div>
                <label className="text-label-sm font-label-sm text-outline block mb-1">
                  Giảm tối đa/lượt
                </label>
                <p className="text-body-md font-semibold text-primary">
                  {giamToiDa > 0 ? formatCurrency(giamToiDa) : "Không giới hạn"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-label-sm font-label-sm text-outline block mb-1">
                  Đơn tối thiểu
                </label>
                <p className="text-body-md font-semibold text-on-surface">
                  {formatCurrency(donToiThieu)}
                </p>
              </div>
              <div>
                <label className="text-label-sm font-label-sm text-outline block mb-1">
                  Trạng thái
                </label>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-label-sm font-semibold ${trangThai ? "bg-tertiary-fixed/50 text-tertiary-container" : "bg-error-container/60 text-error"}`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${trangThai ? "bg-tertiary" : "bg-error"}`}
                  ></span>
                  {trangThai ? "Đang hoạt động" : "Tạm dừng"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-label-sm font-label-sm text-outline block mb-1">
                  Tổng phát hành
                </label>
                <p className="text-body-md font-semibold text-on-surface">
                  {soLuongBanDau}
                </p>
              </div>
              <div>
                <label className="text-label-sm font-label-sm text-outline block mb-1">
                  Số lượng còn lại
                </label>
                <p className="text-body-md font-semibold text-primary">
                  {soLuongConLai}
                </p>
              </div>
            </div>

            <div>
              <label className="text-label-sm font-label-sm text-outline block mb-1">
                {fields.nhanChuSoHuu}
              </label>
              <p className="text-body-md font-mono text-on-surface">{chuSoHuu}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-label-sm font-label-sm text-outline block mb-1">
                  Thời gian bắt đầu
                </label>
                <p className="text-body-md text-on-surface">
                  {formatDate(thoiDiemBatDau)}
                </p>
              </div>
              <div>
                <label className="text-label-sm font-label-sm text-outline block mb-1">
                  Thời gian kết thúc
                </label>
                <p className="text-body-md text-on-surface">
                  {formatDate(thoiDiemKetThuc)}
                </p>
              </div>
            </div>

            <div>
              <label className="text-label-sm font-label-sm text-outline block mb-1">
                Mô tả & Điều kiện
              </label>
              <div className="p-3 bg-surface-container-lowest border border-outline-variant/50 rounded-lg text-body-sm text-on-surface-variant whitespace-pre-line min-h-[80px]">
                {moTa || "Không có mô tả chi tiết."}
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};

export default VoucherDetailDrawer;
