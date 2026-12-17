// src/components/danhgia/KhoiDanhGiaDon.jsx
import { useState } from 'react';
import SaoDanhGia from './SaoDanhGia';
import AnhDanhGia from './AnhDanhGia';
import ChonAnhDanhGia from './ChonAnhDanhGia';
import { toApiError } from '../../config/http';
import { formatNgay, formatThoiDiem } from '../../utils/donDatPhong';

const O_NHAP =
  'min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary';

/** Số ảnh tối đa của **một** nhận xét (DG-12). */
const TOI_DA_ANH = 5;

/** Ba loại mục đánh giá trong một đơn: phòng, dịch vụ, tiêu chí khách sạn. */
const LOAI_MUC = { phong: 'phong', dichvu: 'dichvu', tieuchi: 'tieuchi' };

/** Khoá một mục trong state nháp — mỗi đối tượng một khoá. */
function khoaMuc(loai, item) {
  if (loai === 'phong') return `${LOAI_MUC.phong}:${item.phong_ma}`;
  if (loai === 'dichvu') return `${LOAI_MUC.dichvu}:${item.dvks_ma}`;
  return `${LOAI_MUC.tieuchi}:${item.loai}`;
}

/**
 * Nhãn mục chờ đánh giá: phòng chỉ hiện danh mục (BE ẩn tên/số phòng vật lý với khách),
 * dịch vụ hiện tên, tiêu chí hiện "Vệ sinh"/"Phục vụ".
 */
function nhanMuc(loai, item) {
  if (loai === 'phong') return item.dmp_ten ? `Phòng ${item.dmp_ten}` : 'Phòng đã đặt';
  if (loai === 'dichvu') return item.dvks_ten || 'Dịch vụ';
  return item.ten || (item.loai === 'VESINH' ? 'Vệ sinh' : 'Phục vụ');
}

/** Ngày mốc của mục: ngày trả (phòng), ngày dùng muộn nhất (dịch vụ), hoặc ghi chú chung. */
function ngayMuc(loai, item) {
  if (loai === 'phong') return item.ngay_tra ? `Ngày trả ${formatNgay(item.ngay_tra)}` : '';
  if (loai === 'dichvu') return item.ngay ? `Ngày dùng ${formatNgay(item.ngay)}` : '';
  return 'Đánh giá chung cho cả khách sạn';
}

/** Huỷ object URL của ảnh đã chọn để không giữ bộ nhớ ảnh. */
function thuHoiAnh(danhSach) {
  (danhSach || []).forEach((item) => URL.revokeObjectURL(item.preview));
}

/**
 * Một mục chờ đánh giá: chọn sao + ô nhận xét + chọn ảnh.
 *
 * Khai báo ngoài `KhoiDanhGiaDon` để không bị tạo lại mỗi lần render — nếu khai báo
 * bên trong, React coi là component mới và remount `textarea`, mất focus khi gõ.
 */
const MucCho = ({ loai, item, giaTri, onSao, onNoiDung, onAnh, dangGui }) => (
  <li className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest px-3 py-3 sm:px-4">
    <p className="text-sm font-semibold text-on-surface">{nhanMuc(loai, item)}</p>
    <p className="text-xs text-on-surface-variant">{ngayMuc(loai, item)}</p>
    <SaoDanhGia
      className="mt-1"
      giaTri={giaTri?.sao || 0}
      onChange={(sao) => onSao(sao)}
      nhan={`Số sao cho ${nhanMuc(loai, item)}`}
    />
    <textarea
      value={giaTri?.noiDung || ''}
      onChange={(event) => onNoiDung(event.target.value)}
      rows={3}
      maxLength={1000}
      placeholder="Chia sẻ cảm nhận của bạn (không bắt buộc)"
      className={`${O_NHAP} mt-1 resize-y`}
    />
    <ChonAnhDanhGia
      anh={giaTri?.anh || []}
      onDoi={(anh) => onAnh(anh)}
      toiDa={TOI_DA_ANH}
      disabled={dangGui}
    />
  </li>
);

