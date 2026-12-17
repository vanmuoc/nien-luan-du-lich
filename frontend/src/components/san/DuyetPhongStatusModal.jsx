// src/components/san/DuyetPhongStatusModal.jsx
import { moTaPhong } from "../../utils/nhanPhong";
import { useEffect } from "react";
/**
 * Hộp thoại xác nhận duyệt / đình chỉ một phòng.
 * Component chỉ nhận props, không gọi API (FE-AR-01..03).
 *
 * @param {object} props
 * @param {object|null} props.phong
 * @param {"TTDP03"|"TTDP04"|""} props.actionType
 * @param {string} props.phanHoi
 * @param {boolean} props.submitting
 * @param {() => void} props.onClose
 * @param {(value:string) => void} props.onFeedbackChange
 * @param {() => void} props.onSubmit
 */
const DuyetPhongStatusModal = ({
  phong,
  actionType,
  phanHoi,
  submitting,
  onClose,
  onFeedbackChange,
  onSubmit,
}) => {
  // A11Y-04: đóng hộp thoại bằng `Esc`.
  useEffect(() => {
    if (!phong) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phong, onClose]);

  if (!phong) return null;

  const isApprove = actionType === "TTDP03";

  return (
    <div
      className="fixed inset-y-0 right-0 z-[110] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      style={{ left: "var(--sidebar-offset, 0px)" }}
    >
      <div className="bg-surface-container-lowest rounded-xl p-6 w-full max-w-md max-h-[80dvh] overflow-y-auto shadow-2xl animate-fade-in">
        <h3 className="font-bold text-lg mb-2">
          {isApprove ? "Phê duyệt" : "Đình chỉ"}:{" "}
          <span className="text-blue-600">{moTaPhong(phong)}</span>
        </h3>
        <p className="text-sm text-outline mb-4">
          Nhập phản hồi cho Khách sạn (không bắt buộc):
        </p>
        <textarea
          className="w-full border rounded-lg p-3 text-sm mb-4 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          rows="3"
          maxLength={2000}
          placeholder="VD: Đã duyệt / Hình ảnh chưa đạt yêu cầu..."
          value={phanHoi}
          onChange={(event) => onFeedbackChange(event.target.value)}
        />
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            disabled={submitting}
            className="min-h-11 px-4 py-2 border rounded-lg hover:bg-surface-container font-medium"
          >
            Hủy
          </button>
          <button
            onClick={onSubmit}
            disabled={submitting}
            className={`min-h-11 px-4 py-2 text-white rounded-lg font-medium shadow-sm transition-colors disabled:opacity-60 ${
              isApprove ? "bg-green-500 hover:bg-green-600" : "bg-red-500 hover:bg-red-600"
            }`}
          >
            {submitting ? "Đang xử lý..." : "Xác nhận"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DuyetPhongStatusModal;
