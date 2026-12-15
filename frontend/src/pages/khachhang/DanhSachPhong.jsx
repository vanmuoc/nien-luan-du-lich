// src/pages/khachhang/DanhSachPhong.jsx
import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import Pagination from "../../components/common/Pagination";
import PhongCard from "../../components/khachhang/PhongCard";
import { AuthContext } from "../../contexts/AuthContext";
import { usePagedList } from "../../hooks/usePagedList";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { phongCongKhaiService } from "../../services/khachhang/congKhaiService";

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

const DanhSachPhong = () => {
  const { user } = useContext(AuthContext);
  const daDangNhap = user?.role?.toLowerCase() === "customer";
  const [search, setSearch] = useState("");
  const q = useDebouncedValue(search);

  // Phân trang phía server, page/pageSize nằm trên query string (FE-PAG-01..14)
  const list = usePagedList(phongCongKhaiService.getDanhSach, { q });

  const handleSearch = (value) => {
    setSearch(value);
    if (list.page !== 1) list.setPage(1);
  };

  const dangTimKiem = Boolean(search.trim());
  const hienThiKetQua = !list.loading && !list.error && list.items.length > 0;
  const hienThiRong = !list.loading && !list.error && list.items.length === 0;
  const hienThiLoi = !list.loading && Boolean(list.error);

  return (
    <div className="flex w-full flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-on-surface sm:text-3xl">
          Phòng đang mở bán
        </h1>
        <p className="text-sm text-on-surface-variant">
          Giá niêm yết theo từng khung giờ của khách sạn. Chọn một phòng để xem ảnh,
          tiện nghi và lịch giá.
        </p>
      </header>

      {/* Thanh tìm kiếm: co giãn hết hàng, không đặt trần px (FE-RSP-10) */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative w-full flex-1 min-w-0">
          <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-outline">
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(event) => handleSearch(event.target.value)}
            placeholder="Tìm theo tên phòng hoặc tên khách sạn"
            aria-label="Tìm phòng"
            maxLength={50}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest py-2.5 pl-10 pr-4 text-sm text-on-surface transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        {dangTimKiem && (
          <button
            type="button"
            onClick={() => handleSearch("")}
            className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg border border-outline-variant px-3 py-2.5 text-sm font-medium text-on-surface transition hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[18px]">filter_alt_off</span>
            Xoá bộ lọc
          </button>
        )}
      </div>

      {hienThiLoi && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-xl border border-error/30 bg-error-container px-4 py-3 text-sm text-on-error-container"
        >
          <span className="material-symbols-outlined text-[20px]">error</span>
          <span className="min-w-0 flex-1 break-words">{list.error}</span>
          <button
            type="button"
            onClick={() => list.reload()}
            className="shrink-0 rounded-lg border border-error/40 px-3 py-1.5 font-semibold transition hover:bg-error/10"
          >
            Thử lại
          </button>
        </div>
      )}

      {list.loading && (
        <div className={gridCls} aria-hidden="true">
          {Array.from({ length: 6 }).map((_, index) => (
            <CardSkeleton key={`phong-skeleton-${index}`} />
          ))}
        </div>
      )}

      {hienThiKetQua && (
        <div className={gridCls}>
          {list.items.map((phong) => (
            <PhongCard key={phong.phong_ma} phong={phong} />
          ))}
        </div>
      )}

      {hienThiRong && (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-12 text-center">
          <span className="material-symbols-outlined text-4xl text-outline-variant">
            search_off
          </span>
          <p className="text-base font-semibold text-on-surface">
            {dangTimKiem ? "Không tìm thấy phòng phù hợp" : "Chưa có phòng nào được mở bán"}
          </p>
          <p className="max-w-reading text-sm text-on-surface-variant">
            {dangTimKiem
              ? `Không có phòng hoặc khách sạn nào khớp với "${search.trim()}".`
              : "Phòng chỉ hiện ở đây sau khi khách sạn gửi duyệt và được quản trị sàn phê duyệt."}
          </p>
          {dangTimKiem && (
            <button
              type="button"
              onClick={() => handleSearch("")}
              className="mt-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
            >
              Xoá bộ lọc
            </button>
          )}
        </div>
      )}

      {!list.loading && !list.error && list.total > 0 && (
        <Pagination
          page={list.page}
          pageSize={list.pageSize}
          total={list.total}
          totalPages={list.totalPages}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      )}

      {daDangNhap ? (
        <p className="text-xs text-outline">
          Chưa có chức năng đặt phòng trực tuyến. Bạn đang đăng nhập với tên{" "}
          <span className="font-medium text-on-surface">
            {user?.KH_Ten || "khách hàng"}
          </span>
          .
        </p>
      ) : (
        <p className="text-xs text-outline">
          Chưa có chức năng đặt phòng trực tuyến.{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Đăng nhập
          </Link>{" "}
          để xem thông tin tài khoản của bạn.
        </p>
      )}
    </div>
  );
};

export default DanhSachPhong;
