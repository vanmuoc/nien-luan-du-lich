// src/components/khachhang/PhongGallery.jsx
import { useCallback, useEffect, useRef, useState } from "react";
import { assetUrl } from "../../config/assets";

/** Thời gian tự chuyển ảnh (ms) — UC-KH-PHONG-01 §5. */
const THOI_GIAN_TU_CHUYEN = 4000;

/**
 * Thư viện ảnh phòng cho trang chi tiết công khai.
 *
 * - Ảnh lớn 16:10, chuyển mượt (fade 500ms); tự chuyển sau `THOI_GIAN_TU_CHUYEN`
 *   (mặc định 4 giây), dừng khi tab bị ẩn để không "nhảy" ảnh khi quay lại.
 * - Nút ◀ ▶ + dải ảnh nhỏ; bấm ảnh nhỏ hoặc nút thì đặt lại đồng hồ 4 giây.
 * - Nút tạm dừng/tiếp tục tự chuyển (có nhãn cho trình đọc màn hình).
 * - Ảnh lớn bấm mở ảnh gốc ở tab mới.
 * - `anhPhong` là **thư viện đã gộp** (ảnh phòng + ảnh tiện nghi, xem `ChiTietPhong`); ảnh của
 *   tiện nghi mang `nhan` riêng để nhãn góc trên phải ghi đúng nguồn.
 * - Đang xem ảnh của một tiện nghi: `nhanDangXem` + `onXemTatCa` dựng thanh nhãn “Ảnh tiện nghi:
 *   …” kèm nút **“Xem tất cả ảnh phòng”** ngay trên khung ảnh (chốt 15/12/2026).
 *
 * Component chỉ nhận props, không gọi API (FE-CP-01).
 */
