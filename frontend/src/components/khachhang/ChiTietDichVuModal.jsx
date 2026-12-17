// src/components/khachhang/ChiTietDichVuModal.jsx
import { useEffect, useId, useRef, useState } from "react";
import { assetUrl } from "../../config/assets";
import { formatVnd } from "../hotel/phong/phongShared";
import {
  chuanHoaSoLuong,
  giaHopLe,
  khoaDichVu,
  moTaGioPhucVu,
  nhanNgayNgan,
  tinhTrangNgayDichVu,
  tongTienDichVuTheoNgay,
} from "./datPhong";

/** Một dòng thông tin: icon + nhãn + giá trị. */
const Dong = ({ icon, nhan, children }) => (
  <div className="flex items-start gap-2 border-b border-outline-variant/40 py-2 last:border-0">
    <span className="material-symbols-outlined mt-0.5 text-[18px] text-outline" aria-hidden="true">
      {icon}
    </span>
    <div className="min-w-0 flex-1">
      <dt className="text-[11px] uppercase tracking-wide text-outline">{nhan}</dt>
      <dd className="break-words text-sm text-on-surface">{children}</dd>
    </div>
  </div>
);

/**
 * Popup xem **toàn bộ** thông tin một dịch vụ của khu (UC-KH-DATPHONG-01 §5).
 *
 * - Mở bằng cách bấm **tên dịch vụ** trên thẻ ở khối “Dịch vụ chọn thêm”.
 * - Chỉ đọc dữ liệu đã có trong response chi tiết phòng (`dichVu`), không gọi API.
 * - Ảnh: hiện **tất cả** ảnh của dịch vụ (`anh_list`, ảnh chính đứng đầu) — khung lớn 16:10
 *   + dải ảnh nhỏ; mọi khung đều `object-contain` để giữ đúng tỉ lệ gốc. Chỉ có ảnh chính
 *   (`anh_chinh`) thì dải ảnh nhỏ ẩn đi.
 * - Tồn theo ngày (UC-KH-DATPHONG-02): bảng 7 ngày đầu của cửa sổ đang xem, ngày đã chọn có
 *   nhãn `×N`; ngày hết chỗ/hết giờ có nhãn đỏ.
 * - Đóng bằng nút ✕, phím `Esc` hoặc bấm lớp phủ; khoá cuộn nền khi mở.
 * - Chân popup hiện tạm tính của **cả dịch vụ** (mọi ngày đã chọn) + nút chọn nhanh ngày còn
 *   chỗ đầu tiên / **Bỏ chọn** toàn bộ / **Xong**.
 */