/** Thẻ một nhận xét đã gửi (chỉ đọc) + ảnh + phản hồi của khách sạn. */
const NhanXetDaGui = ({ loai, item, anhMoi, onAnh, onGuiAnh, dangGuiAnh }) => {
  const daCo = Array.isArray(item.hinh_anh) ? item.hinh_anh.length : 0;
  const conCho = TOI_DA_ANH - daCo;

  return (
    <li className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest px-3 py-3 sm:px-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-on-surface">{nhanMuc(loai, item)}</p>
          <p className="text-xs text-on-surface-variant">{ngayMuc(loai, item)}</p>
        </div>
        <div className="flex flex-col items-end gap-0.5">
          <SaoDanhGia giaTri={item.sao || 0} />
          <span className="text-xs text-on-surface-variant">{formatThoiDiem(item.thoi_diem)}</span>
        </div>
      </div>

      {item.noi_dung ? (
        <p className="mt-1.5 whitespace-pre-line break-words text-sm text-on-surface">
          {item.noi_dung}
        </p>
      ) : null}

      <AnhDanhGia danhSach={item.hinh_anh} kichThuoc="sm" className="mt-2" />

      {item.phan_hoi ? (
        <div className="mt-2 rounded-lg border-l-4 border-primary/60 bg-primary-container/10 px-3 py-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Phản hồi từ khách sạn
            {item.phan_hoi_thoidiem ? ` · ${formatThoiDiem(item.phan_hoi_thoidiem)}` : ''}
          </p>
          <p className="mt-0.5 whitespace-pre-line break-words text-sm text-on-surface">
            {item.phan_hoi}
          </p>
        </div>
      ) : (
        <p className="mt-2 text-xs italic text-on-surface-variant">Khách sạn chưa phản hồi.</p>
      )}

      {conCho > 0 ? (
        <div className="mt-2 border-t border-outline-variant/60 pt-2">
          <p className="text-xs text-on-surface-variant">
            Thêm ảnh cho nhận xét này (còn {conCho}/{TOI_DA_ANH} ảnh).
          </p>
          <ChonAnhDanhGia
            anh={anhMoi}
            onDoi={(anh) => onAnh(anh)}
            toiDa={conCho}
            disabled={Boolean(dangGuiAnh)}
          />
          {anhMoi.length ? (
            <button
              type="button"
              onClick={onGuiAnh}
              disabled={Boolean(dangGuiAnh)}
              className="mt-2 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-outline-variant px-3 text-sm font-medium text-on-surface transition hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-9"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                upload
              </span>
              {dangGuiAnh ? 'Đang tải ảnh…' : `Gửi ${anhMoi.length} ảnh`}
            </button>
          ) : null}
        </div>
      ) : null}
    </li>
  );
};

/**
 * Khối đánh giá của khách trong trang chi tiết đơn (UC-KH-DANHGIA-01, UC-KH-DANHGIA-02).
 *
 * Bốn mục độc lập: phòng, dịch vụ, vệ sinh, phục vụ — mỗi mục 1..5 sao, nhận xét không
 * bắt buộc và tối đa 5 ảnh. Ảnh gửi **sau** khi nhận xét tồn tại (DG-13).
 *
 * Chỉ nhận props, không gọi API (FE-CP-01): page gọi `useDanhGiaDon` rồi truyền xuống.
 * BE quyết định mục nào đánh giá được (`co_the_danh_gia`) và lý do chưa được (`ly_do`).
 *
 * @param {{duLieu:?object, loading:boolean, error:?object, gui:Function, guiTieuChi:Function,
 *          guiAnhPhong:Function, guiAnhDichVu:Function, guiAnhTieuChi:Function,
 *          dangGui:boolean, onRetry:Function}} props
 */
