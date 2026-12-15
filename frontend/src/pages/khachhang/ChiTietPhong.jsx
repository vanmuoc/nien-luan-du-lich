// src/pages/khachhang/ChiTietPhong.jsx
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import PhongGallery from "../../components/khachhang/PhongGallery";
import PhongLichGiaCongKhai from "../../components/khachhang/PhongLichGiaCongKhai";
import DichVuTheoKhu from "../../components/khachhang/DichVuTheoKhu";
import useChiTietPhongCongKhai from "../../hooks/useChiTietPhongCongKhai";
import { assetUrl } from "../../config/assets";
import {
  describeSlot,
  fmtTimeShort,
  formatVnd,
  iconForTienNghi,
} from "../../components/hotel/phong/phongShared";

const SO_NGAY_CHON = [7, 14, 30];

const ChiTietSkeleton = () => (
  <div className="animate-pulse space-y-4 lg:grid lg:grid-cols-12 lg:gap-6 lg:space-y-0" aria-hidden="true">
    <div className="space-y-4 lg:col-span-7 2xl:col-span-8">
      <div className="aspect-[16/10] w-full rounded-2xl bg-surface-container-low" />
      <div className="h-8 w-2/3 rounded bg-surface-container-low" />
      <div className="h-4 w-1/2 rounded bg-surface-container-low" />
      <div className="h-24 rounded-xl bg-surface-container-low" />
    </div>
    <div className="space-y-4 lg:col-span-5 2xl:col-span-4">
      <div className="h-48 rounded-2xl bg-surface-container-low" />
      <div className="h-64 rounded-2xl bg-surface-container-low" />
    </div>
  </div>
);

/** Khối "chưa có dữ liệu" dùng chung trong trang. */
const HopRong = ({ icon, children }) => (
  <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-6 text-center text-sm text-on-surface-variant">
    <span className="material-symbols-outlined text-3xl text-outline-variant">{icon}</span>
    <p className="mt-1">{children}</p>
  </div>
);

