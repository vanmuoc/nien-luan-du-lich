// src/contexts/ConfirmContext.jsx
import { createContext, useCallback, useContext, useRef, useState } from "react";
import ConfirmDialog from "../components/common/ConfirmDialog";

/**
 * Một kiểu xác nhận duy nhất cho toàn ứng dụng (FE-NT-03, NT-15).
 * `confirm(message, options)` trả Promise<boolean> để dùng như `window.confirm`
 * nhưng là hộp thoại nội bộ, không chặn luồng render.
 */
const ConfirmContext = createContext(async () => false);

const INITIAL = {
  open: false,
  title: "Xác nhận",
  message: "",
  confirmText: "Đồng ý",
  cancelText: "Hủy bỏ",
  danger: true,
};

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(INITIAL);
  const resolverRef = useRef(null);

  const confirm = useCallback((message, options = {}) => {
    // Lời hứa treo trước đó (nếu có) coi như huỷ để không rò rỉ
    resolverRef.current?.(false);
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setState({ ...INITIAL, ...options, message, open: true });
    });
  }, []);

  const settle = useCallback((result) => {
    setState((prev) => ({ ...prev, open: false }));
    resolverRef.current?.(result);
    resolverRef.current = null;
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmDialog
        {...state}
        onConfirm={() => settle(true)}
        onCancel={() => settle(false)}
      />
    </ConfirmContext.Provider>
  );
}

/** Trả về hàm `confirm(message, options)` — Promise<boolean>. */
export const useConfirm = () => useContext(ConfirmContext);

export default ConfirmContext;
