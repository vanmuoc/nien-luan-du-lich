// src/components/khachhang/PhongCard.jsx
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { assetUrl } from "../../config/assets";
import { formatVnd } from "../hotel/phong/phongShared";
import { formatDienTich } from "../hotel/phong/phongText";

/** Thời gian chuyển ảnh khi khách đang xem thẻ (ms) — chốt 15/12/2026: 2 giây/ảnh. */
const THOI_GIAN_TU_CHUYEN = 2000;

/**
 * Thẻ một phòng trong danh sách công khai (UC-KH-PHONG-01).
 *
 * Ảnh: thẻ có **toàn bộ ảnh của phòng** (ảnh phòng rồi ảnh tiện nghi, ảnh trùng bỏ — BE trả
 * `anh_list`). Thẻ **không tự chạy** khi khách chưa quan tâm; **rê chuột vào thẻ** (hoặc Tab vào
 * nút chấm) thì thẻ chuyển **2 giây/ảnh**, rời chuột thì **dừng và về ảnh chính**. Có bộ đếm
 * `2/7` + chấm vị trí (bấm chấm để nhảy ảnh), ảnh tiện nghi mang nhãn `Tiện nghi: <tên>`.
 * Máy bật “giảm chuyển động” thì đổi ảnh tức thì (bỏ fade).
 * Chỉ tải ảnh đang xem và ảnh kế/cũ, các ảnh còn lại chờ (trang danh sách có nhiều thẻ).
 *
 * Component chỉ nhận props, không gọi API (FE-CP-01).
 */
