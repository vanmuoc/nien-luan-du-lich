// frontend/src/components/common/ImageUpload.jsx
import { useState, useRef } from "react";
import { assetUrl } from "../../config/assets";
import ImageThumb from "./ImageThumb";

const ImageUpload = ({
  onFileSelect,
  currentImage = null,
  label = "Hình ảnh",
  hint = "SVG, PNG hoặc WEBP (Tối đa 2MB, tỷ lệ 1:1)",
  name = "",
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [failedSrc, setFailedSrc] = useState(null);
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  // Suy ra từ prop (không đồng bộ state trong effect); ảnh lỗi ⇒ ẩn để hiện chữ viết tắt
  const previewSrc = assetUrl(currentImage);
  const preview = previewSrc && previewSrc !== failedSrc ? previewSrc : null;

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = (file) => {
    if (file) {
      if (!file.type.startsWith("image/")) {
        setError("Vui lòng chọn file ảnh!");
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        setError("Kích thước ảnh quá lớn. Vui lòng chọn ảnh dưới 2MB!");
        return;
      }

      setError("");
      // Gửi file ra component cha
      onFileSelect(file);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const onButtonClick = () => {
    inputRef.current.click();
  };

  return (
    <div className="space-y-1.5 w-full">
      <label className="block text-label-md font-label-md text-on-surface">
        {label}
      </label>

      <div
        className={`relative border-2 border-dashed rounded-xl p-4 flex items-center gap-5 transition-colors cursor-pointer ${
          dragActive
            ? "border-primary bg-primary/5"
            : "border-outline-variant hover:border-primary-container bg-surface-container-low/40"
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={onButtonClick}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleChange}
          className="hidden"
        />

        {/* Khung hiển thị ảnh xem trước (chưa có ảnh ⇒ chữ viết tắt của tên) */}
        <div className="w-16 h-16 rounded-lg bg-white border border-outline-variant p-1 shrink-0 flex items-center justify-center overflow-hidden">
          {preview ? (
            <img
              src={preview}
              alt="Preview"
              className="w-full h-full object-contain"
              onError={() => setFailedSrc(preview)} // Ảnh lỗi ⇒ hiện chữ viết tắt
            />
          ) : name ? (
            <ImageThumb
              name={name}
              className="w-full h-full"
              textClassName="text-lg"
            />
          ) : (
            <span className="material-symbols-outlined text-outline text-2xl">
              image
            </span>
          )}
        </div>

        {/* Nội dung text */}
        <div className="flex-1">
          <p className="text-body-sm font-body-sm text-on-surface">
            Kéo thả {label.toLowerCase()} vào đây hoặc{" "}
            <span className="text-primary font-semibold underline hover:text-primary-container">
              tải từ máy
            </span>
          </p>
          <p className="text-label-sm font-label-sm text-outline mt-1">
            {hint}
          </p>
        </div>
      </div>

      {error && (
        <p className="text-label-sm font-label-sm text-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

export default ImageUpload;
