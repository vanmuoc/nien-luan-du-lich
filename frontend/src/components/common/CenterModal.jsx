// src/components/common/CenterModal.jsx
import { useEffect } from "react";

/**
 * Khung popup giữa màn hình dùng chung (FE-RSP-22, FE-RSP-23).
 * - Luôn **nổi giữa vùng nội dung**: khung phủ kín vùng nội dung (đã nằm sau
 *   sidebar), không trượt ngang, không dính đáy.
 * - **Ôm nội dung**: chiều cao tự co theo nội dung, chỉ chặn trần 80dvh;
 *   chiều rộng chỉ chặn trần 80% vùng nội dung (mobile 92vw) theo bậc `size`.
 * - `Esc` đóng popup (A11Y-04).
 * - Chỉ dựng khung + lớp phủ + hiệu ứng fade/scale; nội dung, form và logic
 *   do nơi gọi truyền vào nên không đổi hành vi nghiệp vụ.
 */

/** Trần chiều rộng theo bậc — chỉ chặn trên, không đặt cứng (FE-RSP-23). */
const BE_RONG = {
  sm: "max-w-[min(92vw,26rem)] sm:max-w-[min(80%,26rem)]",
  md: "max-w-[min(92vw,34rem)] sm:max-w-[min(80%,34rem)]",
  lg: "max-w-[min(92vw,44rem)] sm:max-w-[min(80%,44rem)]",
  xl: "max-w-[min(92vw,56rem)] sm:max-w-[min(80%,56rem)]",
};

const CenterModal = ({
  isOpen,
  onClose,
  ariaLabel = "Hộp thoại",
  size = "md",
  children,
}) => {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  return (
    // Không đệm: khung phủ kín vùng nội dung, panel tối đa 80% (mobile 92%) — FE-RSP-22/23.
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

      {/* Popup: cao theo nội dung (trần 80dvh), rộng theo bậc size (trần 80%) */}
      <section
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        className={`relative flex max-h-[80dvh] w-full flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-2xl transition-all duration-200 ${
          BE_RONG[size] || BE_RONG.md
        } ${isOpen ? "scale-100 opacity-100" : "scale-95 opacity-0"}`}
      >
        {children}
      </section>
    </div>
  );
};

export default CenterModal;
