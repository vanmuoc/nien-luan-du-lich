// src/components/hotel/tracuuphong/PanelChiTietO.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { copyText } from '../../../utils/clipboard';
import { TRANG_THAI_O, TRANG_THAI_NHAN, chuoiTinhTrang, gioPhut, nhanNhan } from '../../../utils/traCuuPhong';
import { formatNgay, formatThoiDiem } from '../../../utils/donDatPhong';
import { lyDoKhoaNhan, moTaCuaSoNhan, NHAN_GIOI_TINH, NHAN_LOAI_GIAY_TO } from '../../../utils/leTan';

const NHAN_TRANG_THAI = {
  [TRANG_THAI_O.TRONG]: 'Còn trống',
  [TRANG_THAI_O.DA_BAN]: 'Đã bán',
  [TRANG_THAI_O.GIU_CHO]: 'Đang giữ chỗ',
  [TRANG_THAI_O.KHONG_BAN]: 'Không bán',
  [TRANG_THAI_O.LOI_CAU_HINH]: 'Lỗi cấu hình',
  [TRANG_THAI_O.VO_HIEU]: 'Vô hiệu',
};

const LOP_TRANG_THAI = {
  [TRANG_THAI_O.TRONG]: 'bg-tertiary-fixed/60 text-on-tertiary-fixed',
  [TRANG_THAI_O.DA_BAN]: 'bg-error-container text-on-error-container',
  [TRANG_THAI_O.GIU_CHO]: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  [TRANG_THAI_O.KHONG_BAN]: 'bg-surface-container text-on-surface-variant',
  [TRANG_THAI_O.LOI_CAU_HINH]: 'bg-error-container text-on-error-container',
  [TRANG_THAI_O.VO_HIEU]: 'bg-surface-container-high text-on-surface-variant',
};

const LOP_NUT_CHINH =
  'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-primary-container px-3 text-label-md font-semibold text-on-primary hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50';

const LOP_NUT_HUY =
  'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-error/50 px-3 text-label-md font-semibold text-error hover:bg-error-container/40 disabled:cursor-not-allowed disabled:opacity-50';

/** Nhãn nhỏ phía trên từng nhóm thông tin trong khối "Đơn đang chiếm ô này". */
const LOP_NHAN_NHOM = 'text-[11px] font-semibold uppercase tracking-wide text-outline';

/**
 * Một ô nhãn–giá trị của khối đơn: nhãn nhỏ phía trên, giá trị đậm phía dưới.
 * `rong` cho giá trị dài (cửa sổ nhận phòng, tên khách, ghi chú) chiếm cả hai cột.
 * Chỉ dùng bên trong `<dl>` — `<div>` bọc `<dt>`/`<dd>` là hợp lệ từ HTML 5.2.
 */
const MucThongTin = ({ nhan, children, rong = false, lopGiaTri = 'text-on-surface' }) => (
  <div
    className={`min-w-0 rounded-lg bg-surface-container-low px-2.5 py-2 ${
      rong ? 'col-span-full' : ''
    }`}
  >
    <dt className="text-[11px] font-semibold uppercase tracking-wide text-outline">{nhan}</dt>
    <dd className={`mt-0.5 break-words text-sm font-semibold leading-snug ${lopGiaTri}`}>
      {children}
    </dd>
  </div>
);

