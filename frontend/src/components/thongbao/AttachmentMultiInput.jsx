// src/components/thongbao/AttachmentMultiInput.jsx
import { useId, useState } from 'react';
import { formatBytes } from '../../utils/fileSize';

/**
 * Chọn nhiều tệp (ảnh hoặc tài liệu) cho một thông báo.
 * Chỉ kiểm tra loại/kích thước/số lượng ở giao diện; backend kiểm lại.
 *
 * @param {string} props.label
 * @param {string} props.hint
 * @param {string} props.accept thuộc tính accept của input
 * @param {File[]} props.files
 * @param {(files:File[])=>void} props.onChange
 * @param {number} [props.max] số tệp tối đa
 * @param {number} [props.maxSize] dung lượng tối đa mỗi tệp (byte)
 * @param {RegExp} [props.allowedExt] phần mở rộng hợp lệ
 */
const AttachmentMultiInput = ({
  label,
  hint,
  accept,
  files,
  onChange,
  max = 5,
  maxSize = 5 * 1024 * 1024,
  allowedExt = /^\.(jpe?g|png|webp)$/i,
}) => {
  const inputId = useId();
  const [error, setError] = useState('');

  const handleSelect = (event) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = '';
    if (!picked.length) return;

    const invalidType = picked.find((file) => !allowedExt.test(file.name));
    if (invalidType) {
      setError(`Tệp "${invalidType.name}" không đúng định dạng cho phép.`);
      return;
    }

    const tooLarge = picked.find((file) => file.size > maxSize);
    if (tooLarge) {
      setError(`Tệp "${tooLarge.name}" vượt quá ${formatBytes(maxSize)}.`);
      return;
    }

    if (files.length + picked.length > max) {
      setError(`Chỉ được chọn tối đa ${max} tệp.`);
      return;
    }

    const names = new Set(files.map((file) => file.name));
    const duplicates = picked.filter((file) => names.has(file.name));
    if (duplicates.length) {
      setError(`Tệp đã chọn trùng tên: ${duplicates.map((file) => file.name).join(', ')}.`);
      return;
    }

    setError('');
    onChange([...files, ...picked]);
  };

  const removeFile = (name) => {
    setError('');
    onChange(files.filter((file) => file.name !== name));
  };

  return (
    <div className="w-full min-w-0 space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <label htmlFor={inputId} className="text-label-md font-label-md text-on-surface">
          {label}
        </label>
        <span className="text-label-sm font-label-sm text-outline">
          {files.length}/{max}
        </span>
      </div>

      <input
        id={inputId}
        type="file"
        multiple
        accept={accept}
        onChange={handleSelect}
        className="block w-full min-w-0 cursor-pointer rounded-lg border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface-variant file:mr-3 file:min-h-11 file:border-0 file:bg-surface-container-low file:px-3 file:text-label-md file:font-semibold file:text-on-surface hover:file:bg-surface-container"
      />
      <p className="text-label-sm font-label-sm text-outline">{hint}</p>

      {error && (
        <p className="text-label-sm font-label-sm text-error" role="alert">
          {error}
        </p>
      )}

      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((file) => (
            <li
              key={file.name}
              className="flex min-w-0 items-center gap-2 rounded-lg border border-outline-variant/60 bg-surface-container-low/50 px-2.5 py-1.5"
            >
              <span className="material-symbols-outlined shrink-0 text-[18px] text-outline">
                attach_file
              </span>
              <span className="min-w-0 flex-1 truncate text-body-sm" title={file.name}>
                {file.name}
              </span>
              <span className="shrink-0 text-label-sm text-outline">{formatBytes(file.size)}</span>
              <button
                type="button"
                onClick={() => removeFile(file.name)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-error hover:bg-error-container/40"
                aria-label={`Bỏ tệp ${file.name}`}
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AttachmentMultiInput;