const PhongGallery = ({
  anhPhong = [],
  ten = "Phòng",
  nhanDangXem = "",
  onXemTatCa = null,
}) => {
  const [dangChon, setDangChon] = useState(0);
  const [tuDong, setTuDong] = useState(true);
  // Mỗi lần người dùng tự chọn ảnh thì tăng số này để đồng hồ 4 giây đếm lại từ đầu.
  const [lanChon, setLanChon] = useState(0);

  const daiAnhRef = useRef(null);
  const oAnhRef = useRef([]);

  const tongSo = anhPhong.length;
  const viTri = tongSo ? Math.min(dangChon, tongSo - 1) : 0;
  const anh = tongSo ? anhPhong[viTri] : null;

  const chonAnh = useCallback((index) => {
    setDangChon(index);
    setLanChon((value) => value + 1);
  }, []);

  const truoc = useCallback(() => {
    if (tongSo < 2) return;
    setDangChon((value) => (value - 1 + tongSo) % tongSo);
    setLanChon((value) => value + 1);
  }, [tongSo]);

  const sau = useCallback(() => {
    if (tongSo < 2) return;
    setDangChon((value) => (value + 1) % tongSo);
    setLanChon((value) => value + 1);
  }, [tongSo]);

  // Tự chuyển ảnh: chỉ chạy khi bật, có ≥ 2 ảnh và tab đang hiển thị.
  useEffect(() => {
    if (!tuDong || tongSo < 2) return undefined;

    const id = setInterval(() => {
      if (document.hidden) return;
      setDangChon((value) => (value + 1) % tongSo);
    }, THOI_GIAN_TU_CHUYEN);

    return () => clearInterval(id);
  }, [tuDong, tongSo, lanChon]);

  // Cuộn dải ảnh nhỏ để ảnh đang xem luôn nằm giữa (chỉ cuộn ngang, không kéo trang).
  useEffect(() => {
    const dai = daiAnhRef.current;
    const o = oAnhRef.current[viTri];
    if (!dai || !o) return;

    const dich = o.offsetLeft - dai.clientWidth / 2 + o.clientWidth / 2;
    dai.scrollTo({ left: Math.max(0, dich), behavior: "smooth" });
  }, [viTri]);

  if (!tongSo) {
    return (
      <div className="flex aspect-[16/10] w-full items-center justify-center rounded-2xl border border-dashed border-outline-variant bg-surface-container-low">
        <div className="text-center text-on-surface-variant">
          <span className="material-symbols-outlined text-4xl">image</span>
          <p className="mt-1 text-sm">Phòng chưa có ảnh</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="space-y-3"
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          truoc();
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          sau();
        }
      }}
    >
      {/* Đang lọc theo tiện nghi: nói rõ đang xem ảnh của tiện nghi nào + đường quay lại. */}
      {(nhanDangXem || onXemTatCa) && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-primary/30 bg-primary/5 px-3 py-2">
          <span className="material-symbols-outlined shrink-0 text-[18px] text-primary" aria-hidden="true">
            photo_library
          </span>
          <p className="min-w-0 flex-1 truncate text-sm font-medium text-on-surface">{nhanDangXem}</p>
          {onXemTatCa && (
            <button
              type="button"
              onClick={onXemTatCa}
              className="shrink-0 rounded-lg border border-primary/40 px-3 py-1 text-xs font-semibold text-primary transition hover:bg-primary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              Xem tất cả ảnh phòng
            </button>
          )}
        </div>
      )}

      {/* Khung ảnh: khung ngoài bo tròn, viền `outline-variant` + nền chuyển sắc rất nhẹ (mat) và
          bóng mờ; ảnh dùng `object-contain` nên **luôn đúng tỉ lệ gốc**, phần thừa nằm trong mat
          (không phải mảng xám đậm như trước). Khung cố định 16:10 nên tự chuyển ảnh không nhảy trang. */}
      <div className="group relative overflow-hidden rounded-3xl border border-outline-variant/70 bg-gradient-to-br from-surface-container-low to-surface-container p-2 shadow-sm sm:p-3">
        <a
          href={assetUrl(anh.link)}
          target="_blank"
          rel="noopener noreferrer"
          title="Mở ảnh gốc ở tab mới"
          className="relative block aspect-[16/10] w-full"
        >
          {anhPhong.map((item, index) => (
            <img
              key={item.haphong_ma || item.link || index}
              src={assetUrl(item.link)}
              alt={item.nhan ? `${item.nhan} - ảnh ${index + 1}` : `${ten} - ảnh ${index + 1}`}
              loading={index === 0 ? "eager" : "lazy"}
              className={`absolute inset-0 h-full w-full rounded-xl object-contain transition-opacity duration-500 ${
                index === viTri ? "opacity-100" : "opacity-0"
              }`}
            />
          ))}

          {anh.mota && (
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pb-12 pt-10 text-sm text-white sm:pb-14">
              {anh.mota}
            </span>
          )}
        </a>

        {tongSo > 1 && (
          <>
            <button
              type="button"
              onClick={truoc}
              aria-label="Ảnh trước"
              className="absolute left-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 sm:left-3 sm:h-11 sm:w-11"
            >
              <span className="material-symbols-outlined text-[22px]">chevron_left</span>
            </button>
            <button
              type="button"
              onClick={sau}
              aria-label="Ảnh kế tiếp"
              className="absolute right-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 sm:right-3 sm:h-11 sm:w-11"
            >
              <span className="material-symbols-outlined text-[22px]">chevron_right</span>
            </button>

            <div className="pointer-events-none absolute inset-x-0 top-0 z-0 flex items-start justify-between p-3">
              <span className="rounded-full bg-black/45 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                {viTri + 1} / {tongSo}
              </span>
              <span className="rounded-full bg-black/45 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                {anh.nhan || (anh.anhchinh ? "Ảnh chính" : "Ảnh phòng")}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setTuDong((value) => !value)}
              aria-label={tuDong ? "Tạm dừng tự chuyển ảnh" : "Tiếp tục tự chuyển ảnh"}
              title={tuDong ? "Tạm dừng tự chuyển ảnh" : "Tiếp tục tự chuyển ảnh"}
              className="absolute bottom-2 left-2 z-10 flex h-9 items-center gap-1 rounded-full bg-black/45 px-3 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-black/65 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <span className="material-symbols-outlined text-[18px]">
                {tuDong ? "pause" : "play_arrow"}
              </span>
              {tuDong ? "Tạm dừng" : "Tự chuyển"}
            </button>

            {/* Chấm chỉ vị trí — bấm để nhảy nhanh, ẩn trên màn hẹp cho gọn */}
            <div className="absolute bottom-2 left-1/2 z-10 hidden -translate-x-1/2 gap-1.5 sm:flex">
              {anhPhong.map((item, index) => (
                <button
                  key={`cham-${item.haphong_ma || item.link || index}`}
                  type="button"
                  onClick={() => chonAnh(index)}
                  aria-label={`Xem ảnh ${index + 1}`}
                  aria-pressed={index === viTri}
                  className={`h-2 rounded-full transition-all ${
                    index === viTri ? "w-6 bg-white" : "w-2 bg-white/60 hover:bg-white/85"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {tongSo > 1 && (
        <div
          ref={daiAnhRef}
          className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]"
        >
          {anhPhong.map((item, index) => (
            <button
              key={item.haphong_ma || item.link || index}
              ref={(el) => {
                oAnhRef.current[index] = el;
              }}
              type="button"
              onClick={() => chonAnh(index)}
              aria-label={`Xem ảnh ${index + 1}`}
              aria-pressed={index === viTri}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border bg-surface-container-low transition ${
                index === viTri
                  ? "border-primary ring-2 ring-primary/25"
                  : "border-outline-variant/50 opacity-80 hover:border-primary/40 hover:opacity-100"
              }`}
            >
              <img
                src={assetUrl(item.link)}
                alt=""
                loading="lazy"
                className="h-full w-full object-contain"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default PhongGallery;
