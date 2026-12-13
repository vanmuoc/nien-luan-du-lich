// src/hooks/useColumnResize.js
import { useCallback, useEffect, useRef, useState } from 'react';

export const COLUMN_MIN_WIDTH = 240;
export const COLUMN_MAX_WIDTH = 400;
export const COLUMN_DEFAULT_WIDTH_LG = 260;
export const COLUMN_DEFAULT_WIDTH = 280;
const STORAGE_KEY = 'hotel:phong-list-width';

/** Đọc bề rộng đã lưu; localStorage bị chặn hoặc chưa có thì trả null (A7). */
function readStoredWidth(storageKey) {
  try {
    const raw = Number(window.localStorage.getItem(storageKey));
    return Number.isFinite(raw) && raw > 0 ? raw : null;
  } catch {
    return null;
  }
}

/** Mặc định theo breakpoint: 260px ở `lg`, 280px từ `xl` (FE-RSP). */
const defaultWidthForViewport = () =>
  window.matchMedia('(min-width: 1280px)').matches
    ? COLUMN_DEFAULT_WIDTH
    : COLUMN_DEFAULT_WIDTH_LG;

/**
 * Cột trái kéo giãn được (UC-KS-PHONG-01).
 * `separatorProps` gắn vào vách ngăn: chuột/kéo cảm ứng + phím ← → Home End.
 * Bề rộng lưu localStorage để lần sau giữ nguyên.
 */
export function useColumnResize({
  min = COLUMN_MIN_WIDTH,
  max = COLUMN_MAX_WIDTH,
  initial = null,
  storageKey = STORAGE_KEY,
} = {}) {
  const [width, setWidth] = useState(() => {
    const fallback = initial ?? defaultWidthForViewport();
    const stored = readStoredWidth(storageKey);
    if (stored == null) return Math.min(max, Math.max(min, fallback));
    return Math.min(max, Math.max(min, Math.round(stored)));
  });
  const [dragging, setDragging] = useState(false);
  const drag = useRef({ active: false, startX: 0, startWidth: 0 });

  const clampToRange = useCallback(
    (value) => Math.min(max, Math.max(min, Math.round(Number(value) || 0))),
    [min, max]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, String(width));
    } catch {
      // Trình duyệt chặn localStorage ⇒ chỉ giữ trong phiên (A7).
    }
  }, [width, storageKey]);

  // Đổi bề rộng bằng chuột: nghe trên window để kéo ra ngoài vách vẫn mượt.
  useEffect(() => {
    if (!dragging) return undefined;

    const onMove = (event) => {
      if (!drag.current.active) return;
      const delta = event.clientX - drag.current.startX;
      setWidth(clampToRange(drag.current.startWidth + delta));
    };
    const stop = () => {
      drag.current.active = false;
      setDragging(false);
      document.body.style.removeProperty('cursor');
      document.body.style.removeProperty('user-select');
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      document.body.style.removeProperty('cursor');
      document.body.style.removeProperty('user-select');
    };
  }, [dragging, clampToRange]);

  const onPointerDown = useCallback((event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    drag.current = { active: true, startX: event.clientX, startWidth: width };
    setDragging(true);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, [width]);

  const onKeyDown = useCallback(
    (event) => {
      const step = event.shiftKey ? 32 : 16;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setWidth((value) => clampToRange(value - step));
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setWidth((value) => clampToRange(value + step));
      } else if (event.key === 'Home') {
        event.preventDefault();
        setWidth(min);
      } else if (event.key === 'End') {
        event.preventDefault();
        setWidth(max);
      }
    },
    [clampToRange, min, max]
  );

  const reset = useCallback(
    () => setWidth(clampToRange(initial ?? defaultWidthForViewport())),
    [clampToRange, initial]
  );

  return {
    width,
    dragging,
    min,
    max,
    reset,
    separatorProps: {
      onPointerDown,
      onKeyDown,
      onDoubleClick: reset,
    },
  };
}
