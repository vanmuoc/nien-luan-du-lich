// src/components/hotel/tracuuphong/HopThoaiChiTietDichVu.jsx
import { useMemo, useState } from 'react';
import CenterModal from '../../common/CenterModal';
import TonDichVuKSBlock from '../dichvuks/TonDichVuKSBlock';
import { assetUrl } from '../../../config/assets';
import { formatVnd } from '../phong/phongShared';
import { moTaGioPhucVu } from '../../khachhang/datPhong';
import { useChiTietDichVuKS } from '../../../hooks/useChiTietDichVuKS';

/** `2026-12-18T10:16` → `18/12/2026 10:16`; chuỗi lạ giữ nguyên. */
const nhanThoiDiem = (value) => {
  const raw = String(value || '');
  const [ngay, gio] = raw.split('T');
  const [nam, thang, ngayTrongThang] = (ngay || '').split('-');
  if (!nam || !thang || !ngayTrongThang) return raw || '—';
  const phut = (gio || '').slice(0, 5);
  return `${ngayTrongThang}/${thang}/${nam}${phut ? ` ${phut}` : ''}`;
};

const ThongTin = ({ nhan, giaTri }) => (
  <div className="flex min-w-0 items-baseline gap-1">
    <dt className="shrink-0 text-on-surface-variant">{nhan}:</dt>
    <dd className="min-w-0 break-words font-medium text-on-surface">{giaTri}</dd>
  </div>
);

/**
 * Hộp thoại **chi tiết một dịch vụ** của khách sạn, mở từ thẻ xem trước trên bảng
 * “Dịch vụ còn chỗ” (UC-KS-TRACUU-01 §6 — `TON-30`).
 *
 * - Chỉ đọc: ảnh + thumbnail, giá hiện tại, bảng giá gần đây, giờ phục vụ, trần/ngày,
 *   khu, ngành/danh mục/loại, đánh giá + lượt xem/mua, mô tả, tồn 7 ngày.
 * - Dữ liệu lấy từ API hotel-only sẵn có (`/dich-vu-ks/:id`, `/:id/gia`,
 *   `/:id/hinh-anh`, `/:id/ton`) — **không** thêm endpoint, không DDL.
 * - `CenterModal size="lg"`: nổi giữa vùng nội dung, cao theo nội dung, trần
 *   `80dvh`, cuộn trong thân; `Esc`/nút ✕/bấm nền để đóng (FE-RSP-22/23, A11Y-04).
 *
 * @param {{
 *   isOpen: boolean,
 *   dvksMa: string,
 *   tenDuPhong?: string,
 *   onClose: () => void,
 * }} props
 */