/** Nội dung chi tiết một ô — dùng chung cho panel nổi (< 2560px) và panel cạnh (≥ 2560px). */
export const NoiDungChiTiet = ({
  chiTiet,
  loading = false,
  error = '',
  onThuLai,
  onNhan,
  onTra,
  onHuyNhan,
  onHuyTra,
  onVoHieu,
  onMoLai,
  xuLy = '',
  xuLyVoHieu = '',
  dangTaiSuat = false,
}) => {
  // Khoá của ô đang mở: trạng thái "đã sao chép" chỉ đúng cho đúng ô đó.
  const khoa = `${chiTiet?.phong?.phong_ma ?? ''}|${chiTiet?.kg?.kg_ma ?? ''}|${
    chiTiet?.ngay ?? ''
  }`;
  const [daChepKhoa, setDaChepKhoa] = useState('');
  const daChep = Boolean(khoa) && daChepKhoa === khoa;

  if (loading && !chiTiet) {
    return (
      <div className="space-y-3 p-4">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-16 animate-pulse rounded-lg bg-surface-container" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3 p-4">
        <p className="rounded-lg bg-error-container p-3 text-body-sm text-on-error-container">
          {error}
        </p>
        <button
          type="button"
          onClick={onThuLai}
          className="min-h-11 rounded-lg border border-outline-variant px-3 text-label-md font-semibold text-on-surface hover:bg-surface-container-low"
        >
          Thử lại
        </button>
      </div>
    );
  }

  if (!chiTiet) {
    return (
      <p className="p-4 text-body-sm text-outline">
        Bấm một ô trên lưới để xem chi tiết phòng, khung giờ và đơn đang chiếm.
      </p>
    );
  }

  const { phong, kg, don } = chiTiet;
  const daThanhToan = don?.hdks_trangthai_tt === 'DA_THANH_TOAN';
  const chuoi = chuoiTinhTrang(chiTiet);
  const trangThaiNhan = nhanNhan(chiTiet);
  const choNhan =
    chiTiet.nhan_trang_thai === TRANG_THAI_NHAN.CHUA_NHAN ||
    chiTiet.nhan_trang_thai === TRANG_THAI_NHAN.QUA_GIO;
  const dangO = chiTiet.nhan_trang_thai === TRANG_THAI_NHAN.DANG_O;
  const daTra = chiTiet.nhan_trang_thai === TRANG_THAI_NHAN.DA_TRA;
  // Cửa sổ nhận phòng của **cả suất** do BE suy ra bằng giờ server (`CI-30`).
  const nhanDuoc = chiTiet.nhan_duoc !== false;
  const cuaSoNhan = moTaCuaSoNhan(chiTiet);
  const lyDoNhan = lyDoKhoaNhan(chiTiet);
  const coThaoTac = Boolean(onNhan || onTra || onHuyNhan || onHuyTra);
  const khoaThaoTac = Boolean(xuLy) || dangTaiSuat;
  // Vô hiệu / mở lại (`VH-01`, `VH-06`, `VH-09..VH-12`): vô hiệu là trạng thái **của ô**
  // (phòng × khung giờ). Panel thao tác trên đúng khung giờ đang xem, và phải biết ô này nghỉ
  // do chính phòng hay do phòng đại diện của nhóm — mở lại sai chỗ thì BE trả `409`.
  const laPhongCon = phong.phong_ban_ma !== phong.phong_ma;
  const voHieuTheoNhom = laPhongCon && chiTiet.nhom_vo_hieu === true;
  const voHieuRieng = chiTiet.vo_hieu_rieng === true;
  const dangVoHieu = chiTiet.vo_hieu === true;
  const coThaoTacVoHieu = Boolean(onVoHieu || onMoLai);
  // Khách lưu trú **thực tế của đúng suất** (`TON-28`) — mỗi khách đủ 7 trường khai lúc check-in.
  const khachCuaSuat = Array.isArray(don?.checkin?.khach) ? don.checkin.khach : [];
  const soKhachKhai = Number(don?.checkin?.so_khach) || 0;
  /** Suất của đúng ô đang xem — panel chỉ có `don`, cần thêm phòng để báo lỗi/khoá nút. */
  const suatCuaO = don
    ? {
        ...don,
        phong_so: phong.phong_so,
        phong_ma: phong.phong_ma,
        // Cửa sổ nhận phòng nằm ở cấp `data` của chi tiết ô (`TON-26`), không nằm trong `don`.
        nhan_tu: chiTiet.nhan_tu ?? null,
        nhan_den: chiTiet.nhan_den ?? null,
        nhan_duoc: chiTiet.nhan_duoc ?? null,
        ly_do_khoa: chiTiet.ly_do_khoa ?? null,
      }
    : null;

  const chep = async (value) => {
    const xong = await copyText(value);
    if (!xong) return;
    setDaChepKhoa(khoa);
    setTimeout(() => setDaChepKhoa(''), 2000);
  };

  return (
    <div className="space-y-4 p-4">
      <div className="min-w-0">
        <p className="text-label-sm font-label-sm text-outline">Phòng · Khung giờ · Ngày</p>
        <h3 className="mt-0.5 truncate text-headline-sm font-bold text-on-surface">
          {phong.phong_so || phong.phong_ten} · {kg.kg_ten}
        </h3>
        <p className="text-body-sm text-on-surface-variant">
          {phong.phong_ban_ten} · {phong.khu_ten} · Tầng {phong.tang_ten}
        </p>
        <p className="text-body-sm text-on-surface-variant">
          {formatNgay(chiTiet.ngay)} · {kg.gio}
          {kg.qua_dem ? ' (+1)' : ''}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full px-3 py-1 text-label-sm font-semibold ${
            LOP_TRANG_THAI[chiTiet.trang_thai] || LOP_TRANG_THAI[TRANG_THAI_O.KHONG_BAN]
          }`}
        >
          {NHAN_TRANG_THAI[chiTiet.trang_thai] || '—'}
        </span>
        {chiTiet.trang_thai === TRANG_THAI_O.DA_BAN && trangThaiNhan && (
          <span className="text-body-sm font-semibold text-on-surface">{trangThaiNhan}</span>
        )}
      </div>

      {chiTiet.trang_thai === TRANG_THAI_O.LOI_CAU_HINH && (
        <p className="rounded-lg bg-error-container p-3 text-body-sm text-on-error-container">
          Bảng giá khai {chiTiet.tran} suất nhưng nhóm chỉ có {chiTiet.so_phong_vat_ly} phòng vật
          lý nên bị chặn bán. Sửa `so_luong` ở bảng giá của phòng để mở lại.
        </p>
      )}

      {coThaoTacVoHieu && (
        <section className="space-y-2 rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-3">
          <p className="text-label-sm font-label-sm text-outline">Bán phòng</p>

          {dangVoHieu ? (
            <>
              <p className="rounded-lg bg-surface-container-high px-3 py-2 text-body-sm font-semibold text-on-surface-variant">
                {`Khung giờ ${kg.kg_ten} đang vô hiệu — khách không đặt được ô này.`}{' '}
                {voHieuTheoNhom
                  ? `Do phòng đại diện ${phong.phong_ban_ten} vô hiệu khung giờ này nên cả nhóm cùng nghỉ; mở lại ở phòng đại diện.`
                  : voHieuRieng
                    ? `Chỉ phòng ${phong.phong_so || phong.phong_ten} nghỉ khung giờ này; các khung giờ khác vẫn bán bình thường.`
                    : ''}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {onMoLai && voHieuRieng && (
                  <button
                    type="button"
                    onClick={() => onMoLai(phong.phong_ma, kg.kg_ma)}
                    disabled={Boolean(xuLyVoHieu)}
                    className={LOP_NUT_CHINH}
                  >
                    <span className="material-symbols-outlined text-[18px]">play_circle</span>
                    Mở lại khung giờ này
                  </button>
                )}
                {onMoLai && voHieuTheoNhom && (
                  <button
                    type="button"
                    onClick={() => onMoLai(phong.phong_ban_ma, kg.kg_ma)}
                    disabled={Boolean(xuLyVoHieu)}
                    title={`Mở lại khung giờ ${kg.kg_ten} ở phòng đại diện ${phong.phong_ban_ten}`}
                    className={LOP_NUT_CHINH}
                  >
                    <span className="material-symbols-outlined text-[18px]">play_circle</span>
                    Mở lại khung giờ này (nhóm)
                  </button>
                )}
                {onMoLai && voHieuRieng && (
                  <button
                    type="button"
                    onClick={() => onMoLai(phong.phong_ma)}
                    disabled={Boolean(xuLyVoHieu)}
                    title="Mở lại mọi khung giờ của phòng này"
                    className={LOP_NUT_HUY}
                  >
                    <span className="material-symbols-outlined text-[18px]">restart_alt</span>
                    Mở lại cả phòng
                  </button>
                )}
                {onMoLai && voHieuTheoNhom && laPhongCon && (
                  <button
                    type="button"
                    onClick={() => onMoLai(phong.phong_ban_ma)}
                    disabled={Boolean(xuLyVoHieu)}
                    title={`Mở lại mọi khung giờ của phòng đại diện ${phong.phong_ban_ten}`}
                    className={LOP_NUT_HUY}
                  >
                    <span className="material-symbols-outlined text-[18px]">restart_alt</span>
                    Mở lại cả nhóm
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <p className="text-body-sm text-on-surface-variant">
                Vô hiệu từ hôm nay: khách không đặt được nữa. Vô hiệu đúng một khung giờ thì các
                khung giờ còn lại vẫn bán bình thường; còn đơn từ hôm nay của khung giờ định vô
                hiệu thì chưa vô hiệu được.
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {onVoHieu && (
                  <button
                    type="button"
                    onClick={() => onVoHieu(phong.phong_ma, kg.kg_ma, kg.kg_ten)}
                    disabled={Boolean(xuLyVoHieu)}
                    className={LOP_NUT_HUY}
                  >
                    <span className="material-symbols-outlined text-[18px]">block</span>
                    Vô hiệu khung giờ này
                  </button>
                )}
                {onVoHieu && (
                  <button
                    type="button"
                    onClick={() => onVoHieu(phong.phong_ma)}
                    disabled={Boolean(xuLyVoHieu)}
                    title="Vô hiệu mọi khung giờ của phòng này"
                    className={LOP_NUT_HUY}
                  >
                    <span className="material-symbols-outlined text-[18px]">do_not_disturb_on</span>
                    Vô hiệu cả phòng
                  </button>
                )}
                {onVoHieu && laPhongCon && (
                  <button
                    type="button"
                    onClick={() => onVoHieu(phong.phong_ban_ma, null, '', true)}
                    disabled={Boolean(xuLyVoHieu)}
                    title={`Vô hiệu cả nhóm ${phong.phong_ban_ten} — khách không còn thấy nhóm này`}
                    className={LOP_NUT_HUY}
                  >
                    <span className="material-symbols-outlined text-[18px]">visibility_off</span>
                    Vô hiệu cả nhóm
                  </button>
                )}
              </div>
            </>
          )}

          {xuLyVoHieu && <p className="text-[11px] text-outline">Đang cập nhật trạng thái…</p>}
        </section>
      )}

      {don ? (
        <section className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-3">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
            <div className="min-w-0">
              <p className={LOP_NHAN_NHOM}>Đơn đang chiếm ô này</p>
              <p className="mt-0.5 break-words text-lg font-bold leading-tight text-on-surface">
                {don.hdks_ma}
              </p>
            </div>
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                daThanhToan
                  ? 'bg-tertiary-fixed/60 text-on-tertiary-fixed'
                  : 'bg-secondary-fixed text-on-secondary-fixed-variant'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">
                {daThanhToan ? 'check_circle' : 'schedule'}
              </span>
              {daThanhToan ? 'Đã thanh toán' : 'Chưa thanh toán'}
            </span>
          </div>

          <div className="mt-3 rounded-lg bg-surface-container-low px-3 py-2">
            <p className={LOP_NHAN_NHOM}>Khách đặt</p>
            <p className="mt-0.5 break-words text-sm font-semibold text-on-surface">
              {don.hdks_tenkhach || '—'}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-outline">
                SĐT
              </span>
              {don.hdks_sdt ? (
                <>
                  <a
                    href={`tel:${don.hdks_sdt}`}
                    className="text-sm font-semibold text-primary hover:underline"
                  >
                    {don.hdks_sdt}
                  </a>
                  <button
                    type="button"
                    onClick={() => chep(don.hdks_sdt)}
                    className="rounded-md border border-outline-variant px-2 py-1 text-[11px] font-semibold text-on-surface hover:bg-surface-container"
                  >
                    Sao chép
                  </button>
                </>
              ) : (
                <span className="text-sm text-on-surface">—</span>
              )}
            </div>
          </div>

          <div className="mt-3 border-t border-outline-variant/50 pt-3">
            <p className={LOP_NHAN_NHOM}>Thông tin đơn</p>
            <dl className="mt-1.5 grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(8.5rem,1fr))]">
              <MucThongTin nhan="Lập lúc">
                {formatThoiDiem(don.hdks_thoidiemlaphd) || '—'}
              </MucThongTin>
              {!daThanhToan && (
                <MucThongTin nhan="Giữ chỗ đến">
                  {gioPhut(don.hdks_hanthanhtoan) || '—'}
                </MucThongTin>
              )}
              <MucThongTin nhan="Số phòng vật lý">
                {don.so_phong_vat_ly_cua_don ?? '—'}
              </MucThongTin>
              <MucThongTin nhan="Tổng suất (phòng × ngày)">
                {don.so_phong_cua_don ?? '—'}
              </MucThongTin>
            </dl>
          </div>

          <div className="mt-3 border-t border-outline-variant/50 pt-3">
            <p className={LOP_NHAN_NHOM}>
              Suất {don.don_vi ?? '—'} · nhận / trả phòng
            </p>
            <dl className="mt-1.5 grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(8.5rem,1fr))]">
              {cuaSoNhan && (
                <MucThongTin
                  nhan="Cửa sổ nhận phòng"
                  rong
                  lopGiaTri={nhanDuoc ? 'text-on-surface' : 'text-error'}
                >
                  {cuaSoNhan}
                </MucThongTin>
              )}
              <MucThongTin
                nhan="Nhận phòng"
                lopGiaTri={don.checkin ? 'text-tertiary' : 'text-on-surface-variant'}
              >
                {don.checkin
                  ? `${formatThoiDiem(don.checkin.luc) || '—'} · ${don.checkin.so_khach} khách`
                  : 'Chưa nhận phòng'}
              </MucThongTin>
              <MucThongTin
                nhan="Trả phòng"
                lopGiaTri={don.checkout ? 'text-on-surface' : 'text-on-surface-variant'}
              >
                {don.checkout
                  ? formatThoiDiem(don.checkout.luc) || '—'
                  : don.checkin
                    ? 'Đang ở'
                    : '—'}
              </MucThongTin>
              {don.checkin?.ghi_chu && (
                <MucThongTin nhan="Ghi chú nhận phòng" rong>
                  {don.checkin.ghi_chu}
                </MucThongTin>
              )}
              {don.checkout?.ghi_chu && (
                <MucThongTin nhan="Ghi chú trả phòng" rong>
                  {don.checkout.ghi_chu}
                </MucThongTin>
              )}
            </dl>
          </div>

          {don.checkin && (
            <div className="mt-3 border-t border-outline-variant/50 pt-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                <p className={LOP_NHAN_NHOM}>Khách lưu trú</p>
                <p className="text-[11px] font-normal text-outline">
                  {khachCuaSuat.length > 0
                    ? `${khachCuaSuat.length} khách đã khai · khách #1 là người đại diện`
                    : `Khai nhận ${soKhachKhai} khách`}
                </p>
              </div>

              {khachCuaSuat.length === 0 ? (
                <p className="mt-1.5 rounded-lg border border-dashed border-outline-variant px-3 py-2 text-body-sm text-outline">
                  Suất này chưa khai báo khách lưu trú.
                </p>
              ) : (
                <ul className="mt-1.5 space-y-2">
                  {khachCuaSuat.map((nguoi, index) => (
                    <li
                      key={`${nguoi.stt ?? index}-${nguoi.so_giay_to ?? ''}`}
                      className="rounded-lg border border-outline-variant/60 p-2.5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                        <p className="min-w-0 break-words text-sm font-semibold text-on-surface">
                          Khách {nguoi.stt || index + 1} · {nguoi.ho_ten || '—'}
                        </p>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-semibold text-on-surface-variant">
                          <span
                            className="material-symbols-outlined text-[13px]"
                            aria-hidden="true"
                          >
                            person
                          </span>
                          {NHAN_GIOI_TINH[nguoi.gioi_tinh] || nguoi.gioi_tinh || '—'}
                        </span>
                      </div>

                      <dl className="mt-1.5 grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(8.5rem,1fr))]">
                        <MucThongTin nhan="Loại giấy tờ">
                          {NHAN_LOAI_GIAY_TO[nguoi.loai_giay_to] || nguoi.loai_giay_to || '—'}
                        </MucThongTin>
                        <MucThongTin nhan="Số giấy tờ">{nguoi.so_giay_to || '—'}</MucThongTin>
                        <MucThongTin nhan="Ngày sinh">
                          {nguoi.ngay_sinh ? formatNgay(nguoi.ngay_sinh) : '—'}
                        </MucThongTin>
                        <MucThongTin nhan="Giới tính">
                          {NHAN_GIOI_TINH[nguoi.gioi_tinh] || nguoi.gioi_tinh || '—'}
                        </MucThongTin>
                        <MucThongTin nhan="Quốc tịch">{nguoi.quoc_tich || '—'}</MucThongTin>
                        <MucThongTin nhan="Quê quán" rong>
                          {nguoi.que_quan || '—'}
                        </MucThongTin>
                        <MucThongTin nhan="Thường trú" rong>
                          {nguoi.thuong_tru || '—'}
                        </MucThongTin>
                      </dl>
                    </li>
                  ))}
                </ul>
              )}

              {khachCuaSuat.length > 0 && soKhachKhai > khachCuaSuat.length && (
                <p className="mt-1.5 rounded-lg bg-error-container px-2.5 py-1.5 text-[11px] font-semibold text-on-error-container">
                  Khai nhận phòng {soKhachKhai} khách nhưng mới khai báo {khachCuaSuat.length} —
                  bổ sung trong chi tiết đơn.
                </p>
              )}
            </div>
          )}

          <Link
            to={`/hotel/dat-phong/${don.hdks_ma}`}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary-container px-3 text-label-md font-semibold text-on-primary hover:bg-primary"
          >
            <span className="material-symbols-outlined text-[18px]">open_in_new</span>
            Mở đơn {don.hdks_ma}
          </Link>
        </section>
      ) : (
        <p className="rounded-lg border border-dashed border-outline-variant p-3 text-body-sm text-outline">
          Ô này chưa có đơn nào chiếm.
        </p>
      )}

      {coThaoTac && don && chiTiet.trang_thai === TRANG_THAI_O.DA_BAN && (
        <section className="space-y-2 rounded-xl border border-primary/30 bg-primary-container/10 p-3">
          <p className="text-label-sm font-label-sm text-outline">Thao tác lễ tân</p>
          <p className="text-body-sm text-on-surface">
            {trangThaiNhan || 'Đã bán'}
            {don.don_vi ? ` · suất ${don.don_vi}` : ''}
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {choNhan && onNhan && (
              <button
                type="button"
                onClick={() => onNhan(suatCuaO)}
                disabled={khoaThaoTac || !nhanDuoc}
                title={nhanDuoc ? undefined : lyDoNhan || 'Chưa tới cửa sổ nhận phòng'}
                className={LOP_NUT_CHINH}
              >
                <span className="material-symbols-outlined text-[18px]">login</span>
                Nhận phòng
              </button>
            )}
            {dangO && onTra && (
              <button
                type="button"
                onClick={() => onTra(suatCuaO)}
                disabled={khoaThaoTac}
                className={LOP_NUT_CHINH}
              >
                <span className="material-symbols-outlined text-[18px]">logout</span>
                Trả phòng
              </button>
            )}
            {dangO && onHuyNhan && (
              <button
                type="button"
                onClick={() => onHuyNhan(suatCuaO)}
                disabled={khoaThaoTac}
                className={LOP_NUT_HUY}
              >
                <span className="material-symbols-outlined text-[18px]">undo</span>
                Huỷ nhận phòng
              </button>
            )}
            {daTra && onHuyTra && (
              <button
                type="button"
                onClick={() => onHuyTra(suatCuaO)}
                disabled={khoaThaoTac}
                className={LOP_NUT_HUY}
              >
                <span className="material-symbols-outlined text-[18px]">undo</span>
                Huỷ trả phòng
              </button>
            )}
            {!choNhan && !dangO && !daTra && (
              <p className="text-body-sm text-on-surface-variant">
                Không có thao tác nhận/trả cho suất này.
              </p>
            )}
          </div>

          {choNhan && !nhanDuoc && (
            <p className="rounded-lg bg-error-container px-3 py-2 text-body-sm font-semibold text-on-error-container">
              {lyDoNhan || 'Chưa tới cửa sổ nhận phòng của suất này.'}
            </p>
          )}

          {dangTaiSuat && (
            <p className="text-[11px] text-outline">Đang tải suất phòng của đơn…</p>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={() => chep(chuoi)}
        disabled={!chuoi}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-outline-variant px-3 text-label-md font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-50"
      >
        <span className="material-symbols-outlined text-[18px]">
          {daChep ? 'check' : 'content_copy'}
        </span>
        {daChep ? 'Đã sao chép' : 'Sao chép tình trạng'}
      </button>
    </div>
  );
};

/**
 * Popup chi tiết ô cho màn < 2560px: **nổi giữa vùng nội dung** (mobile và desktop),
 * cao theo nội dung với trần 80dvh — FE-RSP-23.
 * (≥ 2560px dùng panel cạnh bảng — xem `TraCuuPhong.jsx`.)
 */
const PanelChiTietO = ({ open, onClose, children }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-y-0 right-0 z-40 flex items-center justify-center 4xl:hidden"
      style={{ left: "var(--sidebar-offset, 0px)" }}
    >
      <button
        type="button"
        aria-label="Đóng chi tiết"
        onClick={onClose}
        className="absolute inset-0 bg-inverse-surface/40"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Chi tiết ô phòng"
        className="relative flex max-h-[80dvh] w-full max-w-[min(92vw,28rem)] flex-col overflow-y-auto rounded-2xl bg-surface-container-lowest shadow-xl sm:max-w-[min(80%,28rem)]"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-outline-variant/60 bg-surface-container-lowest px-4 py-3">
          <h2 className="min-w-0 truncate text-label-md font-bold text-on-surface">
            Chi tiết ô phòng
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-outline hover:bg-surface-container-low hover:text-on-surface sm:h-9 sm:w-9"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export default PanelChiTietO;


