// src/components/danhgia/ChonAnhDanhGia.jsx
import { useEffect, useRef } from 'react';

/**
 * Chọn ảnh cho **một** mục đánh giá trước khi gửi (UC-KH-DANHGIA-01, DG-12).
 *
 * Chỉ nhận props, không gọi API (FE-CP-01): cha giữ mảng `{ file, preview }` và tự gửi
 * multipart sau khi nhận xét đã được tạo. Tối đa 5 ảnh, mỗi ảnh ≤ 5MB jpeg/png/webp.
 *
 * @param {{anh?:Array<{file:File, preview:string}>, onDoi:(next:Array)=>void,
 *          toiDa?:number, disabled?:boolean, nhan?:string}} props
 */
const ChonAnhDanhGia = ({ anh = [], onDoi, toiDa = 5, disabled = false }) => {
  const inputRef = useRef(null);
  // Giữ bản mới nhất để thu hồi object URL khi unmount (cha reset `nhap` sau khi gửi).
  const moiNhat = useRef(anh);
  useEffect(() => {
    moiNhat.current = anh;
  }, [anh]);

  useEffect(
    () => () => {
      moiNhat.current.forEach((item) => URL.revokeObjectURL(item.preview));
    },
    []
  );

  const chonTep = (event) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = '';
    if (!picked.length) return;

    const conLai = Math.max(0, toiDa - anh.length);
    const nhanThem = picked.slice(0, conLai).map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    if (!nhanThem.length) return;
    onDoi([...anh, ...nhanThem]);
  };

  const xoaAnh = (index) => {
    URL.revokeObjectURL(anh[index].preview);
    onDoi(anh.filter((_, viTri) => viTri !== index));
  };

  const dayDu = anh.length >= toiDa;

  return (
    <div className="mt-1 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled || dayDu}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-outline-variant px-3 text-sm font-medium text-on-surface transition hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-9"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add_photo_alternate
          </span>
          {anh.length ? `Thêm ảnh (${anh.length}/${toiDa})` : `Chọn ảnh (tối đa ${toiDa})`}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          disabled={disabled}
          onChange={chonTep}
        />
        <span className="text-xs text-on-surface-variant">
          jpeg/png/webp, tối đa 5MB mỗi ảnh; không bắt buộc
        </span>
      </div>

      {anh.length ? (
        <ul className="flex flex-wrap gap-2">
          {anh.map((item, index) => (
            <li key={item.preview} className="relative">
              <img
                src={item.preview}
                alt={`Ảnh ${index + 1} sẽ gửi`}
                className="h-16 w-16 rounded-lg border border-outline-variant/60 object-cover sm:h-20 sm:w-20"
              />
              <button
                type="button"
                onClick={() => xoaAnh(index)}
                disabled={disabled}
                aria-label={`Bỏ ảnh ${index + 1}`}
                className="absolute -right-1.5 -top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-error text-on-error shadow disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  close
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
};

export default ChonAnhDanhGia;
