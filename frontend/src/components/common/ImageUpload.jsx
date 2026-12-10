// frontend/src/components/common/ImageUpload.jsx
import { useState, useRef, useEffect } from "react";

const ImageUpload = ({
  onFileSelect,
  currentImage = null,
  label = "Hình ảnh",
  hint = "SVG, PNG hoặc WEBP (Tối đa 2MB, tỷ lệ 1:1)",
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [preview, setPreview] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (currentImage) {
      // Kiểm tra nếu là link web, blob (xem trước), hoặc base64
      if (
        currentImage.startsWith("http") ||
        currentImage.startsWith("blob:") ||
        currentImage.startsWith("data:image")
      ) {
        setPreview(currentImage);
      } else {
        // Nếu là đường dẫn nội bộ từ backend (VD: /uploads/anh.jpg) thì mới ghép domain
        setPreview(
          `http://localhost:8080${currentImage.startsWith("/") ? "" : "/"}${currentImage}`,
        );
      }
    } else {
      setPreview(null);
    }
  }, [currentImage]);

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
        alert("Vui lòng chọn file ảnh!");
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        alert("Kích thước ảnh quá lớn. Vui lòng chọn ảnh dưới 2MB!");
        return;
      }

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

        {/* Khung hiển thị ảnh xem trước */}
        <div className="w-16 h-16 rounded-lg bg-white border border-outline-variant p-1 shrink-0 flex items-center justify-center overflow-hidden">
          {preview ? (
            <img
              src={preview}
              alt="Preview"
              className="w-full h-full object-contain"
              onError={() => setPreview(null)} // Nếu ảnh lỗi thì xóa preview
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
    </div>
  );
};

export default ImageUpload;
