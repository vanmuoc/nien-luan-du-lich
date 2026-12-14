// src/components/common/PasswordInput.jsx
import { useState } from "react";

/**
 * Ô nhập mật khẩu có nút hiện/ẩn (UC-KS-TAIKHOAN-01).
 * Component chỉ giữ trạng thái hiển thị và nhận props từ form cha,
 * không gọi API, không đọc localStorage (FE-CP-01).
 */
const PasswordInput = ({
  value,
  onChange,
  name,
  id,
  required = false,
  placeholder = "••••••••",
  autoComplete = "current-password",
  className = "",
  icon = null,
  ...rest
}) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      {icon && (
        <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-outline">
          {icon}
        </span>
      )}

      <input
        type={visible ? "text" : "password"}
        name={name}
        id={id}
        value={value}
        onChange={onChange}
        required={required}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={`${className} pr-11`}
        {...rest}
      />

      <button
        type="button"
        onClick={() => setVisible((previous) => !previous)}
        aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        aria-pressed={visible}
        title={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span className="material-symbols-outlined text-[20px]">
          {visible ? "visibility_off" : "visibility"}
        </span>
      </button>
    </div>
  );
};

export default PasswordInput;
