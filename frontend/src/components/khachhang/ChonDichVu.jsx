// src/components/khachhang/ChonDichVu.jsx
import { useState } from "react";
import { assetUrl } from "../../config/assets";
import { formatVnd } from "../hotel/phong/phongShared";
import {
  chuanHoaSoLuong,
  giaHopLe,
  khoaDichVu,
  moTaGioPhucVu,
  nhanNgayNgan,
  soLuongToiDaNgay,
  tinhTrangNgayDichVu,
} from "./datPhong";
import ChiTietDichVuModal from "./ChiTietDichVuModal";

/**
 * Chọn dịch vụ **theo ngày** khi đặt phòng (UC-KH-DATPHONG-02).
 *
 * Component chỉ nhận props, không gọi API và không tự tính tổng (FE-CP-01);
 * trang (`ChiTietPhong`) giữ state số lượng, `KhoiDatPhong` cộng vào dòng tạm tính.
 *
 * - Mỗi dịch vụ có **dải chip ngày** đúng cửa sổ đang xem (7/14/30 ngày, khớp bảng giá),
 *   mỗi chip ghi `dd/MM` + `còn N`. Ngày khách đã tick khung giờ phòng được viền nổi.
 * - Bấm chip ⇒ chọn **1 suất** cho ngày đó và hiện ô `− / số / +` riêng của ngày; bấm lại
 *   chip đang chọn ⇒ bỏ ngày đó. Chọn được nhiều ngày cho cùng một dịch vụ.
 * - Ngày `con_lai = 0` ⇒ chip `disabled` + **“Hết chỗ”**; hôm nay đã qua giờ kết thúc phục vụ
 *   ⇒ **“Đã hết giờ phục vụ”**; trần 0 (dữ liệu cũ) ⇒ **“Không giới hạn”**.
 * - **Chỉ chọn được dịch vụ cho đúng ngày khách đã chọn khung giờ phòng** (L5, chốt
 *   18/12/2026): chip của ngày chưa có phòng bị khoá + ghi “Chọn phòng ngày này trước”, kèm
 *   liên kết nhảy xuống bảng giá (L8). Khung **qua đêm** không mở thêm ngày trả phòng — chỉ
 *   hiện ghi chú nhắc khách (`coQuaDem`). Dòng đã chọn mà sau đó bỏ hết phòng của ngày ⇒
 *   **giữ nguyên** và cảnh báo, chặn lúc gửi (L7′), không tự xoá.
 * - Dịch vụ **chưa có giá** (`gia = null`) ⇒ khoá toàn bộ chip, hiện “Chưa có giá”.
 * - **Bấm vào tên dịch vụ** ⇒ mở popup `ChiTietDichVuModal` (ảnh, mô tả, giờ phục vụ, bảng tồn).
 *   Tên tách khỏi vùng bấm chip để không chọn nhầm ngày.
 * - Ảnh giữ đúng tỉ lệ gốc (`object-contain`), khung nhỏ cố định để lưới không nhảy.
 */
