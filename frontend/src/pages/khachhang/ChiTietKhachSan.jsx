// src/pages/khachhang/ChiTietKhachSan.jsx
import { useCallback, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import PhongCard from "../../components/khachhang/PhongCard";
import DichVuKhachSanCard from "../../components/khachhang/DichVuKhachSanCard";
import DichVuKhachSanChiTiet from "../../components/khachhang/DichVuKhachSanChiTiet";
import Pagination from "../../components/common/Pagination";
import DanhSachDanhGia from "../../components/danhgia/DanhSachDanhGia";
import { assetUrl } from "../../config/assets";
import useChiTietKhachSan from "../../hooks/useChiTietKhachSan";
import { usePagedList } from "../../hooks/usePagedList";
import { useDanhGiaCongKhai } from "../../hooks/useDanhGiaCongKhai";
import { phongCongKhaiService } from "../../services/khachhang/congKhaiService";

const TAB_PHONG = "phong";
const TAB_DICH_VU = "dich-vu";

/** Lưới thẻ: tăng số cột theo bề rộng, không đổi cỡ chữ (FE-RSP-04). */
const gridCls =
  "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 3xl:grid-cols-5";

const SO_THE_SKELETON = 8;

const CardSkeleton = () => (
  <div className="animate-pulse overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest">
    <div className="aspect-[16/10] w-full bg-surface-container-low" />
    <div className="space-y-2 p-4">
      <div className="h-3 w-1/3 rounded bg-surface-container-low" />
      <div className="h-4 w-3/4 rounded bg-surface-container-low" />
      <div className="h-3 w-1/2 rounded bg-surface-container-low" />
      <div className="h-6 w-2/5 rounded bg-surface-container-low" />
    </div>
  </div>
);

/** Khung xương khi đang tải hồ sơ khách sạn (FE-LZY-06). */
const TrangSkeleton = () => (
  <div className="flex w-full flex-col gap-6" aria-hidden="true">
    <div className="h-40 w-full animate-pulse rounded-2xl bg-surface-container-low sm:h-56" />
    <div className="space-y-2">
      <div className="h-6 w-2/5 animate-pulse rounded bg-surface-container-low" />
      <div className="h-4 w-3/5 animate-pulse rounded bg-surface-container-low" />
    </div>
    <div className={gridCls}>
      {Array.from({ length: 4 }).map((_, index) => (
        <CardSkeleton key={`ks-skeleton-${index}`} />
      ))}
    </div>
  </div>
);

/** Khối rỗng dùng chung cho hai tab. */
const HopRong = ({ icon, children }) => (
  <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-10 text-center">
    <span className="material-symbols-outlined text-4xl text-outline-variant">{icon}</span>
    <p className="max-w-reading text-sm text-on-surface-variant">{children}</p>
  </div>
);

/** Khối lỗi của một tab, có nút tải lại tại chỗ. */
const KhoiLoi = ({ message, onRetry }) => (
  <div
    role="alert"
    className="flex flex-col items-center gap-2 rounded-2xl border border-outline-variant bg-surface-container-low px-4 py-8 text-center"
  >
    <span className="material-symbols-outlined text-3xl text-outline-variant">error</span>
    <p className="max-w-reading text-sm text-on-surface-variant">{message}</p>
    <button
      type="button"
      onClick={onRetry}
      className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
    >
      Thử lại
    </button>
  </div>
);

/** Chip lọc danh mục (phòng/dịch vụ) — luôn kèm số lượng để khách biết còn gì. */
const Chip = ({ dangChon, onClick, soLuong, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={dangChon}
    className={`inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
      dangChon
        ? "border-primary bg-primary text-on-primary"
        : "border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary/50 hover:text-primary"
    }`}
  >
    <span className="min-w-0 truncate">{children}</span>
    {Number.isFinite(Number(soLuong)) ? (
      <span
        className={`shrink-0 rounded-full px-1.5 text-[11px] font-semibold ${
          dangChon ? "bg-on-primary/20" : "bg-surface-container-low text-on-surface-variant"
        }`}
      >
        {Number(soLuong)}
      </span>
    ) : null}
  </button>
);

/**
 * Trang khách sạn công khai (UC-KH-KHACHSAN-01).
 *
 * - Hồ sơ khách sạn (tên, địa chỉ, điện thoại, đánh giá, bản đồ) + thư viện ảnh giới thiệu
 *   khách sạn tự tải lên (`anh_list`, ảnh chính dùng làm bìa; chưa có ảnh thì bìa là ảnh phòng).
 * - Hai tab, **mỗi tab một lưới phân trang phía server** (`FE-PAG-01`):
 *   tab “Phòng” lọc theo danh mục phòng, tab “Dịch vụ” lọc theo danh mục dịch vụ.
 * - Trạng thái URL: `?tab=&dmp=&dmdvks=&q=&page=&pageSize=`; đổi tab/bộ lọc/từ khoá ⇒ về trang 1.
 *   Tab không hoạt động **không gọi API** (`enabled` của `usePagedList`).
 *
 * Component chỉ đọc dữ liệu từ hook; không gọi API, không chứa quy tắc nghiệp vụ (FE-CP-01).
 */
const ChiTietKhachSan = () => {
  const { ksMa } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data, loading, error, reload } = useChiTietKhachSan(ksMa);
  const danhGia = useDanhGiaCongKhai("khachsan", ksMa);

  const tab = searchParams.get("tab") === TAB_DICH_VU ? TAB_DICH_VU : TAB_PHONG;
  const dmp = searchParams.get("dmp") || "";
  const dmdvks = searchParams.get("dmdvks") || "";
  const q = (searchParams.get("q") || "").trim();

  // Ảnh bìa đang xem: gắn với mã khách sạn để đổi khách sạn là tự về ảnh mặc định.
  const [anhChon, setAnhChon] = useState({ ks: ksMa, link: "" });
  const anhChonHienTai = anhChon.ks === ksMa ? anhChon.link : "";

  const [dichVuDangXem, setDichVuDangXem] = useState(null);

  /**
   * Đổi tab/bộ lọc/từ khoá trên URL. Mọi thay đổi đều đưa về **trang 1** (FE-PAG-05);
   * giá trị rỗng thì xoá khỏi URL cho gọn.
   */
  const doiBoLoc = useCallback(
    (thayDoi) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(thayDoi).forEach(([key, value]) => {
            if (value === null || value === undefined || value === "") next.delete(key);
            else next.set(key, String(value));
          });
          next.set("page", "1");
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const taiPhong = useCallback(
    ({ page, pageSize, q: tuKhoa }) =>
      phongCongKhaiService.getDanhSach({
        ks: ksMa,
        page,
        pageSize,
        ...(dmp ? { dmp } : {}),
        ...(tuKhoa ? { q: tuKhoa } : {}),
      }),
    [ksMa, dmp]
  );

  const taiDichVu = useCallback(
    ({ page, pageSize }) =>
      phongCongKhaiService.getDichVuKhachSan(ksMa, {
        page,
        pageSize,
        ...(dmdvks ? { dmdvks } : {}),
      }),
    [ksMa, dmdvks]
  );

  const phongList = usePagedList(taiPhong, { q, enabled: tab === TAB_PHONG });
  const dichVuList = usePagedList(taiDichVu, { q: "", enabled: tab === TAB_DICH_VU });

  const guiTimKiem = (event) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("q");
    doiBoLoc({ q: typeof value === "string" ? value.trim() : "" });
  };

  const quayLai = (
    <nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1 text-sm text-on-surface-variant">
      <Link to="/phong" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        Danh sách phòng
      </Link>
      <span className="material-symbols-outlined text-[16px]">chevron_right</span>
      <span className="min-w-0 truncate font-medium text-on-surface">
        {data?.khachSan?.ks_ten || "Khách sạn"}
      </span>
    </nav>
  );

  if (loading) {
    return (
      <div className="flex w-full flex-col gap-4">
        {quayLai}
        <TrangSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex w-full flex-col gap-4">
        {quayLai}
        <div
          role="alert"
          className="flex flex-col items-center gap-2 rounded-2xl border border-outline-variant bg-surface-container-low px-4 py-12 text-center"
        >
          <span className="material-symbols-outlined text-4xl text-outline-variant">
            {error.status === 404 ? "search_off" : "error"}
          </span>
          <p className="text-base font-semibold text-on-surface">
            {error.status === 404 ? "Không tìm thấy khách sạn" : "Không tải được thông tin khách sạn"}
          </p>
          <p className="max-w-reading text-sm text-on-surface-variant">
            {error.status === 404
              ? "Khách sạn này không tồn tại hoặc đã ngừng hoạt động."
              : error.message}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {error.status !== 404 && (
              <button
                type="button"
                onClick={reload}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
              >
                Thử lại
              </button>
            )}
            <Link
              to="/phong"
              className="rounded-lg border border-outline-variant px-4 py-2 text-sm font-medium text-on-surface transition hover:bg-surface-container-lowest"
            >
              Về danh sách phòng
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex w-full flex-col gap-4">
        {quayLai}
        <HopRong icon="info">Chưa có dữ liệu khách sạn.</HopRong>
      </div>
    );
  }

  const khachSan = data.khachSan || {};
  const danhMucPhong = Array.isArray(data.danhMucPhong) ? data.danhMucPhong : [];
  const danhMucDichVu = Array.isArray(data.danhMucDichVu) ? data.danhMucDichVu : [];
  const anhList = Array.isArray(khachSan.anh_list) ? khachSan.anh_list : [];
  const diaChi = [khachSan.dia_chi, khachSan.xa_ten, khachSan.th_ten].filter(Boolean).join(", ");
  const anhBia = assetUrl(anhChonHienTai || khachSan.anh_bia);
  const soPhongDangBan = Number(khachSan.so_phong_dang_ban) || 0;
  const soDichVu = Number(khachSan.so_dich_vu) || 0;

  const coBoLocPhong = Boolean(dmp || q);
  const coBoLocDichVu = Boolean(dmdvks);

  return (
    <div className="flex w-full flex-col gap-5">
      {quayLai}

      {/* ===== Bìa + thông tin khách sạn ===== */}
      <header className="overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest">
        <div className="relative h-40 w-full sm:h-56 lg:h-72">
          {anhBia ? (
            <img
              src={anhBia}
              alt={`Ảnh khách sạn ${khachSan.ks_ten || ""}`.trim()}
              loading="eager"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-primary/25 via-surface-container to-surface-container-high" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-2 p-3 sm:p-4">
            <h1 className="min-w-0 text-xl font-bold leading-snug text-white drop-shadow sm:text-2xl lg:text-3xl">
              {khachSan.ks_ten}
            </h1>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
              <span className="material-symbols-outlined text-[16px] text-amber-400" aria-hidden="true">
                star
              </span>
              {Number(khachSan.ks_danhgia) > 0
                ? `${Number(khachSan.ks_danhgia).toFixed(1)}/5`
                : "Chưa có đánh giá"}
            </span>
          </div>
        </div>

        {/* Thư viện ảnh giới thiệu: bấm ảnh nhỏ để đổi ảnh lớn (ảnh chính đứng đầu). */}
        {anhList.length > 1 ? (
          <div className="flex gap-2 overflow-x-auto border-b border-outline-variant/60 px-3 py-2 sm:px-4">
            {anhList.map((anh, index) => {
              const link = assetUrl(anh?.link);
              if (!link) return null;
              const dangChon = link === anhBia;
              return (
                <button
                  key={anh?.haks_ma || `${link}-${index}`}
                  type="button"
                  onClick={() => setAnhChon({ ks: ksMa, link: anh?.link || "" })}
                  aria-label={`Xem ảnh khách sạn ${index + 1}`}
                  aria-pressed={dangChon}
                  className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:h-16 sm:w-24 ${
                    dangChon ? "border-primary" : "border-transparent opacity-80 hover:opacity-100"
                  }`}
                >
                  <img
                    src={link}
                    alt={anh?.mota || `Ảnh khách sạn ${index + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        ) : null}

        <dl className="grid gap-x-6 gap-y-1 px-3 py-3 text-sm sm:grid-cols-2 sm:px-4 lg:grid-cols-4">
          <div className="flex min-w-0 items-baseline gap-1">
            <dt className="shrink-0 text-on-surface-variant">Địa chỉ:</dt>
            <dd className="min-w-0 break-words font-medium text-on-surface">
              {diaChi || "Chưa cập nhật"}
            </dd>
          </div>
          <div className="flex min-w-0 items-baseline gap-1">
            <dt className="shrink-0 text-on-surface-variant">Điện thoại:</dt>
            <dd className="min-w-0 break-words font-medium text-on-surface">
              {khachSan.ks_sdt ? (
                <a href={`tel:${khachSan.ks_sdt}`} className="hover:text-primary">
                  {khachSan.ks_sdt}
                </a>
              ) : (
                "Chưa cập nhật"
              )}
            </dd>
          </div>
          <div className="flex min-w-0 items-baseline gap-1">
            <dt className="shrink-0 text-on-surface-variant">Đang bán:</dt>
            <dd className="min-w-0 font-medium text-on-surface">
              {soPhongDangBan} phòng · {soDichVu} dịch vụ
            </dd>
          </div>
          {khachSan.map_url ? (
            <div className="flex min-w-0 items-baseline gap-1">
              <dt className="shrink-0 text-on-surface-variant">Bản đồ:</dt>
              <dd className="min-w-0">
                <a
                  href={khachSan.map_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  <span className="material-symbols-outlined text-[16px]">map</span>
                  Xem bản đồ
                </a>
              </dd>
            </div>
          ) : null}
        </dl>
      </header>

      {/* ===== Hai tab: Phòng / Dịch vụ ===== */}
      <div role="tablist" aria-label="Nội dung khách sạn" className="flex flex-wrap gap-2 border-b border-outline-variant/70 pb-2">
        <button
          type="button"
          role="tab"
          aria-selected={tab === TAB_PHONG}
          onClick={() => doiBoLoc({ tab: TAB_PHONG })}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
            tab === TAB_PHONG
              ? "bg-primary text-on-primary"
              : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">meeting_room</span>
          Phòng ({soPhongDangBan})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === TAB_DICH_VU}
          onClick={() => doiBoLoc({ tab: TAB_DICH_VU })}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
            tab === TAB_DICH_VU
              ? "bg-primary text-on-primary"
              : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">room_service</span>
          Dịch vụ ({soDichVu})
        </button>
      </div>

      {tab === TAB_PHONG ? (
        <section aria-label="Phòng của khách sạn" className="flex flex-col gap-3">
          {/* Chip lọc danh mục phòng — danh mục chỉ là bộ lọc, không tách khối. */}
          {danhMucPhong.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              <Chip dangChon={!dmp} onClick={() => doiBoLoc({ dmp: "" })} soLuong={soPhongDangBan}>
                Tất cả
              </Chip>
              {danhMucPhong.map((nhom) => (
                <Chip
                  key={nhom.dmp_ma}
                  dangChon={dmp === nhom.dmp_ma}
                  onClick={() => doiBoLoc({ dmp: nhom.dmp_ma })}
                  soLuong={nhom.so_phong}
                >
                  {nhom.dmp_ten}
                </Chip>
              ))}
            </div>
          ) : null}

          <form onSubmit={guiTimKiem} className="flex w-full min-w-0 flex-wrap items-center gap-2">
            <label className="relative flex min-w-0 flex-1 items-center">
              <span className="pointer-events-none absolute left-3 text-on-surface-variant">
                <span className="material-symbols-outlined text-[20px]">search</span>
              </span>
              <input
                key={q}
                name="q"
                defaultValue={q}
                maxLength={50}
                placeholder="Tìm phòng theo tên hoặc số phòng"
                aria-label="Tìm phòng trong khách sạn"
                className="h-10 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest pl-10 pr-3 text-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </label>
            <button
              type="submit"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
            >
              Tìm
            </button>
            {q ? (
              <button
                type="button"
                onClick={() => doiBoLoc({ q: "" })}
                className="rounded-lg border border-outline-variant px-3 py-2 text-sm font-medium text-on-surface transition hover:bg-surface-container-low"
              >
                Xoá lọc
              </button>
            ) : null}
          </form>

          {phongList.error ? (
            <KhoiLoi message={phongList.error} onRetry={phongList.reload} />
          ) : phongList.loading && phongList.items.length === 0 ? (
            <div className={gridCls}>
              {Array.from({ length: SO_THE_SKELETON }).map((_, index) => (
                <CardSkeleton key={`phong-skeleton-${index}`} />
              ))}
            </div>
          ) : phongList.items.length === 0 ? (
            <HopRong icon="meeting_room">
              {coBoLocPhong
                ? "Không có phòng khớp bộ lọc. Thử bỏ lọc để xem tất cả phòng của khách sạn."
                : "Khách sạn chưa mở bán phòng nào."}
            </HopRong>
          ) : (
            <div className={`${gridCls} ${phongList.loading ? "opacity-60" : ""}`}>
              {phongList.items.map((phong) => (
                <PhongCard key={phong.phong_ma} phong={phong} />
              ))}
            </div>
          )}

          {phongList.total > 0 ? (
            <Pagination
              page={phongList.page}
              pageSize={phongList.pageSize}
              total={phongList.total}
              totalPages={phongList.totalPages}
              totalLabel="phòng"
              onPageChange={phongList.setPage}
              onPageSizeChange={phongList.setPageSize}
              disabled={phongList.loading}
            />
          ) : null}
        </section>
      ) : (
        <section aria-label="Dịch vụ của khách sạn" className="flex flex-col gap-3">
          {/* Chip lọc danh mục dịch vụ — dịch vụ chưa xếp danh mục chỉ hiện ở “Tất cả”. */}
          {danhMucDichVu.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              <Chip dangChon={!dmdvks} onClick={() => doiBoLoc({ dmdvks: "" })} soLuong={soDichVu}>
                Tất cả
              </Chip>
              {danhMucDichVu.map((nhom) => (
                <Chip
                  key={nhom.dmdvks_ma}
                  dangChon={dmdvks === nhom.dmdvks_ma}
                  onClick={() => doiBoLoc({ dmdvks: nhom.dmdvks_ma })}
                  soLuong={nhom.so_dich_vu}
                >
                  {nhom.dmdvks_ten}
                </Chip>
              ))}
            </div>
          ) : null}

          {dichVuList.error ? (
            <KhoiLoi message={dichVuList.error} onRetry={dichVuList.reload} />
          ) : dichVuList.loading && dichVuList.items.length === 0 ? (
            <div className={gridCls}>
              {Array.from({ length: SO_THE_SKELETON }).map((_, index) => (
                <CardSkeleton key={`dich-vu-skeleton-${index}`} />
              ))}
            </div>
          ) : dichVuList.items.length === 0 ? (
            <HopRong icon="room_service">
              {coBoLocDichVu
                ? "Không có dịch vụ trong danh mục này. Thử chọn “Tất cả”."
                : "Khách sạn chưa cung cấp dịch vụ nào."}
            </HopRong>
          ) : (
            <div className={`${gridCls} ${dichVuList.loading ? "opacity-60" : ""}`}>
              {dichVuList.items.map((dichVu) => (
                <DichVuKhachSanCard
                  key={dichVu.dvks_ma}
                  dichVu={dichVu}
                  onXem={setDichVuDangXem}
                />
              ))}
            </div>
          )}

          {dichVuList.total > 0 ? (
            <Pagination
              page={dichVuList.page}
              pageSize={dichVuList.pageSize}
              total={dichVuList.total}
              totalPages={dichVuList.totalPages}
              totalLabel="dịch vụ"
              onPageChange={dichVuList.setPage}
              onPageSizeChange={dichVuList.setPageSize}
              disabled={dichVuList.loading}
            />
          ) : null}
        </section>
      )}

      <p className="text-xs text-outline">
        Chọn một phòng còn bán để xem lịch giá và đặt phòng trực tuyến. Cần hỗ trợ, vui lòng
        liên hệ khách sạn.
      </p>

      {/* Popup chi tiết dịch vụ — một popup dùng chung cho cả lưới. */}
      {dichVuDangXem ? (
        <DichVuKhachSanChiTiet
          dichVu={dichVuDangXem}
          onClose={() => setDichVuDangXem(null)}
        />
      ) : null}

      {/* ===== Nhận xét của khách về khách sạn (phòng, dịch vụ, vệ sinh, phục vụ) ===== */}
      <DanhSachDanhGia
        tieuDe="Nhận xét khách sạn"
        moTa="Cảm nhận của khách đã lưu trú về phòng, dịch vụ, vệ sinh và phục vụ tại khách sạn này."
        tomTat={danhGia.tomTat}
        danhSach={danhGia.duLieu}
        hienDoiTuong
        loading={danhGia.loading}
        error={danhGia.error}
        meta={danhGia.meta}
        page={danhGia.page}
        onPageChange={danhGia.setPage}
        onPageSizeChange={danhGia.setPageSize}
        onRetry={danhGia.reload}
      />
    </div>
  );
};

export default ChiTietKhachSan;