const KhoiDanhGiaDon = ({
  duLieu,
  loading,
  error,
  gui,
  guiTieuChi,
  guiAnhPhong,
  guiAnhDichVu,
  guiAnhTieuChi,
  dangGui,
  onRetry,
}) => {
  const [nhap, setNhap] = useState({});
  const [nhapAnh, setNhapAnh] = useState({});
  const [loi, setLoi] = useState('');
  const [thanhCong, setThanhCong] = useState('');
  const [dangGuiAnh, setDangGuiAnh] = useState('');

  if (loading) {
    return (
      <section
        className="animate-pulse space-y-2 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4 sm:p-5"
        aria-hidden="true"
      >
        <div className="h-5 w-40 rounded bg-surface-container-low" />
        <div className="h-20 rounded-xl bg-surface-container-low" />
      </section>
    );
  }

  if (error) {
    return (
      <section
        role="alert"
        className="flex flex-col items-start gap-2 rounded-2xl border border-outline-variant bg-surface-container-low p-4 text-sm text-on-surface-variant sm:flex-row sm:items-center sm:justify-between sm:p-5"
      >
        <span>Không tải được phần đánh giá: {error.message}</span>
        <button
          type="button"
          onClick={onRetry}
          className="min-h-11 rounded-lg border border-outline-variant px-3 font-medium text-on-surface transition hover:bg-surface-container-lowest sm:min-h-9"
        >
          Thử lại
        </button>
      </section>
    );
  }

  if (!duLieu) return null;

  const phongCho = (duLieu.phong || []).filter((item) => item.co_the_danh_gia);
  const dvCho = (duLieu.dichVu || []).filter((item) => item.co_the_danh_gia);
  const tieuChiCho = (duLieu.tieuChi || []).filter((item) => item.co_the_danh_gia);
  const phongDa = (duLieu.phong || []).filter((item) => item.da_danh_gia);
  const dvDa = (duLieu.dichVu || []).filter((item) => item.da_danh_gia);
  const tieuChiDa = (duLieu.tieuChi || []).filter((item) => item.da_danh_gia);

  const coMucCho = phongCho.length + dvCho.length + tieuChiCho.length > 0;
  const daCoNhanXet = phongDa.length + dvDa.length + tieuChiDa.length > 0;

  const capNhatNhap = (khoa, thayDoi) =>
    setNhap((truoc) => ({ ...truoc, [khoa]: { ...(truoc[khoa] || {}), ...thayDoi } }));

  const capNhatNhapAnh = (khoa, anh) =>
    setNhapAnh((truoc) => ({ ...truoc, [khoa]: anh }));

  const guiHet = async () => {
    setLoi('');
    setThanhCong('');

    const chon = (loai, danhSach) =>
      danhSach
        .map((item) => ({ item, giaTri: nhap[khoaMuc(loai, item)] }))
        .filter((dong) => dong.giaTri?.sao);

    const phongChon = chon('phong', phongCho);
    const dvChon = chon('dichvu', dvCho);
    const tieuChiChon = chon('tieuchi', tieuChiCho);

    if (!phongChon.length && !dvChon.length && !tieuChiChon.length) {
      setLoi('Chọn số sao cho ít nhất một mục trước khi gửi.');
      return;
    }

    const loiKhac = [];
    try {
      if (phongChon.length || dvChon.length) {
        await gui({
          phong: phongChon.map(({ item, giaTri }) => ({
            phong_ma: item.phong_ma,
            sao: giaTri.sao,
            noi_dung: giaTri.noiDung || null,
          })),
          dichVu: dvChon.map(({ item, giaTri }) => ({
            dvks_ma: item.dvks_ma,
            sao: giaTri.sao,
            noi_dung: giaTri.noiDung || null,
          })),
        });
      }

      // Vệ sinh/phục vụ gửi từng mục (PK `(hdks_ma, dgks_loai)` chặn trùng ở CSDL).
      const tieuChiDaGui = new Set();
      for (const { item, giaTri } of tieuChiChon) {
        try {
          await guiTieuChi({ loai: item.loai, sao: giaTri.sao, noi_dung: giaTri.noiDung || null });
          tieuChiDaGui.add(item.loai);
        } catch (loiMotMuc) {
          loiKhac.push(toApiError(loiMotMuc).message);
        }
      }

      // Ảnh: chỉ gửi sau khi nhận xét đã tồn tại, tối đa 5 ảnh/nhận xét (DG-13).
      const guiAnh = async (loai, danhSach, goi) => {
        for (const { item, giaTri } of danhSach) {
          const ds = giaTri?.anh || [];
          if (!ds.length) continue;
          try {
            await goi(item, ds.map((anh) => anh.file));
            thuHoiAnh(ds);
          } catch (loiAnh) {
            loiKhac.push(toApiError(loiAnh).message);
          }
        }
      };

      await guiAnh('phong', phongChon, (item, files) => guiAnhPhong(item.phong_ma, files));
      await guiAnh('dichvu', dvChon, (item, files) => guiAnhDichVu(item.dvks_ma, files));
      await guiAnh(
        'tieuchi',
        tieuChiChon.filter(({ item }) => tieuChiDaGui.has(item.loai)),
        (item, files) => guiAnhTieuChi(item.loai, files)
      );
    } catch (loiGui) {
      setLoi(toApiError(loiGui).message);
      return;
    }

    setNhap({});
    onRetry();

    if (loiKhac.length) {
      setLoi(`Nhận xét đã ghi nhận, nhưng một số mục chưa gửi được: ${loiKhac[0]}`);
    } else {
      setThanhCong('Cảm ơn bạn! Nhận xét đã được ghi nhận.');
    }
  };

  /** Thêm ảnh cho nhận xét **đã gửi** (DG-13) — mỗi lần tối đa phần còn trống của 5 ảnh. */
  const themAnh = async (loai, item) => {
    const khoa = khoaMuc(loai, item);
    const ds = nhapAnh[khoa] || [];
    if (!ds.length) return;

    setLoi('');
    setThanhCong('');
    setDangGuiAnh(khoa);

    try {
      const files = ds.map((anh) => anh.file);
      if (loai === 'phong') await guiAnhPhong(item.phong_ma, files);
      else if (loai === 'dichvu') await guiAnhDichVu(item.dvks_ma, files);
      else await guiAnhTieuChi(item.loai, files);

      thuHoiAnh(ds);
      capNhatNhapAnh(khoa, []);
      setThanhCong('Đã thêm ảnh cho nhận xét.');
      onRetry();
    } catch (loiGuiAnh) {
      setLoi(toApiError(loiGuiAnh).message);
    } finally {
      setDangGuiAnh('');
    }
  };

  return (
    <section className="space-y-3 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4 sm:p-5">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-on-surface sm:text-lg">Đánh giá của bạn</h2>
        <p className="mt-0.5 text-sm text-on-surface-variant">
          Đánh giá riêng phòng, dịch vụ, vệ sinh và phục vụ. Mỗi mục 1–5 sao, nhận xét không bắt
          buộc, tối đa 5 ảnh. Nhận xét hiện công khai ngay sau khi gửi.
        </p>
      </div>

      {coMucCho ? (
        <>
          <ul className="space-y-2">
            {phongCho.map((item) => {
              const khoa = khoaMuc('phong', item);
              return (
                <MucCho
                  key={khoa}
                  loai="phong"
                  item={item}
                  giaTri={nhap[khoa]}
                  onSao={(sao) => capNhatNhap(khoa, { sao })}
                  onNoiDung={(noiDung) => capNhatNhap(khoa, { noiDung })}
                  onAnh={(anh) => capNhatNhap(khoa, { anh })}
                  dangGui={dangGui}
                />
              );
            })}
            {dvCho.map((item) => {
              const khoa = khoaMuc('dichvu', item);
              return (
                <MucCho
                  key={khoa}
                  loai="dichvu"
                  item={item}
                  giaTri={nhap[khoa]}
                  onSao={(sao) => capNhatNhap(khoa, { sao })}
                  onNoiDung={(noiDung) => capNhatNhap(khoa, { noiDung })}
                  onAnh={(anh) => capNhatNhap(khoa, { anh })}
                  dangGui={dangGui}
                />
              );
            })}
            {tieuChiCho.map((item) => {
              const khoa = khoaMuc('tieuchi', item);
              return (
                <MucCho
                  key={khoa}
                  loai="tieuchi"
                  item={item}
                  giaTri={nhap[khoa]}
                  onSao={(sao) => capNhatNhap(khoa, { sao })}
                  onNoiDung={(noiDung) => capNhatNhap(khoa, { noiDung })}
                  onAnh={(anh) => capNhatNhap(khoa, { anh })}
                  dangGui={dangGui}
                />
              );
            })}
          </ul>

          {loi ? (
            <p role="alert" className="rounded-lg bg-error/10 px-3 py-2 text-sm text-error">
              {loi}
            </p>
          ) : null}
          {thanhCong ? (
            <p
              role="status"
              className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700"
            >
              {thanhCong}
            </p>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-on-surface-variant">
              Mỗi mục chỉ đánh giá một lần; không sửa được sau khi gửi. Ảnh có thể thêm sau.
            </p>
            <button
              type="button"
              onClick={guiHet}
              disabled={dangGui}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[18px]">send</span>
              {dangGui ? 'Đang gửi…' : 'Gửi đánh giá'}
            </button>
          </div>
        </>
      ) : (
        <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-3 py-3 text-sm text-on-surface-variant">
          {duLieu.ly_do ||
            (daCoNhanXet
              ? 'Bạn đã đánh giá đủ phòng, dịch vụ, vệ sinh và phục vụ của đơn này.'
              : 'Đơn này chưa có mục nào đánh giá được.')}
        </p>
      )}

      {daCoNhanXet ? (
        <div className="space-y-2 border-t border-outline-variant/60 pt-3">
          {loi || thanhCong ? (
            <p
              role={loi ? 'alert' : 'status'}
              className={`rounded-lg px-3 py-2 text-sm ${
                loi ? 'bg-error/10 text-error' : 'bg-emerald-500/10 text-emerald-700'
              }`}
            >
              {loi || thanhCong}
            </p>
          ) : null}
          <h3 className="text-sm font-semibold text-on-surface">Nhận xét đã gửi</h3>
          <ul className="space-y-2">
            {phongDa.map((item) => {
              const khoa = khoaMuc('phong', item);
              return (
                <NhanXetDaGui
                  key={khoa}
                  loai="phong"
                  item={item}
                  anhMoi={nhapAnh[khoa] || []}
                  onAnh={(anh) => capNhatNhapAnh(khoa, anh)}
                  onGuiAnh={() => themAnh('phong', item)}
                  dangGuiAnh={dangGuiAnh === khoa ? 'dang-gui' : ''}
                />
              );
            })}
            {dvDa.map((item) => {
              const khoa = khoaMuc('dichvu', item);
              return (
                <NhanXetDaGui
                  key={khoa}
                  loai="dichvu"
                  item={item}
                  anhMoi={nhapAnh[khoa] || []}
                  onAnh={(anh) => capNhatNhapAnh(khoa, anh)}
                  onGuiAnh={() => themAnh('dichvu', item)}
                  dangGuiAnh={dangGuiAnh === khoa ? 'dang-gui' : ''}
                />
              );
            })}
            {tieuChiDa.map((item) => {
              const khoa = khoaMuc('tieuchi', item);
              return (
                <NhanXetDaGui
                  key={khoa}
                  loai="tieuchi"
                  item={item}
                  anhMoi={nhapAnh[khoa] || []}
                  onAnh={(anh) => capNhatNhapAnh(khoa, anh)}
                  onGuiAnh={() => themAnh('tieuchi', item)}
                  dangGuiAnh={dangGuiAnh === khoa ? 'dang-gui' : ''}
                />
              );
            })}
          </ul>
        </div>
      ) : null}
    </section>
  );
};

export default KhoiDanhGiaDon;
