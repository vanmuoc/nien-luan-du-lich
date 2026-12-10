// src/hooks/useDebouncedValue.js
import { useEffect, useState } from 'react';

/** Trì hoãn giá trị (mặc định 300ms) để không gọi API mỗi lần gõ — FE-PF-06. */
export function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
