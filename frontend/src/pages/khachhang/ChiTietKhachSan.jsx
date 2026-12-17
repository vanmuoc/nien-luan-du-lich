// src/pages/khachhang/ChiTietKhachSan.jsx
import { Link, useParams } from "react-router-dom";
import PhongCard from "../../components/khachhang/PhongCard";
import DanhSachDanhGia from "../../components/danhgia/DanhSachDanhGia";
import { assetUrl } from "../../config/assets";
import useChiTietKhachSan from "../../hooks/useChiTietKhachSan";
import { useDanhGiaCongKhai } from "../../hooks/useDanhGiaCongKhai";

/** Lưới thẻ phòng: tăng số cột theo bề rộng, không đổi cỡ chữ (FE-RSP-04). */
const gridCls =
  "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 3xl:grid-cols-5";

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

/** Khung xương khi đang tải: bìa + 2 khối danh mục giữ chỗ (FE-LZY-06). */
const TrangSkeleton = () => (
  <div className="flex w-full flex-col gap-6" aria-hidden="true">
    <div className="h-40 w-full animate-pulse rounded-2xl bg-surface-container-low sm:h-56" />
    <div className="space-y-2">
      <div className="h-6 w-2/5 animate-pulse rounded bg-surface-container-low" />
      <div className="h-4 w-3/5 animate-pulse rounded bg-surface-container-low" />
    </div>
    {[0, 1].map((dong) => (
      <div key={`ks-skeleton-${dong}`} className="space-y-3">
        <div className="h-5 w-1/4 animate-pulse rounded bg-surface-container-low" />
        <div className={gridCls}>
          {Array.from({ length: 3 }).map((_, index) => (
            <CardSkeleton key={`ks-skeleton-${dong}-${index}`} />
          ))}
        </div>
      </div>
    ))}
  </div>
);

/** Khối rỗng dùng chung cho trang (trang chi tiết phòng cũng có kiểu này). */
const HopRong = ({ icon, children }) => (
  <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-10 text-center">
    <span className="material-symbols-outlined text-4xl text-outline-variant">{icon}</span>
    <p className="max-w-reading text-sm text-on-surface-variant">{children}</p>
  </div>
);

/**
 * Trang khách sạn công khai (UC-KH-KHACHSAN-01).
 *
 * - Bìa: ảnh phòng công khai đầu tiên (`anh_bia`) — bảng `hinhanhkhachsan` chưa có dữ liệu; không có
 *   ảnh thì bìa là nền chuyển sắc, không render `img` rỗng.
 * - Thông tin: tên, địa chỉ, điện thoại (`tel:`), đánh giá, số phòng đang bán, nút “Xem bản đồ” (chỉ
 *   hiện khi khách sạn có link `http(s)`).
 * - Mỗi **danh mục phòng** của khách sạn là một khối: icon + tên + mô tả + số phòng + lưới `PhongCard`.
 *   Danh mục > 12 phòng có nút “Xem tất cả (n)” sang `/phong?ks=&dmp=` (phân trang phía server).
 *
 * Component chỉ đọc dữ liệu từ hook; không gọi API, không chứa quy tắc nghiệp vụ (FE-CP-01).
 */
const ChiTietKhachSan = () => {
  const { ksMa } = useParams();
  const { data, loading, error, reload } = useChiTietKhachSan(ksMa);
  const danhGia = useDanhGiaCongKhai("khachsan", ksMa);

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
  const danhMuc = Array.isArray(data.danhMuc) ? data.danhMuc : [];
  const diaChi = [khachSan.dia_chi, khachSan.xa_ten, khachSan.th_ten].filter(Boolean).join(", ");
  const anhBia = assetUrl(khachSan.anh_bia);
  const soPhongDangBan = Number(khachSan.so_phong_dang_ban) || 0;

  return (
    <div className="flex w-full flex-col gap-5">
      {quayLai}

      {/* ===== Bìa + thông tin khách sạn ===== */}
      <header className="overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest">
        <div className="relative h-40 w-full sm:h-56 lg:h-64">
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
            <dd className="min-w-0 font-medium text-on-surface">{soPhongDangBan} phòng</dd>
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

      {/* ===== Phòng theo danh mục phòng của khách sạn ===== */}
      {danhMuc.length === 0 ? (
        <HopRong icon="meeting_room">
          Khách sạn chưa mở bán phòng nào.{" "}
          <Link to="/phong" className="font-medium text-primary hover:underline">
            Xem phòng của khách sạn khác
          </Link>
          .
        </HopRong>
      ) : (
        danhMuc.map((nhom) => {
          const maKhoi = `danh-muc-${nhom.dmp_ma || "khac"}`;
          const conNua = Number(nhom.so_phong) > nhom.phong.length;
          const iconDanhMuc = assetUrl(nhom.dmp_icon);

          return (
            <section key={maKhoi} aria-labelledby={`${maKhoi}-heading`} className="flex flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-3">
                  {iconDanhMuc ? (
                    <img
                      src={iconDanhMuc}
                      alt=""
                      loading="lazy"
                      className="h-10 w-10 shrink-0 rounded-xl border border-outline-variant/60 object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <span className="material-symbols-outlined text-[22px]">meeting_room</span>
                    </span>
                  )}
                  <div className="min-w-0">
                    <h2
                      id={`${maKhoi}-heading`}
                      className="text-lg font-semibold leading-snug text-on-surface"
                    >
                      {nhom.dmp_ten}
                    </h2>
                    {nhom.dmp_mota ? (
                      <p className="max-w-reading text-sm text-on-surface-variant">{nhom.dmp_mota}</p>
                    ) : null}
                    <p className="text-xs text-outline">{Number(nhom.so_phong) || nhom.phong.length} phòng đang bán</p>
                  </div>
                </div>

                {conNua && (
                  <Link
                    to={`/phong?ks=${encodeURIComponent(khachSan.ks_ma || "")}&dmp=${encodeURIComponent(
                      nhom.dmp_ma || ""
                    )}`}
                    className="shrink-0 rounded-lg border border-outline-variant px-3 py-2 text-sm font-medium text-on-surface transition hover:bg-surface-container-low"
                  >
                    Xem tất cả ({nhom.so_phong})
                  </Link>
                )}
              </div>

              <div className={gridCls}>
                {nhom.phong.map((phong) => (
                  <PhongCard key={phong.phong_ma} phong={phong} />
                ))}
              </div>
            </section>
          );
        })
      )}

      {danhMuc.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-outline-variant/70 bg-surface-container-low px-3 py-2 sm:px-4">
          <p className="text-sm text-on-surface-variant">
            Muốn xem tất cả phòng của khách sạn này trong một danh sách?
          </p>
          <Link
            to={`/phong?ks=${encodeURIComponent(khachSan.ks_ma || "")}`}
            className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
          >
            Xem tất cả {soPhongDangBan} phòng
          </Link>
        </div>
      )}

      <p className="text-xs text-outline">
        Chưa có chức năng đặt phòng trực tuyến. Vui lòng liên hệ khách sạn để đặt phòng.
      </p>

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