const HopThoaiChiTietDichVu = ({ isOpen, dvksMa, tenDuPhong = '', onClose }) => {
  const [dangXem, setDangXem] = useState(0);
  const { chiTiet, gia, anh, ton, loiAnh, loiTon, loading, error, reload } =
    useChiTietDichVuKS(dvksMa, isOpen);

  const dv = chiTiet || {};
  const ten = dv.dvks_ten || tenDuPhong;
  const gio = moTaGioPhucVu(dv.dvks_khunggiobatdauphucvu, dv.dvks_khunggiothoiphucvu);
  const tran = Number(dv.dvks_soluotphucphutoidatrongngay) || 0;
  const danhGia = Number(dv.dvks_danhgia || 0);
  const luotXem = Number(dv.dvks_luotxem) || 0;
  const luotMua = Number(dv.dvks_luotmua) || 0;
  const giaMoiNhat = gia.length ? Number(gia[0].gdv_gia) || 0 : 0;
  const dsGia = useMemo(() => (gia || []).slice(0, 10), [gia]);
  const soGiaAn = Math.max(0, (gia?.length || 0) - dsGia.length);
  const phanLoai = [...new Set([dv.dmdvks_ten, dv.ndv_ten, dv.ldvks_ten].filter(Boolean))];

  const dsAnh = useMemo(() => {
    const ds = [];
    const daCo = new Set();
    for (const item of anh || []) {
      const link = String(item?.dvksha_link || '').trim();
      if (!link || daCo.has(link)) continue;
      daCo.add(link);
      ds.push({ link, mota: item.dvksha_mota || null });
    }
    const chinh = String(chiTiet?.anh_chinh || '').trim();
    if (chinh && !daCo.has(chinh)) ds.unshift({ link: chinh, mota: null });
    return ds;
  }, [anh, chiTiet]);

  const viTri = dsAnh.length ? Math.min(dangXem, dsAnh.length - 1) : 0;
  const anhDangXem = dsAnh[viTri];

  return (
    <CenterModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel={`Chi tiết dịch vụ ${ten || dvksMa}`.trim()}
      size="lg"
    >
      <div className="flex items-start justify-between gap-3 border-b border-outline-variant/70 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wide text-primary">
            {phanLoai[0] || 'Dịch vụ khách sạn'}
            {dvksMa ? ` · ${dvksMa}` : ''}
          </p>
          <h3 className="text-lg font-semibold leading-snug text-on-surface">
            {ten || 'Chi tiết dịch vụ'}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng chi tiết dịch vụ"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition hover:bg-surface-container-low focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            close
          </span>
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {loading ? (
          <div className="space-y-2" role="status" aria-label="Đang tải chi tiết dịch vụ">
            <div className="aspect-[16/10] w-full animate-pulse rounded-xl bg-surface-container" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-surface-container" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-surface-container" />
            <p className="text-xs text-on-surface-variant">Đang tải chi tiết dịch vụ…</p>
          </div>
        ) : error ? (
          <div className="rounded-lg bg-error-container p-3 text-sm text-on-error-container">
            <p>{error.message || 'Không tải được chi tiết dịch vụ.'}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-2 min-h-9 rounded-lg border border-on-error-container/40 px-3 font-semibold"
            >
              Thử lại
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              {anhDangXem ? (
                <div className="overflow-hidden rounded-xl border border-outline-variant/60 bg-surface-container-low">
                  <img
                    src={assetUrl(anhDangXem.link)}
                    alt={anhDangXem.mota || `Ảnh dịch vụ ${ten}`.trim()}
                    className="aspect-[16/10] w-full object-contain"
                  />
                </div>
              ) : (
                <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-outline-variant bg-surface-container-low text-outline">
                  <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                    image
                  </span>
                  <span className="text-xs">
                    {loiAnh ? 'Không tải được thư viện ảnh' : 'Chưa có ảnh'}
                  </span>
                </div>
              )}

              {dsAnh.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {dsAnh.map((item, index) => (
                    <button
                      key={`${item.link}-${index}`}
                      type="button"
                      onClick={() => setDangXem(index)}
                      aria-label={`Xem ảnh ${index + 1} trên ${dsAnh.length}`}
                      aria-pressed={index === viTri}
                      className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                        index === viTri
                          ? 'border-primary'
                          : 'border-transparent opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={assetUrl(item.link)}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              <ThongTin
                nhan="Giá mới nhất"
                giaTri={
                  giaMoiNhat > 0 ? (
                    <span className="font-semibold text-primary">{formatVnd(giaMoiNhat)} đ</span>
                  ) : (
                    'Chưa có giá'
                  )
                }
              />
              <ThongTin nhan="Phục vụ" giaTri={gio || 'Chưa khai giờ'} />
              <ThongTin
                nhan="Giới hạn"
                giaTri={tran > 0 ? `${tran} lượt/ngày` : 'Không giới hạn'}
              />
              <ThongTin nhan="Khu phục vụ" giaTri={dv.khu_ten || 'Chưa gán khu'} />
              <ThongTin
                nhan="Phân loại"
                giaTri={phanLoai.length ? phanLoai.join(' · ') : 'Chưa phân loại'}
              />
              <ThongTin
                nhan="Đánh giá"
                giaTri={danhGia > 0 ? `${danhGia.toFixed(1)}/5` : 'Chưa có đánh giá'}
              />
              <ThongTin nhan="Lượt xem" giaTri={`${luotXem}`} />
              <ThongTin nhan="Lượt mua" giaTri={`${luotMua}`} />
            </dl>

            <section>
              <h4 className="text-sm font-semibold text-on-surface">Mô tả</h4>
              {dv.dvks_mota ? (
                <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-on-surface-variant">
                  {dv.dvks_mota}
                </p>
              ) : (
                <p className="mt-1 text-sm text-on-surface-variant">Chưa có mô tả.</p>
              )}
            </section>

            <section>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold text-on-surface">Bảng giá gần đây</h4>
                <span className="text-[11px] text-outline">Mới nhất trước</span>
              </div>
              {dsGia.length === 0 ? (
                <p className="mt-1 text-sm text-on-surface-variant">Chưa có mốc giá.</p>
              ) : (
                <>
                  <ul className="mt-1 divide-y divide-outline-variant/40 rounded-lg border border-outline-variant/60">
                    {dsGia.map((moc) => (
                      <li
                        key={moc.gdv_ma}
                        className="flex flex-wrap items-baseline justify-between gap-2 px-3 py-1.5 text-sm"
                      >
                        <span className="text-on-surface-variant">
                          {nhanThoiDiem(moc.gdv_thoidiem)}
                        </span>
                        <span className="font-semibold text-on-surface">
                          {formatVnd(moc.gdv_gia)} đ
                        </span>
                      </li>
                    ))}
                  </ul>
                  {soGiaAn > 0 && (
                    <p className="mt-1 text-[11px] text-outline">và {soGiaAn} mốc giá trước</p>
                  )}
                </>
              )}
            </section>

            <TonDichVuKSBlock ton={ton} loading={false} error={loiTon} onRetry={reload} />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/70 px-4 py-3">
        <p className="min-w-0 text-xs text-on-surface-variant">
          Chỉ để xem — mọi thay đổi làm ở trang quản lý dịch vụ.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/hotel/dich-vu"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-outline-variant px-3 text-xs font-semibold text-on-surface transition hover:bg-surface-container-low focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            Mở trang quản lý
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              open_in_new
            </span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="min-h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-on-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            Đóng
          </button>
        </div>
      </div>
    </CenterModal>
  );
};

export default HopThoaiChiTietDichVu;
