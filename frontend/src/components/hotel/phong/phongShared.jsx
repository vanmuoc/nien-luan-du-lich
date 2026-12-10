import { useState, useRef, useCallback, useEffect } from "react";

/* ===================== Style dùng chung (Tone Xanh Dương) ===================== */
export const inputCls =
  "w-full rounded-[4px] border border-slate-200 bg-[#f8f8f8] px-3 py-2.5 text-[15px] text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20";

export const labelCls = "mb-1 block text-[15px] font-medium text-slate-800";

export const noteCls = "mt-1 text-[11px] italic leading-relaxed text-slate-400";

export const primaryBtnCls =
  "inline-flex items-center justify-center gap-1.5 rounded-full bg-blue-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-60";

export const outlineBtnCls =
  "inline-flex items-center justify-center gap-1.5 rounded-full border border-blue-500 bg-white px-5 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 disabled:opacity-60";

export const ghostBtnCls =
  "rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50";

export const sectionTitleCls = "text-xl font-bold text-slate-900";

/* ===================== Trạng thái duyệt ===================== */
export const STATUS_STYLE = {
  TTDP01: { badge: "bg-slate-100 text-slate-600", dot: "bg-slate-400" },
  TTDP02: { badge: "bg-amber-50 text-amber-700", dot: "bg-amber-400" },
  TTDP03: { badge: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  TTDP04: { badge: "bg-red-50 text-red-600", dot: "bg-red-500" },
};
export const getStatusStyle = (ma) => STATUS_STYLE[ma] || STATUS_STYLE.TTDP01;

/* ===================== Helper ===================== */
export const getImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("blob:")) return path;
  const baseUrl = import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL.replace("/api", "")
    : "http://localhost:8080";
  return `${baseUrl}${path.startsWith("/") ? "" : "/"}${path}`;
};

export const formatVnd = (n) => Number(n || 0).toLocaleString("vi-VN");

const toMinutes = (t) => {
  const [h, m] = String(t || "").split(":");
  return Number(h) * 60 + Number(m || 0);
};

// "08:00:00" -> "8:00"
export const fmtTimeShort = (t) => {
  if (!t) return "";
  const [h, m] = String(t).split(":");
  return `${Number(h)}:${(m || "00").slice(0, 2)}`;
};

// Mô tả độ dài khung giờ: "2T 50 Phút", "10T" (qua đêm)
export const describeSlot = (checkin, checkout) => {
  if (!checkin || !checkout) return { text: "", overnight: false };
  let diff = toMinutes(checkout) - toMinutes(checkin);
  const overnight = diff <= 0;
  if (overnight) diff += 1440;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  const parts = [];
  if (h) parts.push(`${h}T`);
  if (m) parts.push(`${m} Phút`);
  return { text: parts.join(" "), overnight };
};

// Chọn icon theo tên tiện nghi (không có thì dùng dấu tích)
const ICON_RULES = [
  [/wifi|wi-fi|internet|mạng/i, "wifi"],
  [/netflix|youtube/i, "smart_display"],
  [/chiếu|projector/i, "movie"],
  [/tv|tivi|truyền hình/i, "tv"],
  [/giường|bed/i, "bed"],
  [/gương|mirror/i, "checkroom"],
  [/ghế|sofa|lười/i, "chair"],
  [/điều hòa|máy lạnh|lạnh/i, "ac_unit"],
  [/nước nóng|bình nóng/i, "hot_tub"],
  [/bồn|tắm|bath/i, "bathtub"],
  [/tủ lạnh|fridge/i, "kitchen"],
  [/loa|speaker|nhạc/i, "speaker"],
  [/đèn|light/i, "lightbulb"],
  [/sấy/i, "air"],
  [/game|ps4|ps5|console/i, "sports_esports"],
  [/karaoke|mic/i, "mic"],
  [/máy tính|pc|computer/i, "computer"],
  [/bếp|nấu/i, "cooking"],
  [/ban công|balcony/i, "balcony"],
  [/thang máy/i, "elevator"],
  [/đỗ xe|bãi xe|parking/i, "local_parking"],
  [/khăn|towel/i, "dry_cleaning"],
];
export const iconForTienNghi = (name = "") =>
  ICON_RULES.find(([re]) => re.test(name))?.[1] || "check_circle";

/* ===================== Toast ===================== */
export const useToast = () => {
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });
  const timer = useRef(null);
  const showToast = useCallback((message, type = "success") => {
    clearTimeout(timer.current);
    setToast({ show: true, message, type });
    timer.current = setTimeout(
      () => setToast((prev) => ({ ...prev, show: false })),
      3000,
    );
  }, []);
  return [toast, showToast];
};

/* ===================== Modal ===================== */
export const Modal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = "max-w-lg",
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        className={`relative flex max-h-[90vh] w-full ${maxWidth} flex-col overflow-hidden rounded-xl bg-white shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold text-slate-900">
              {title}
            </h3>
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

/* ===================== Ô nhập giá (hiển thị 175.000) ===================== */
const toDigits = (v) => {
  if (v === "" || v == null) return "";
  const n = Number(v);
  if (Number.isFinite(n)) return String(Math.round(n));
  return String(v).replace(/\D/g, "");
};

// value: số hoặc chuỗi số; onChange nhận chuỗi chỉ gồm chữ số ("" nếu trống)
export const PriceInput = ({
  value,
  onChange,
  className = "",
  placeholder = "0",
  autoWidth = false,
}) => {
  const digits = toDigits(value);
  const display = digits ? Number(digits).toLocaleString("vi-VN") : "";
  return (
    <input
      type="text"
      inputMode="numeric"
      value={display}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
      style={
        autoWidth
          ? {
              width: `${Math.max(display.length, placeholder.length, 3) + 1}ch`,
            }
          : undefined
      }
      className={className}
    />
  );
};
