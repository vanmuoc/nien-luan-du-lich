const ToastNotification = ({ toast }) => {
  return (
    <div
      className={`fixed bottom-6 right-6 z-[60] px-4 py-3 rounded-xl shadow-lg border flex items-center gap-3 transition-all duration-300 transform ${
        toast.show
          ? "translate-y-0 opacity-100"
          : "translate-y-20 opacity-0 pointer-events-none"
      } ${
        toast.type === "error"
          ? "bg-error-container text-on-error-container border-error/20"
          : "bg-inverse-surface text-inverse-on-surface border-outline/30"
      }`}
    >
      <span
        className="material-symbols-outlined text-[20px]"
        style={{ fontVariationSettings: "'FILL' 1" }}
      >
        {toast.type === "error" ? "error" : "check_circle"}
      </span>
      <span className="text-label-md font-label-md">{toast.message}</span>
    </div>
  );
};

export default ToastNotification;
