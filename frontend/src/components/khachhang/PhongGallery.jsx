// src/components/khachhang/PhongGallery.jsx
import { useState } from "react";
import { assetUrl } from "../../config/assets";

/**
 * Thư viện ảnh phòng cho trang chi tiết công khai.
 * Component chỉ nhận props, không gọi API (FE-CP-01).
 */
const PhongGallery = ({ anhPhong = [], ten = "Phòng" }) => {
  const [dangChon, setDangChon] = useState(0);

  if (!anhPhong.length) {
    return (
      <div className="flex aspect-[16/10] w-full items-center justify-center rounded-2xl border border-dashed border-outline-variant bg-surface-container-low">
        <div className="text-center text-on-surface-variant">
          <span className="material-symbols-outlined text-4xl">image</span>
          <p className="mt-1 text-sm">Phòng chưa có ảnh</p>
        </div>
      </div>
    );
  }

  const viTri = Math.min(dangChon, anhPhong.length - 1);
  const anh = anhPhong[viTri];

  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-high">
        <img
          src={assetUrl(anh.link)}
          alt={anh.mota || ten}
          loading="lazy"
          className="aspect-[16/10] w-full object-cover"
        />
      </div>

      {anhPhong.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {anhPhong.map((item, index) => (
            <button
              key={item.haphong_ma || item.link}
              type="button"
              onClick={() => setDangChon(index)}
              aria-label={`Xem ảnh ${index + 1}`}
              aria-pressed={index === viTri}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                index === viTri
                  ? "border-primary"
                  : "border-transparent hover:border-outline-variant"
              }`}
            >
              <img
                src={assetUrl(item.link)}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default PhongGallery;