const PhongCard = ({ phong }) => {
  const diaDiem = [phong.xa_ten, phong.th_ten].filter(Boolean).join(", ");

  const anhSach = useMemo(() => {
    const daCo = new Set();
    const danhSach = [];

    const them = (link, mota, anhchinh, nhan) => {
      if (typeof link !== "string") return;
      const duongDan = link.trim();
      if (!duongDan || daCo.has(duongDan)) return;
      daCo.add(duongDan);
      danhSach.push({ link: duongDan, mota: mota || null, anhchinh: Boolean(anhchinh), nhan });
    };

    const tuApi = Array.isArray(phong.anh_list) ? phong.anh_list : [];
    if (tuApi.length) {
      tuApi.forEach((anh) => them(anh?.link, anh?.mota, anh?.anhchinh, anh?.nhan));
    } else {
      // API cũ chưa trả `anh_list`: giữ đúng hành vi một ảnh chính.
      them(phong.anh_chinh, null, true, "");
    }

    return danhSach;
  }, [phong.anh_list, phong.anh_chinh]);

  const tongSo = anhSach.length;
  const [viTri, setViTri] = useState(0);
  const [dangXemAnh, setDangXemAnh] = useState(false);
  const [giamChuyenDong] = useState(
    () => typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  // Thư viện đổi (tải lại danh sách, phòng khác ảnh) ⇒ về ảnh đầu. Điều chỉnh ngay trong lượt
  // render theo khuyến nghị của React, không dùng effect (tránh render nối tiếp thừa).
  const khoaThuVien = `${phong.phong_ma || ""}:${tongSo}`;
  const [khoaDaVe, setKhoaDaVe] = useState(khoaThuVien);
  if (khoaDaVe !== khoaThuVien) {
    setKhoaDaVe(khoaThuVien);
    setViTri(0);
  }

  // Chỉ chạy khi khách đang xem thẻ (rê chuột / Tab vào chấm): 2 giây/ảnh. Không tự chạy.
  useEffect(() => {
    if (!dangXemAnh || tongSo < 2) return undefined;

    const id = setInterval(() => {
      if (document.hidden) return;
      setViTri((value) => (value + 1) % tongSo);
    }, THOI_GIAN_TU_CHUYEN);

    return () => clearInterval(id);
  }, [dangXemAnh, tongSo]);

  const batDauXem = () => setDangXemAnh(true);
  const ketThucXem = () => {
    setDangXemAnh(false);
    setViTri(0);
  };

  const viTriHienTai = tongSo ? viTri % tongSo : 0;

  // Ảnh đang xem + ảnh kế + ảnh trước luôn sẵn sàng (ảnh kế tải trước để fade không trống).
  const canTai = (index) =>
    index === viTriHienTai ||
    index === (viTriHienTai + 1) % tongSo ||
    index === (viTriHienTai - 1 + tongSo) % tongSo;

  const anhDangXem = anhSach[viTriHienTai];
  const nhieuAnh = tongSo > 1;

  return (
    <article
      className="group flex flex-col overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest shadow-sm transition hover:border-primary/40 hover:shadow-md"
      onMouseEnter={batDauXem}
      onMouseLeave={ketThucXem}
    >
      <div className="relative bg-surface-container-low">
        <Link
          to={`/phong/${encodeURIComponent(phong.phong_ma)}`}
          className="block"
          tabIndex={-1}
          aria-hidden="true"
        >
          <div className="relative aspect-[16/10] w-full">
            {tongSo ? (
              anhSach.map((anh, index) => (
                <img
                  key={`${anh.link}-${index}`}
                  src={canTai(index) ? assetUrl(anh.link) : undefined}
                  alt={anh.nhan ? `${anh.nhan} - ảnh ${index + 1}` : `${phong.phong_ten} - ảnh ${index + 1}`}
                  loading={index === 0 ? "eager" : "lazy"}
                  className={`absolute inset-0 h-full w-full object-contain ${
                    giamChuyenDong ? "" : "transition-opacity duration-500"
                  } ${index === viTriHienTai ? "opacity-100" : "opacity-0"}`}
                />
              ))
            ) : (
              <div className="flex aspect-[16/10] w-full items-center justify-center text-outline">
                <span className="material-symbols-outlined text-4xl">image</span>
              </div>
            )}
          </div>
        </Link>

        {nhieuAnh && (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-2">
              <span className="rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                {viTriHienTai + 1} / {tongSo}
              </span>
              <span className="max-w-[58%] truncate rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                {anhDangXem?.nhan || (anhDangXem?.anhchinh ? "Ảnh chính" : "Ảnh phòng")}
              </span>
            </div>

            <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center p-2">
              <div
                className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-black/45 px-2 py-1 backdrop-blur-sm [scrollbar-width:none]"
                onFocus={batDauXem}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) ketThucXem();
                }}
              >
                {anhSach.map((anh, index) => (
                  <button
                    key={`cham-${anh.link}-${index}`}
                    type="button"
                    onClick={() => setViTri(index)}
                    aria-label={`Xem ảnh ${index + 1} trên ${tongSo} của ${phong.phong_ten}`}
                    aria-pressed={index === viTriHienTai}
                    className={`h-1.5 shrink-0 rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
                      index === viTriHienTai ? "w-5 bg-white" : "w-1.5 bg-white/60 hover:bg-white/85"
                    }`}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="text-[11px] font-medium uppercase tracking-wide text-primary">
          {phong.lp_ten || phong.dmp_ten || "Phòng"}
        </p>

        <h3 className="line-clamp-2 text-base font-semibold leading-snug text-on-surface">
          <Link to={`/phong/${encodeURIComponent(phong.phong_ma)}`} className="hover:text-primary">
            {phong.phong_ten}
          </Link>
        </h3>

        {/* Tên khách sạn là link sang trang khách sạn (UC-KH-KHACHSAN-01 §6). */}
        <p className="flex items-center gap-1 text-sm text-on-surface-variant">
          <span className="material-symbols-outlined text-[16px]">apartment</span>
          {phong.ks_ma ? (
            <Link
              to={`/khachsan/${encodeURIComponent(phong.ks_ma)}`}
              className="line-clamp-1 hover:text-primary hover:underline"
            >
              {phong.ks_ten}
            </Link>
          ) : (
            <span className="line-clamp-1">{phong.ks_ten}</span>
          )}
        </p>

        {diaDiem && (
          <p className="flex items-center gap-1 text-xs text-outline">
            <span className="material-symbols-outlined text-[16px]">location_on</span>
            <span className="line-clamp-1">{diaDiem}</span>
          </p>
        )}

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-on-surface-variant">
          {phong.phong_succhua ? (
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">group</span>
              {phong.phong_succhua} khách
            </span>
          ) : null}
          {formatDienTich(phong.phong_dientich) && (
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">
                square_foot
              </span>
              {formatDienTich(phong.phong_dientich)}
            </span>
          )}
          {phong.so_khung_gio > 0 && (
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">schedule</span>
              {phong.so_khung_gio} khung giờ
            </span>
          )}
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="min-w-0">
            <p className="text-[11px] text-outline">Giá từ</p>
            {phong.gia_tu ? (
              <p className="truncate text-lg font-bold text-primary">
                {formatVnd(phong.gia_tu)} đ
              </p>
            ) : (
              <p className="truncate text-sm font-medium text-outline">Chưa có giá</p>
            )}
          </div>

          <Link
            to={`/phong/${encodeURIComponent(phong.phong_ma)}`}
            className="shrink-0 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-on-primary transition hover:bg-primary-container"
          >
            Xem chi tiết
          </Link>
        </div>
      </div>
    </article>
  );
};

export default PhongCard;
