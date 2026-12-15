// src/components/hotel/dichvuks/DichVuKSAnhTamPicker.jsx
import {
  dangerActionClass,
  errorBoxClass,
  fileInputClass,
  mainBadgeClass,
} from './dichVuKSFormShared';

/**
 * Chọn ảnh ngay khi thêm dịch vụ (ảnh chưa có `dvks_ma`).
 * Chỉ nhận props — việc tải lên do hook của trang thực hiện sau khi lưu.
 */
const DichVuKSAnhTamPicker = ({ items, error, onAddFiles, onRemove }) => (
  <section className="space-y-3 rounded-xl border border-outline-variant/60 p-3">
    <div>
      <h3 className="text-label-md font-label-md font-semibold text-on-surface">
        Hình ảnh dịch vụ ({items.length})
      </h3>
      <p className="text-label-sm text-outline">
        Ảnh được tải lên ngay sau khi lưu; ảnh đầu tiên là ảnh chính.
      </p>
    </div>

    {error && <p className={errorBoxClass}>{error}</p>}

    {items.length > 0 && (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((item, index) => (
          <div
            key={item.key}
            className="overflow-hidden rounded-lg border border-outline-variant/60"
          >
            <div className="relative aspect-[4/3] w-full bg-surface-container-low">
              <img
                src={item.url}
                alt={item.file.name}
                loading="lazy"
                className="h-full w-full object-contain"
              />
              {index === 0 && <span className={mainBadgeClass}>Chính</span>}
            </div>
            <div className="flex items-center justify-between gap-1 p-1">
              <span
                className="min-w-0 truncate px-1 text-label-sm text-outline"
                title={item.file.name}
              >
                {item.file.name}
              </span>
              <button
                type="button"
                className={dangerActionClass}
                onClick={() => onRemove(item.key)}
              >
                Bỏ
              </button>
            </div>
          </div>
        ))}
      </div>
    )}

    <label className="block space-y-1.5">
      <span className="block text-label-md font-label-md text-on-surface">Chọn ảnh</span>
      <input
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className={fileInputClass}
        onChange={(event) => {
          onAddFiles(event.target.files);
          // Cho phép chọn lại đúng tệp vừa bỏ.
          event.target.value = '';
        }}
      />
      <span className="block text-label-sm text-outline">
        JPG, PNG hoặc WEBP, tối đa 5MB mỗi ảnh; chọn được nhiều tệp.
      </span>
    </label>
  </section>
);

export default DichVuKSAnhTamPicker;