const ChiTietDichVuModal = ({
  dichVu = null,
  khu = null,
  soLuongTheoNgay = {},
  /** Tập ngày khách **đã chọn khung giờ phòng** (L5/L6) — chỉ ngày trong tập mới thêm suất. */
  ngayDaChon,
  onDong,
  onDoiChon,
}) => {
  const idTieuDe = useId();
  const nutDong = useRef(null);
  const [dangXem, setDangXem] = useState({ ma: "", chiSo: 0 });

  useEffect(() => {
    if (!dichVu) return undefined;

    const onKey = (event) => {
      if (event.key === "Escape") onDong?.();
    };
    window.addEventListener("keydown", onKey);

    // Khoá cuộn nền để bánh xe không đẩy trang phía sau.
    const cuonTruoc = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    nutDong.current?.focus();

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = cuonTruoc;
    };
  }, [dichVu, onDong]);

  if (!dichVu) return null;

  const gia = giaHopLe(dichVu.gia);
  const gioPhucVu = moTaGioPhucVu(dichVu.gio_bat_dau, dichVu.gio_ket_thuc);
  const soLuot = Number(dichVu.soluot_toi_da) || 0;

  // Tồn theo ngày (UC-KH-DATPHONG-02): bảng 7 ngày đầu của cửa sổ + lựa chọn hiện tại.
  const dsNgay = Array.isArray(dichVu.ton_theo_ngay) ? dichVu.ton_theo_ngay : [];
  const chonTheoNgay = dsNgay
    .map((row) => ({
      ngay: row.ngay,
      soLuong: chuanHoaSoLuong(soLuongTheoNgay?.[khoaDichVu(dichVu.dvks_ma, row.ngay)]),
    }))
    .filter((row) => row.soLuong > 0);
  const daChonTatCa = tongTienDichVuTheoNgay([dichVu], soLuongTheoNgay);
  const dangChon = daChonTatCa.soSuat > 0 && gia !== null;
  const coPhong = (ngay) =>
    typeof ngayDaChon?.has === "function" ? ngayDaChon.has(ngay) : true;
  // Ngày gợi ý cho nút chọn nhanh: ngày đầu tiên **có phòng đã chọn**, còn chỗ và chưa chọn.
  const ngayGoiY = dsNgay.find(
    (row) =>
      coPhong(row.ngay) &&
      tinhTrangNgayDichVu(dichVu, row.ngay).chonDuoc &&
      !chonTheoNgay.some((chon) => chon.ngay === row.ngay)
  );

  // Ảnh chính luôn có mặt; `anh_list` là toàn bộ ảnh (API mới). Thiếu `anh_list` thì lùi
  // về đúng ảnh chính để popup không vỡ với response cũ.
  const dsAnh = Array.isArray(dichVu.anh_list)
    ? dichVu.anh_list.filter((item) => item && item.link)
    : [];
  if (!dsAnh.length && dichVu.anh_chinh) {
    dsAnh.push({ link: dichVu.anh_chinh, mota: "", anhchinh: true });
  }

  const tongAnh = dsAnh.length;
  // Lựa chọn ảnh gắn với `dvks_ma`: mở dịch vụ khác là tự quay về ảnh đầu, không cần effect.
  const chiSoAnh = dangXem.ma === dichVu.dvks_ma ? dangXem.chiSo : 0;
  const viTriAnh = tongAnh ? Math.min(chiSoAnh, tongAnh - 1) : 0;
  const anhDangXem = tongAnh ? dsAnh[viTriAnh] : null;
  const icon = assetUrl(dichVu.dmdvks_icon);

  const chonAnh = (viTri) => {
    if (tongAnh < 2) return;
    setDangXem({ ma: dichVu.dvks_ma, chiSo: (viTri + tongAnh) % tongAnh });
  };

  const onKeyDown = (event) => {
    if (tongAnh < 2) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      chonAnh(viTriAnh - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      chonAnh(viTriAnh + 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center sm:p-4">
      <div
        className="absolute inset-0 bg-[#0F172A]/50 backdrop-blur-[2px]"
        onClick={onDong}
        aria-hidden="true"
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTieuDe}
        onKeyDown={onKeyDown}
        className="relative flex max-h-[80dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest shadow-2xl sm:max-w-[min(80%,36rem)] sm:rounded-3xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-outline-variant/60 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wide text-outline">Chi tiết dịch vụ</p>
            <h3 id={idTieuDe} className="break-words text-lg font-semibold text-on-surface">
              {dichVu.dvks_ten}
            </h3>
          </div>

          <button
            ref={nutDong}
            type="button"
            onClick={onDong}
            aria-label="Đóng chi tiết dịch vụ"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-outline-variant/60 text-on-surface-variant transition hover:bg-surface-container-low focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </header>

        <div className="min-h-0 flex-auto space-y-3 overflow-y-auto px-4 py-3 sm:px-5 sm:py-4">
          <div className="space-y-2">
            <div className="relative overflow-hidden rounded-2xl border border-outline-variant/70 bg-gradient-to-br from-surface-container-low to-surface-container">
              <div className="flex aspect-[16/10] w-full items-center justify-center">
                {anhDangXem ? (
                  <img
                    key={anhDangXem.link}
                    src={assetUrl(anhDangXem.link)}
                    alt={`${dichVu.dvks_ten} - ảnh ${viTriAnh + 1}`}
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                ) : icon ? (
                  <img
                    src={icon}
                    alt={dichVu.dvks_ten}
                    loading="lazy"
                    className="h-full w-full object-contain p-6"
                  />
                ) : (
                  <span className="flex flex-col items-center gap-1 text-outline">
                    <span className="material-symbols-outlined text-[32px]">room_service</span>
                    <span className="text-xs">Chưa có ảnh dịch vụ</span>
                  </span>
                )}
              </div>

              {tongAnh > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => chonAnh(viTriAnh - 1)}
                    aria-label="Ảnh trước"
                    className="absolute left-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                  >
                    <span className="material-symbols-outlined text-[22px]">chevron_left</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => chonAnh(viTriAnh + 1)}
                    aria-label="Ảnh kế tiếp"
                    className="absolute right-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                  >
                    <span className="material-symbols-outlined text-[22px]">chevron_right</span>
                  </button>
                  <span
                    aria-live="polite"
                    className="absolute bottom-2 right-2 z-10 rounded-full bg-black/45 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm"
                  >
                    {viTriAnh + 1} / {tongAnh}
                  </span>
                </>
              )}
            </div>

            {anhDangXem?.mota && (
              <p className="break-words text-xs text-on-surface-variant">{anhDangXem.mota}</p>
            )}

            {tongAnh > 1 && (
              <>
                <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
                  {dsAnh.map((item, index) => (
                    <button
                      key={`${item.link}-${index}`}
                      type="button"
                      onClick={() => chonAnh(index)}
                      aria-label={`Xem ảnh ${index + 1}`}
                      aria-pressed={index === viTriAnh}
                      className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border bg-surface-container-low transition ${
                        index === viTriAnh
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
                <p className="text-xs text-outline">
                  {tongAnh} ảnh · bấm ảnh nhỏ hoặc dùng phím ← → để xem
                </p>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {dichVu.dmdvks_ten && (
              <span className="rounded-full bg-surface-container px-2.5 py-1 text-xs font-medium text-on-surface-variant">
                {dichVu.dmdvks_ten}
              </span>
            )}
            {khu?.khu_ten && (
              <span className="rounded-full bg-surface-container-low px-2.5 py-1 text-xs text-on-surface-variant">
                Khu {khu.khu_ten}
              </span>
            )}
            {dangChon && (
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                Đang chọn {daChonTatCa.soSuat} suất · {chonTheoNgay.length} ngày
              </span>
            )}
          </div>

          <div>
            <h4 className="text-sm font-semibold text-on-surface">Mô tả</h4>
            <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-on-surface-variant">
              {dichVu.dvks_mota?.trim() || "Khách sạn chưa cập nhật mô tả cho dịch vụ này."}
            </p>
          </div>

          <dl className="rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-3">
            <Dong icon="schedule" nhan="Giờ phục vụ">
              {gioPhucVu || "Chưa cập nhật"}
            </Dong>
            <Dong icon="groups" nhan="Số lượt phục vụ tối đa">
              {soLuot > 0 ? `${formatVnd(soLuot)} suất/ngày` : "Không giới hạn"}
            </Dong>
            <Dong icon="location_on" nhan="Khu phục vụ">
              {khu?.khu_ten || "Chưa xác định"}
            </Dong>
            <Dong icon="sell" nhan="Giá khách trả">
              <span className={gia === null ? "text-outline" : "font-semibold text-primary"}>
                {gia === null ? "Chưa có giá" : `${formatVnd(gia)} đ`}
              </span>
            </Dong>
          </dl>

          {dsNgay.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-on-surface">
                Tồn {Math.min(7, dsNgay.length)} ngày tới
              </h4>
              <ul className="mt-1 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:thin]">
                {dsNgay.slice(0, 7).map((row) => {
                  const trang = tinhTrangNgayDichVu(dichVu, row.ngay);
                  const soChon = chonTheoNgay.find((chon) => chon.ngay === row.ngay);
                  const thieuPhong = !coPhong(row.ngay);

                  return (
                    <li
                      key={row.ngay}
                      className={`shrink-0 rounded-lg border px-2 py-1 text-center ${
                        thieuPhong
                          ? "border-outline-variant/60 bg-surface-container-low"
                          : trang.chonDuoc
                            ? "border-outline-variant/60 bg-surface-container-lowest"
                            : "border-error/40 bg-error/5"
                      }`}
                    >
                      <span className="block text-[11px] text-outline">
                        {nhanNgayNgan(row.ngay)}
                      </span>
                      <span
                        className={`block text-[11px] font-medium ${
                          thieuPhong
                            ? "text-outline"
                            : trang.chonDuoc
                              ? "text-on-surface"
                              : "text-error"
                        }`}
                      >
                        {thieuPhong ? "Chưa chọn phòng" : trang.nhan}
                      </span>
                      {soChon && (
                        <span className="block text-[11px] font-semibold text-primary">
                          ×{soChon.soLuong}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <p className="text-xs text-on-surface-variant">
            Chọn dịch vụ theo từng ngày: ngày còn chỗ mới thêm được suất; giá nhân theo số suất,
            đã gồm phí sàn, chưa gồm phụ thu và giảm giá.
          </p>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/60 bg-surface-container-low px-4 py-3 sm:px-5">
          <p className="text-sm text-on-surface-variant">
            Tạm tính dịch vụ{" "}
            <span className="text-base font-bold text-primary">
              {gia === null ? "—" : `${formatVnd(daChonTatCa.tong)} đ`}
            </span>
            {dangChon && (
              <span className="ml-1 text-xs text-on-surface-variant">
                · {daChonTatCa.soSuat} suất / {chonTheoNgay.length} ngày
              </span>
            )}
          </p>

          <div className="flex items-center gap-2">
            {dangChon && (
              <button
                type="button"
                onClick={() =>
                  chonTheoNgay.forEach((row) => onDoiChon?.(dichVu.dvks_ma, row.ngay, 0))
                }
                className="rounded-lg border border-outline-variant px-3 py-2 text-sm font-medium text-on-surface transition hover:bg-surface-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Bỏ chọn
              </button>
            )}

            {dangChon ? (
              <button
                type="button"
                onClick={onDong}
                className="min-h-[2.5rem] rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                Xong
              </button>
            ) : (
              <button
                type="button"
                onClick={() => ngayGoiY && onDoiChon?.(dichVu.dvks_ma, ngayGoiY.ngay, 1)}
                disabled={gia === null || !ngayGoiY}
                className="min-h-[2.5rem] rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {gia === null
                  ? "Chưa có giá"
                  : ngayGoiY
                    ? "Chọn ngày còn chỗ"
                    : dsNgay.some((row) => coPhong(row.ngay))
                      ? "Hết chỗ"
                      : "Chọn phòng trước"}
              </button>
            )}
          </div>
        </footer>
      </section>
    </div>
  );
};

export default ChiTietDichVuModal;
