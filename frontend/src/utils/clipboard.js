// src/utils/clipboard.js
/**
 * Sao chép văn bản vào clipboard một cách chắc chắn (dùng cho URL webhook, secret
 * SePay và nội dung chuyển khoản của QR).
 *
 * `navigator.clipboard.writeText()` chỉ chạy khi trang ở HTTPS (hoặc `localhost`)
 * và tab đang được focus. Mở app từ máy khác / điện thoại qua IP LAN
 * (`http://192.168.x.x:5173`) thì `window.isSecureContext === false` và lệnh trên
 * ném `NotAllowedError`, nút Copy "im lặng" không chép được gì.
 *
 * Vì vậy: thử Clipboard API trước, thất bại thì quay về cách cũ
 * (`textarea` ẩn + `document.execCommand('copy')`).
 */

/**
 * @param {string|number} text Nội dung cần chép.
 * @returns {Promise<boolean>} `true` nếu đã chép được.
 */
export async function copyText(text) {
  const value = String(text ?? '');
  if (!value) return false;

  // 1) Cách hiện đại — chỉ khi trang là secure context.
  try {
    const coClipboard =
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function';
    const laSecureContext = typeof window === 'undefined' || window.isSecureContext !== false;

    if (coClipboard && laSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Rơi xuống fallback bên dưới.
  }

  // 2) Fallback: textarea ẩn + execCommand('copy').
  try {
    if (typeof document === 'undefined') return false;

    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    // Vẫn phải render (display:none thì không chép được) nhưng nằm ngoài khung nhìn.
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';

    document.body.appendChild(textarea);

    const selection = document.getSelection();
    const vungChonCu = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;

    textarea.select();
    textarea.setSelectionRange(0, value.length);

    let thanhCong = false;
    try {
      thanhCong = document.execCommand('copy');
    } catch {
      thanhCong = false;
    }

    document.body.removeChild(textarea);

    if (vungChonCu && selection) {
      selection.removeAllRanges();
      selection.addRange(vungChonCu);
    }

    return thanhCong;
  } catch {
    return false;
  }
}

export default copyText;
