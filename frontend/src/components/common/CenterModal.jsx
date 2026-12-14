// src/components/common/CenterModal.jsx
/**
 * Khung popup giữa màn hình dùng chung (FE-RSP-22).
 * - Canh giữa phần nội dung còn lại: chừa bề rộng sidebar qua biến CSS
 *   `--sidebar-offset` do DashboardLayout đặt (0 khi sidebar ẩn hoặc mobile).
 * - Kích thước 80% vùng còn lại từ `sm` (640px), mobile 92% × 88%.
 * - Chỉ dựng khung + lớp phủ + hiệu ứng fade/scale; nội dung, form và logic
 *   do nơi gọi truyền vào nên không đổi hành vi nghiệp vụ.
 */
const CenterModal = ({ isOpen, onClose, ariaLabel = "Hộp thoại", children }) => {
  return (
    // Không đệm: panel đúng 80% vùng còn lại (mobile 92%) — FE-RSP-22.
    <div
      className={`fixed inset-y-0 right-0 z-40 flex items-center justify-center ${
        isOpen ? "" : "pointer-events-none"
      }`}
      style={{ left: "var(--sidebar-offset, 0px)" }}
      inert={!isOpen}
    >
      {/* Lớp phủ: chỉ phủ phần nội dung, không che sidebar; bấm để đóng */}
      <div
        className={`absolute inset-0 bg-[#0F172A]/40 backdrop-blur-[2px] transition-opacity duration-200 ${
          isOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Popup: 80% chiều rộng/cao của phần còn lại */}
      <section
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        className={`relative flex h-[88%] w-[92%] flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-2xl transition-all duration-200 sm:h-4/5 sm:w-4/5 ${
          isOpen ? "scale-100 opacity-100" : "scale-95 opacity-0"
        }`}
      >
        {children}
      </section>
    </div>
  );
};

export default CenterModal;