const ChonDichVu = ({
  khu = null,
  dichVu = [],
  soLuongTheoNgay = {},
  onDoiSoLuong,
  ngayDaChon,
  coQuaDem = false,
}) => {
  const [dangXem, setDangXem] = useState(null);
  const bayGio = new Date();

  const doi = (dvksMa, ngay, soLuong) => {
    if (typeof onDoiSoLuong === "function") onDoiSoLuong(dvksMa, ngay, soLuong);
  };

  const moPopup = (item) => setDangXem(item);
  const dongPopup = () => setDangXem(null);

  return (
    <section aria-labelledby="dich-vu-chon-heading" className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <h2
          id="dich-vu-chon-heading"
          className="text-lg font-semibold text-on-surface"
        >
          Dịch vụ chọn thêm
        </h2>
        {khu?.khu_ten && (
          <span className="text-xs text-on-surface-variant">{khu.khu_ten}</span>
        )}
      </div>
      <p className="text-xs text-on-surface-variant">
        Chọn dịch vụ theo từng ngày: bấm ngày còn chỗ để thêm suất, bấm lại để bỏ. Giá nhân theo
        số suất, đã gồm phí sàn, chưa gồm phụ thu và giảm giá. Bấm vào tên dịch vụ để xem đầy đủ
        thông tin.
      </p>
      <p className="text-xs text-on-surface-variant">
        Dịch vụ chỉ đặt được cho <strong className="font-semibold text-on-surface">đúng ngày
        bạn đã chọn khung giờ phòng</strong>.{" "}
        <a
          href="#lich-gia-heading"
          className="font-medium text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary"
        >
          Chọn khung giờ phòng
        </a>
      </p>

      {coQuaDem && (
        <p className="flex items-start gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs text-on-surface">
          <span className="material-symbols-outlined text-[16px] text-amber-600" aria-hidden="true">
            info
          </span>
          <span>
            Đơn qua đêm chỉ mua được dịch vụ của ngày nhận phòng; muốn dùng dịch vụ ngày trả
            phòng thì thuê thêm khung giờ ngày đó.
          </span>
        </p>
      )}

      {dichVu.length ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
          {dichVu.map((item) => {
            const gia = giaHopLe(item.gia);
            const ngayList = Array.isArray(item.ton_theo_ngay)
              ? item.ton_theo_ngay.map((row) => row?.ngay).filter(Boolean)
              : [];
            const chonTheoNgay = ngayList
              .map((ngay) => ({
                ngay,
                soLuong: chuanHoaSoLuong(soLuongTheoNgay?.[khoaDichVu(item.dvks_ma, ngay)]),
              }))
              .filter((row) => row.soLuong > 0);
            const tongSuat = chonTheoNgay.reduce((tong, row) => tong + row.soLuong, 0);
            const chon = tongSuat > 0 && gia !== null;
            const anh = assetUrl(item.anh_chinh) || assetUrl(item.dmdvks_icon);
            const gioPhucVu = moTaGioPhucVu(item.gio_bat_dau, item.gio_ket_thuc);

            return (
              <li
                key={item.dvks_ma}
                className={`min-w-0 rounded-xl border p-3 transition ${
                  chon
                    ? "border-primary bg-primary/5 ring-1 ring-inset ring-primary"
                    : "border-outline-variant/60 bg-surface-container-lowest"
                }`}
              >
                <div className="flex items-start gap-3">
                  {anh && (
                    <img
                      src={anh}
                      alt=""
                      loading="lazy"
                      className="h-16 w-24 shrink-0 rounded-lg border border-outline-variant/50 bg-surface-container-low object-contain"
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <button
                        type="button"
                        onClick={() => moPopup(item)}
                        title="Xem đầy đủ thông tin dịch vụ"
                        className="min-w-0 break-words text-left font-semibold text-on-surface underline decoration-outline-variant decoration-dotted underline-offset-4 transition hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {item.dvks_ten}
                      </button>
                      {item.dmdvks_ten && (
                        <span className="rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
                          {item.dmdvks_ten}
                        </span>
                      )}
                      {chon && (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                          {tongSuat} suất · {chonTheoNgay.length} ngày
                        </span>
                      )}
                    </div>

                    {item.dvks_mota && (
                      <p className="mt-0.5 line-clamp-2 break-words text-xs text-on-surface-variant">
                        {item.dvks_mota}
                      </p>
                    )}

                    {(gioPhucVu || item.soluot_toi_da > 0) && (
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-outline">
                        {gioPhucVu && (
                          <span className="inline-flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px]">
                              schedule
                            </span>
                            {gioPhucVu}
                          </span>
                        )}
                        {item.soluot_toi_da > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px]">
                              groups
                            </span>
                            Tối đa {item.soluot_toi_da} suất/ngày
                          </span>
                        )}
                      </p>
                    )}

                    <p
                      className={`mt-1 text-sm font-semibold ${
                        gia === null ? "text-outline" : "text-primary"
                      }`}
                    >
                      {gia === null ? "Chưa có giá" : `${formatVnd(gia)} đ / suất`}
                    </p>
                  </div>
                </div>

                {ngayList.length > 0 ? (
                  <div className="mt-2 border-t border-outline-variant/60 pt-2">
                    <p className="text-xs text-on-surface-variant">Chọn ngày</p>

                    <ul className="mt-1 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:thin]">
                      {ngayList.map((ngay) => {
                        const trang = tinhTrangNgayDichVu(item, ngay, bayGio);
                        const daChonNgay = chonTheoNgay.find((row) => row.ngay === ngay);
                        const coPhong =
                          ngayDaChon && typeof ngayDaChon.has === "function"
                            ? ngayDaChon.has(ngay)
                            : false;
                        // L5: ngày chưa chọn phòng thì không mở chip — trừ dòng **đã chọn**
                        // (L7′: giữ dòng, để khách tự bỏ hoặc chọn lại phòng).
                        const thieuPhong = !coPhong && !daChonNgay;
                        const khoa = !trang.chonDuoc || gia === null || thieuPhong;

                        return (
                          <li key={ngay} className="shrink-0">
                            <button
                              type="button"
                              onClick={() => doi(item.dvks_ma, ngay, daChonNgay ? 0 : 1)}
                              disabled={khoa}
                              aria-pressed={Boolean(daChonNgay)}
                              aria-label={`${item.dvks_ten} ${nhanNgayNgan(ngay)}: ${
                                thieuPhong ? "chưa chọn khung giờ phòng" : trang.nhan
                              }${coPhong ? " (bạn đã chọn khung giờ phòng ngày này)" : ""}`}
                              title={
                                thieuPhong
                                  ? "Chọn khung giờ phòng ngày này trước"
                                  : trang.chonDuoc
                                    ? daChonNgay
                                      ? "Bấm để bỏ ngày này"
                                      : `Chọn 1 suất cho ${nhanNgayNgan(ngay)}`
                                    : trang.nhan
                              }
                              className={`flex min-h-[2.5rem] min-w-[4.5rem] flex-col items-start justify-center rounded-lg border px-2 py-1 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 ${
                                daChonNgay
                                  ? "border-primary bg-primary/10 text-primary"
                                  : "border-outline-variant text-on-surface hover:bg-surface-container-low"
                              } ${coPhong && !daChonNgay ? "ring-1 ring-inset ring-primary/30" : ""}`}
                            >
                              <span className="text-[11px] font-semibold">
                                {nhanNgayNgan(ngay)}
                                {daChonNgay ? ` · ×${daChonNgay.soLuong}` : ""}
                              </span>
                              <span
                                className={`text-[11px] ${
                                  trang.chonDuoc ? "text-on-surface-variant" : "text-error"
                                }`}
                              >
                                {thieuPhong ? "Chọn phòng trước" : trang.nhan}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>

                    {chonTheoNgay.map((row) => {
                      const toiDa = soLuongToiDaNgay(item, row.ngay, bayGio);
                      const trang = tinhTrangNgayDichVu(item, row.ngay, bayGio);
                      // L7′: ngày này vừa bị bỏ hết khung giờ phòng ⇒ giữ dòng, cảnh báo,
                      // không cho tăng thêm suất; gửi đơn sẽ bị chặn.
                      const thieuPhong =
                        typeof ngayDaChon?.has === "function" && !ngayDaChon.has(row.ngay);

                      return (
                        <div
                          key={row.ngay}
                          className={`mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-1.5 ${
                            thieuPhong
                              ? "border border-error/40 bg-error/5"
                              : "bg-surface-container-low"
                          }`}
                        >
                          <span className="min-w-0 text-xs text-on-surface-variant">
                            Ngày {nhanNgayNgan(row.ngay)} ·{" "}
                            {thieuPhong ? (
                              <span className="font-semibold text-error">
                                Chưa có khung giờ phòng — chọn phòng lại ngày này hoặc bỏ suất
                              </span>
                            ) : (
                              trang.nhan
                            )}
                          </span>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => doi(item.dvks_ma, row.ngay, row.soLuong - 1)}
                              aria-label={`Giảm suất ${item.dvks_ten} ngày ${nhanNgayNgan(row.ngay)}`}
                              title={
                                row.soLuong === 1 ? "Bấm để bỏ ngày này" : "Giảm số suất"
                              }
                              className="flex h-10 w-10 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition hover:bg-surface-container-lowest focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                              <span className="material-symbols-outlined text-[18px]">remove</span>
                            </button>

                            <span
                              aria-live="polite"
                              className="min-w-[2.5rem] text-center text-sm font-semibold text-on-surface"
                            >
                              {row.soLuong}
                            </span>

                            <button
                              type="button"
                              onClick={() => doi(item.dvks_ma, row.ngay, row.soLuong + 1)}
                              disabled={thieuPhong || row.soLuong >= toiDa}
                              title={
                                thieuPhong
                                  ? "Chọn khung giờ phòng ngày này trước"
                                  : undefined
                              }
                              aria-label={`Tăng suất ${item.dvks_ten} ngày ${nhanNgayNgan(row.ngay)}`}
                              className="flex h-10 w-10 items-center justify-center rounded-lg border border-outline-variant text-on-surface transition hover:bg-surface-container-lowest focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <span className="material-symbols-outlined text-[18px]">add</span>
                            </button>
                          </div>

                          {gia !== null && (
                            <span className="text-sm font-semibold text-primary">
                              {formatVnd(row.soLuong * gia)} đ
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-2 rounded-lg border border-dashed border-outline-variant px-2 py-1.5 text-xs text-on-surface-variant">
                    Chưa có lịch phục vụ theo ngày.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-3 py-4 text-sm text-on-surface-variant">
          Khu này chưa cập nhật dịch vụ.
        </p>
      )}

      <ChiTietDichVuModal
        dichVu={dangXem}
        khu={khu}
        soLuongTheoNgay={soLuongTheoNgay}
        ngayDaChon={ngayDaChon}
        onDong={dongPopup}
        onDoiChon={doi}
      />
    </section>
  );
};

export default ChonDichVu;
