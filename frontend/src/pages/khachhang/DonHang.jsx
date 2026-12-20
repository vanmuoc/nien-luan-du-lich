// src/pages/khachhang/DonHang.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { datPhongService } from "../../services/khachhang/datPhongService";
import { trangThaiDonService } from "../../services/san/trangThaiDonService";
import { usePagedList } from "../../hooks/usePagedList";
import Pagination from "../../components/common/Pagination";
import {
  formatThoiDiem,
  formatTien,
  lopTrangThai,
  lopTrangThaiTien,
  moTaKhoangNgay,
  nhanTrangThai,
  nhanTrangThaiTien,
} from "../../utils/donDatPhong";

/**
 * Danh sách đơn đặt phòng của khách đang đăng nhập (UC-KH-TAIKHOAN-03).
 *
 * Danh sách phân trang **phía server** (`usePagedList` + `?page&pageSize&ttd`) — không tải
 * hết rồi cắt trang (FE-PAG-01..14). Mỗi thẻ là link tới chi tiết đơn.
 *
 * Bộ lọc trạng thái lấy từ API tra cứu `trangthaidon` (trạng thái là **dữ liệu**, không
 * hard-code — nhờ vậy `TTD03 Hoàn thành` tự có mặt, `DH-06`). Đổi bộ lọc ⇒ về trang 1 và
 * backend trả `total` theo đúng bộ lọc.
 */
const DonHang = () => {
  const [trangThai, setTrangThai] = useState("all");
  const [trangThaiList, setTrangThaiList] = useState([]);

  const list = usePagedList(datPhongService.getPage, {
    params: { ttd: trangThai === "all" ? "" : trangThai },
  });

  // Danh mục trạng thái: đọc một lần; lỗi không chặn danh sách (vẫn còn nút "Tất cả").
  useEffect(() => {
    let ignore = false;
    trangThaiDonService
      .lookup()
      .then((data) => {
        if (!ignore) setTrangThaiList(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!ignore) setTrangThaiList([]);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const handleFilter = (value) => {
    setTrangThai(value);
    if (list.page !== 1) list.setPage(1);
  };

  const boLoc = [
    { value: "all", label: "Tất cả" },
    ...trangThaiList.map((item) => ({ value: item.ttd_ma, label: item.ttd_ten })),
  ];

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-on-surface sm:text-3xl">Đơn đặt phòng</h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Tất cả đơn bạn đã đặt, mới nhất trước. Bấm một đơn để xem chi tiết.
          </p>
        </div>
        <Link
          to="/phong"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm font-medium text-on-surface transition hover:bg-surface-container-low sm:min-h-10"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Đặt thêm phòng
        </Link>
      </header>

      <div
        role="group"
        aria-label="Lọc theo trạng thái đơn"
        className="flex flex-wrap gap-1.5"
      >
        {boLoc.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={trangThai === item.value}
            onClick={() => handleFilter(item.value)}
            className={`min-h-11 rounded-lg border px-3 text-xs font-semibold transition-colors sm:min-h-9 ${
              trangThai === item.value
                ? "border-primary bg-primary text-on-primary"
                : "border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {list.loading && list.items.length === 0 ? (
        <div className="space-y-3" aria-hidden="true">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-28 animate-pulse rounded-2xl bg-surface-container-low" />
          ))}
        </div>
      ) : list.error ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-error-container p-4 text-sm text-on-error-container">
          <span>{list.error}</span>
          <button
            type="button"
            onClick={list.reload}
            className="min-h-11 rounded-lg border border-on-error-container/40 px-3 font-semibold sm:min-h-9"
          >
            Thử lại
          </button>
        </div>
      ) : list.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-container-lowest px-4 py-12 text-center">
          <span className="material-symbols-outlined text-4xl text-outline-variant">
            receipt_long
          </span>
          <p className="mt-2 text-base font-semibold text-on-surface">
            {trangThai === "all" ? "Chưa có đơn đặt phòng nào" : "Không có đơn phù hợp với bộ lọc"}
          </p>
          <p className="mt-1 text-sm text-on-surface-variant">
            {trangThai === "all"
              ? "Chọn phòng, khung giờ và dịch vụ ở trang phòng để đặt đơn đầu tiên."
              : "Chọn “Tất cả” để xem mọi đơn, hoặc đặt thêm phòng mới."}
          </p>
          {trangThai === "all" ? (
            <Link
              to="/phong"
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
            >
              Xem danh sách phòng
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => handleFilter("all")}
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg border border-outline-variant px-5 text-sm font-semibold text-on-surface transition hover:bg-surface-container-low"
            >
              Xem tất cả đơn
            </button>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {list.items.map((don) => (
            <li key={don.hdks_ma}>
              <Link
                to={`/tai-khoan/don-hang/${encodeURIComponent(don.hdks_ma)}`}
                className="flex w-full min-w-0 flex-col gap-3 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-3 shadow-sm transition hover:border-primary/50 hover:bg-surface-container-low/60 sm:flex-row sm:items-center sm:p-4"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <span className="material-symbols-outlined text-[22px]">hotel</span>
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-on-surface">{don.hdks_ma}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${lopTrangThai(
                        don.ttd_ma
                      )}`}
                    >
                      {nhanTrangThai(don)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${lopTrangThaiTien(
                        don.trang_thai_tt
                      )}`}
                    >
                      {nhanTrangThaiTien(don.trang_thai_tt)}
                    </span>
                  </span>

                  <span className="mt-0.5 block truncate text-sm font-medium text-on-surface">
                    {don.ks_ten}
                  </span>

                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-on-surface-variant">
                    <span className="inline-flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">calendar_month</span>
                      {moTaKhoangNgay(don) || 'Chưa có ngày'}
                    </span>
                    <span>·</span>
                    <span>{don.so_phong} phòng</span>
                    <span>·</span>
                    <span>Đặt lúc {formatThoiDiem(don.hdks_thoidiemlaphd) || '—'}</span>
                  </span>
                </span>

                <span className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                  <span className="text-base font-bold text-primary">
                    {formatTien(don.tong_tien_thanhtoan)}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-xs font-medium text-on-surface-variant">
                    Chi tiết
                    <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Pagination
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        totalPages={list.totalPages}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
    </div>
  );
};

export default DonHang;