const ChiTietPhong = () => {
  const { phongMa } = useParams();
  const [soNgay, setSoNgay] = useState(14);
  const { data, loading, error, reload } = useChiTietPhongCongKhai(phongMa, soNgay);

  const quayLai = (
    <Link
      to="/phong"
      className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
    >
      <span className="material-symbols-outlined text-[18px]">arrow_back</span>
      Danh sách phòng
    </Link>
  );

  if (loading) {
    return (
      <div className="flex w-full flex-col gap-4">
        {quayLai}
        <ChiTietSkeleton />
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
            {error.status === 404 ? "Không tìm thấy phòng" : "Không tải được thông tin phòng"}
          </p>
          <p className="max-w-reading text-sm text-on-surface-variant">{error.message}</p>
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
        <HopRong icon="info">Chưa có dữ liệu phòng.</HopRong>
      </div>
    );
  }

  const { phong, khachSan, anhPhong, tienNghi, khungGio, lichGia, tuNgay, denNgay } = data;
  const khu = data.khu || null;
  const dichVu = Array.isArray(data.dichVu) ? data.dichVu : [];
  const diaChi = [khachSan.dia_chi, khachSan.xa_ten, khachSan.th_ten].filter(Boolean).join(", ");

  return (
    <div className="flex w-full flex-col gap-4">
      <nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1 text-sm text-on-surface-variant">
        {quayLai}
        <span className="material-symbols-outlined text-[16px]">chevron_right</span>
        <span className="min-w-0 truncate font-medium text-on-surface">{phong.phong_ten}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* ===== Cột trái: ảnh + thông tin phòng ===== */}
        {/* `min-w-0`: cột grid mặc định `min-width: auto`, hàng ảnh thu nhỏ (shrink-0)
            sẽ đẩy cả trang rộng ra nếu thiếu (FE-RSP-02). */}
        <div className="min-w-0 space-y-5 lg:col-span-7 2xl:col-span-8">
          <PhongGallery anhPhong={anhPhong} ten={phong.phong_ten} />

          <header className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {phong.lp_ten && (
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  {phong.lp_ten}
                </span>
              )}
              {phong.dmp_ten && (
                <span className="rounded-full bg-surface-container px-3 py-1 text-xs font-medium text-on-surface-variant">
                  {phong.dmp_ten}
                </span>
              )}
              {khu?.khu_ten && (
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-container px-3 py-1 text-xs font-medium text-on-surface-variant">
                  <span className="material-symbols-outlined text-[16px]">layers</span>
                  {khu.khu_ten}
                </span>
              )}
              {phong.phong_succhua ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-container px-3 py-1 text-xs font-medium text-on-surface-variant">
                  <span className="material-symbols-outlined text-[16px]">group</span>
                  Tối đa {phong.phong_succhua} khách
                </span>
              ) : null}
            </div>

            <h1 className="text-2xl font-bold leading-snug text-on-surface sm:text-3xl">
              {phong.phong_ten}
            </h1>

            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-on-surface-variant">
              <span className="inline-flex items-center gap-1">
                <span className="material-symbols-outlined text-[18px]">apartment</span>
                {khachSan.ks_ten}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="material-symbols-outlined text-[18px]">star</span>
                {phong.so_danh_gia} đánh giá
                {Number(khachSan.ks_danhgia) > 0
                  ? ` · ${Number(khachSan.ks_danhgia).toFixed(1)}/5`
                  : ""}
              </span>
            </p>

            {diaChi && (
              <p className="flex items-start gap-1 text-sm text-outline">
                <span className="material-symbols-outlined text-[18px]">location_on</span>
                <span className="min-w-0 break-words">{diaChi}</span>
              </p>
            )}
          </header>

          <section aria-labelledby="tien-nghi-heading" className="space-y-3">
            <h2 id="tien-nghi-heading" className="text-lg font-semibold text-on-surface">
              Tiện nghi
            </h2>

            {tienNghi.length ? (
              <ul className="space-y-4">
                {tienNghi.map((item) => {
                  // Ảnh tiện nghi do khách sạn tải lên (`tiennghi_phong.pha_link`); API trả đủ bộ ảnh
                  // trong `anh_list` (ảnh chính đứng đầu), nên khách xem được **tất cả** ảnh của
                  // từng tiện nghi ở cỡ lớn. Không có ảnh thì chỉ hiện icon + tên như trước.
                  const danhSachAnh = (Array.isArray(item.anh_list) ? item.anh_list : [])
                    .map((anh, idx) => ({
                      key: anh.pha_ma || `${item.tn_ma}-${idx}`,
                      src: assetUrl(anh.link),
                      mota: anh.mota || null,
                      anhchinh: Boolean(anh.anhchinh),
                    }))
                    .filter((anh) => anh.src);

                  return (
                    <li
                      key={item.tn_ma}
                      className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-3 text-sm text-on-surface sm:p-4"
                    >
                      <div className="flex items-start gap-2">
                        <span className="material-symbols-outlined text-[20px] text-primary">
                          {iconForTienNghi(item.tn_ten)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="break-words font-semibold">{item.tn_ten}</h3>
                          {item.tn_mota && (
                            <p className="break-words text-xs text-outline">{item.tn_mota}</p>
                          )}
                        </div>
                        {danhSachAnh.length > 1 && (
                          <span className="shrink-0 rounded-full bg-surface-container-low px-2 py-0.5 text-xs text-on-surface-variant">
                            {danhSachAnh.length} ảnh
                          </span>
                        )}
                      </div>

                      {danhSachAnh.length > 0 && (
                        <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 2xl:grid-cols-3">
                          {danhSachAnh.map((anh, idx) => (
                            <li key={anh.key} className="min-w-0">
                              <a
                                href={anh.src}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={`Xem ảnh lớn: ${item.tn_ten}`}
                                className="block overflow-hidden rounded-xl border border-outline-variant/50"
                              >
                                <img
                                  src={anh.src}
                                  alt={`${item.tn_ten} - ảnh ${idx + 1}`}
                                  loading="lazy"
                                  className="aspect-[16/10] w-full bg-surface-container-low object-contain"
                                />
                              </a>
                              {anh.mota && (
                                <p className="mt-1 break-words text-xs text-outline">{anh.mota}</p>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <HopRong icon="checklist">Phòng chưa cập nhật tiện nghi.</HopRong>
            )}
          </section>

          {/* Dịch vụ của khu chứa phòng — chỉ để xem (UC-KH-PHONG-02) */}
          <DichVuTheoKhu khu={khu} dichVu={dichVu} />

          <section aria-labelledby="khung-gio-heading" className="space-y-3">
            <h2 id="khung-gio-heading" className="text-lg font-semibold text-on-surface">
              Khung giờ nhận / trả phòng
            </h2>

            {khungGio.length ? (
              <ul className="grid gap-2 sm:grid-cols-2 2xl:grid-cols-3">
                {khungGio.map((kg) => {
                  const moTa = describeSlot(kg.kg_checkin, kg.kg_checkout);
                  return (
                    <li
                      key={kg.kg_ma}
                      className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest px-3 py-2"
                    >
                      <p className="text-sm font-semibold text-on-surface">{kg.kg_ten}</p>
                      <p className="text-xs text-on-surface-variant">
                        Nhận {fmtTimeShort(kg.kg_checkin)} – trả {fmtTimeShort(kg.kg_checkout)}
                        {moTa.text ? ` · ${moTa.text}` : ""}
                      </p>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <HopRong icon="schedule">Khách sạn chưa thiết lập khung giờ.</HopRong>
            )}
          </section>
        </div>

        {/* ===== Cột phải: giá + liên hệ (dính khi cuộn trên màn rộng) ===== */}
        <aside className="min-w-0 space-y-4 lg:col-span-5 2xl:col-span-4">
          <div className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4 shadow-sm lg:sticky lg:top-20">
            <p className="text-xs text-outline">Giá thấp nhất hôm nay</p>
            {data.gia_tu ? (
              <p className="text-2xl font-bold text-primary">{formatVnd(data.gia_tu)} đ</p>
            ) : (
              <p className="text-lg font-semibold text-outline">Chưa có giá</p>
            )}
            <p className="mt-1 text-xs text-on-surface-variant">
              Giá theo từng khung giờ, chưa gồm phụ thu và giảm giá.
            </p>

            <dl className="mt-3 space-y-1.5 border-t border-outline-variant/60 pt-3 text-sm">
              <div className="flex items-start gap-2">
                <dt className="w-24 shrink-0 text-on-surface-variant">Khách sạn</dt>
                <dd className="min-w-0 break-words font-medium text-on-surface">{khachSan.ks_ten}</dd>
              </div>
              <div className="flex items-start gap-2">
                <dt className="w-24 shrink-0 text-on-surface-variant">Điện thoại</dt>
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
              <div className="flex items-start gap-2">
                <dt className="w-24 shrink-0 text-on-surface-variant">Địa chỉ</dt>
                <dd className="min-w-0 break-words font-medium text-on-surface">
                  {diaChi || "Chưa cập nhật"}
                </dd>
              </div>
              {khachSan.map_url ? (
                <div className="flex items-start gap-2">
                  <dt className="w-24 shrink-0 text-on-surface-variant">Bản đồ</dt>
                  <dd className="min-w-0 break-words font-medium">
                    <a
                      href={khachSan.map_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        location_on
                      </span>
                      Xem bản đồ
                    </a>
                  </dd>
                </div>
              ) : null}
            </dl>

            <p className="mt-3 rounded-lg bg-surface-container-low px-3 py-2 text-xs text-on-surface-variant">
              Chức năng đặt phòng trực tuyến đang được hoàn thiện. Vui lòng liên hệ khách sạn
              để đặt phòng.
            </p>
          </div>
        </aside>
      </div>

      {/* ===== Lịch giá: bảng rộng nên nằm dưới, được phép cuộn ngang trong khung ===== */}
      <section aria-labelledby="lich-gia-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="lich-gia-heading" className="text-lg font-semibold text-on-surface">
              Lịch giá
            </h2>
            <p className="text-xs text-on-surface-variant">
              {tuNgay} → {denNgay} · {soNgay} ngày
            </p>
          </div>

          <label className="flex items-center gap-2 text-sm text-on-surface-variant">
            <span>Số ngày xem</span>
            <select
              value={soNgay}
              onChange={(event) => setSoNgay(Number(event.target.value))}
              className="min-w-[5rem] rounded-lg border border-outline-variant bg-surface-container-lowest px-2 py-1.5 pl-2 pr-8 text-sm text-on-surface"
            >
              {SO_NGAY_CHON.map((item) => (
                <option key={item} value={item}>
                  {item} ngày
                </option>
              ))}
            </select>
          </label>
        </div>

        <PhongLichGiaCongKhai lichGia={lichGia} khungGio={khungGio} />
      </section>
    </div>
  );
};

export default ChiTietPhong;
