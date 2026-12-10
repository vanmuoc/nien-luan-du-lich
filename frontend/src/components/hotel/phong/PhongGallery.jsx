import { useState, useEffect } from "react";

const PhongGallery = ({ images, emptyTitle, emptyHint, isCompact = false }) => {
  const [idx, setIdx] = useState(0);
  const n = images.length;

  useEffect(() => {
    if (idx >= n) setIdx(0);
  }, [n, idx]);

  // ✅ FIX: Nếu isCompact = true (dùng cho Admin), chiều cao sẽ nhỏ hơn
  const heightClass = isCompact
    ? "h-[250px] sm:h-[350px] lg:h-[400px]"
    : "h-[380px] sm:h-[520px] lg:h-[620px]";

  if (n === 0) {
    return (
      <div
        className={`flex ${heightClass} flex-col items-center justify-center rounded-sm bg-blue-50 text-center`}
      >
        <span className="material-symbols-outlined mb-2 text-[44px] text-blue-500/60">
          photo_library
        </span>
        <p className="font-semibold text-slate-700">
          {emptyTitle || "Chưa có ảnh phòng"}
        </p>
        <p className="mt-1 max-w-sm px-4 text-sm text-slate-500">
          {emptyHint || "Ảnh phòng được lấy từ ảnh của các tiện nghi bên dưới."}
        </p>
      </div>
    );
  }

  const cur = idx % n;
  const prev = (cur - 1 + n) % n;
  const next = (cur + 1) % n;
  const go = (i) => setIdx((i + n) % n);
  const active = images[cur];

  return (
    <div className="relative select-none">
      <div className={`flex ${heightClass} gap-2 overflow-hidden bg-white`}>
        {n > 1 && (
          <button
            type="button"
            onClick={() => go(cur - 1)}
            aria-label="Ảnh trước"
            className="relative w-[7%] shrink-0 overflow-hidden"
          >
            <img
              src={images[prev].src}
              alt=""
              className="h-full w-full object-cover object-right opacity-70"
            />
            <span className="material-symbols-outlined absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow">
              chevron_left
            </span>
          </button>
        )}

        <div className="relative min-w-0 flex-1 overflow-hidden bg-slate-100">
          <img
            key={active.key ?? cur}
            src={active.src}
            alt={active.alt || "Ảnh phòng"}
            className="h-full w-full object-cover"
          />
          {active.caption && (
            <span className="absolute left-3 top-3 rounded-full bg-black/45 px-3 py-1 text-xs font-medium text-white">
              {active.caption}
            </span>
          )}
        </div>

        {n > 1 && (
          <button
            type="button"
            onClick={() => go(cur + 1)}
            aria-label="Ảnh sau"
            className="relative w-[7%] shrink-0 overflow-hidden"
          >
            <img
              src={images[next].src}
              alt=""
              className="h-full w-full object-cover object-left opacity-70"
            />
            <span className="material-symbols-outlined absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow">
              chevron_right
            </span>
          </button>
        )}
      </div>

      {n > 1 && (
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2">
          {n <= 10 ? (
            images.map((img, i) => (
              <button
                key={img.key ?? i}
                type="button"
                onClick={() => setIdx(i)}
                className={`h-2 w-2 rounded-full transition ${
                  i === cur ? "bg-white" : "bg-white/50 hover:bg-white/80"
                }`}
              />
            ))
          ) : (
            <span className="rounded-full bg-black/45 px-3 py-0.5 text-xs text-white">
              {cur + 1} / {n}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default PhongGallery;
