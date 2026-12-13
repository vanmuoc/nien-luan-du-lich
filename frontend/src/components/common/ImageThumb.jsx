// src/components/common/ImageThumb.jsx
import { useState } from "react";
import { assetUrl } from "../../config/assets";
import { colorFromName, initialsOf } from "../../utils/initials";

/**
 * Ảnh/icon có fallback chữ viết tắt.
 * - Có ảnh và tải được ⇒ render `<img>`.
 * - Không có ảnh, hoặc ảnh lỗi ⇒ render khối nền màu (ổn định theo tên) + chữ viết tắt.
 *
 * Chỉ nhận props, không gọi API (FE-AR-01..03).
 *
 * @param {string} [src] Đường dẫn thô (`/uploads/...`, http, blob, data URL)
 * @param {string} [name] Tên bản ghi để lấy chữ viết tắt và chọn màu
 * @param {string} [alt] Mô tả ảnh; mặc định dùng `name`
 * @param {string} [className] Class dùng chung cho cả ảnh và khối chữ (kích thước, bo góc)
 * @param {string} [imgClassName] Class thêm riêng cho `<img>`
 * @param {string} [textClassName] Cỡ chữ của chữ viết tắt
 * @param {string} [roundedClass] Bo góc áp cho cả ảnh và khối chữ (mặc định `rounded-lg`)
 */
const ImageThumb = ({
  src,
  name = "",
  alt,
  title,
  className = "",
  imgClassName = "",
  textClassName = "text-sm",
  roundedClass = "rounded-lg",
  loading = "lazy",
}) => {
  const url = assetUrl(src);
  // Lưu chính URL bị lỗi: đổi ảnh mới là tự thử tải lại, không cần effect.
  const [failedUrl, setFailedUrl] = useState(null);
  const showImage = url && failedUrl !== url;

  if (showImage) {
    return (
      <img
        src={url}
        alt={alt ?? name}
        title={title ?? name}
        loading={loading}
        onError={() => setFailedUrl(url)}
        className={`${roundedClass} ${className} ${imgClassName}`.trim()}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={name ? `Chưa có hình: ${name}` : "Chưa có hình"}
      title={title ?? name}
      className={`inline-flex select-none items-center justify-center overflow-hidden font-bold uppercase leading-none text-white ${roundedClass} ${colorFromName(name)} ${className} ${textClassName}`.trim()}
    >
      {initialsOf(name)}
    </span>
  );
};

export default ImageThumb;
