// src/pages/hotel/DanhGiaKhachSan.jsx
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { danhGiaKSService } from '../../services/khachsan/danhGiaKSService';
import { usePagedList } from '../../hooks/usePagedList';
import { useTongQuanDanhGia } from '../../hooks/useTongQuanDanhGia';
import { useBoLocDanhGia } from '../../hooks/useThongKeDanhGia';
import Pagination from '../../components/common/Pagination';
import ToastNotification from '../../components/common/Crud/ToastNotification';
import SaoDanhGia from '../../components/danhgia/SaoDanhGia';
import AnhDanhGia from '../../components/danhgia/AnhDanhGia';
import { toApiError } from '../../config/http';
import { formatThoiDiem } from '../../utils/donDatPhong';
import { dinhDangNgay } from '../../components/thongke/thongKeFormat';

const EMPTY_TOAST = { show: false, message: '', type: 'success' };

/** Bốn loại nhận xét khách để lại (`DG-11`) — lọc phía server. */
const LOAI_FILTERS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'phong', label: 'Phòng' },
  { value: 'dichvu', label: 'Dịch vụ' },
  { value: 'vesinh', label: 'Vệ sinh' },
  { value: 'phucvu', label: 'Phục vụ' },
];

const LOAI_NHAN = {
  phong: { icon: 'meeting_room', nhan: 'Phòng' },
  dichvu: { icon: 'room_service', nhan: 'Dịch vụ' },
  vesinh: { icon: 'cleaning_services', nhan: 'Vệ sinh' },
  phucvu: { icon: 'support_agent', nhan: 'Phục vụ' },
};

const SO_SAO = ['all', '5', '4', '3', '2', '1'];

const O_LOC =
  'min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary';

/** Một thẻ số liệu tổng quan. */
const TheSoLieu = ({ nhan, giaTri, icon, ghiChu }) => (
  <div className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4">
    <div className="flex items-center gap-2 text-on-surface-variant">
      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
        {icon}
      </span>
      <p className="text-xs font-semibold uppercase tracking-wide">{nhan}</p>
    </div>
    <p className="mt-1 text-2xl font-bold text-on-surface">{giaTri}</p>
    {ghiChu ? <p className="mt-0.5 text-xs text-on-surface-variant">{ghiChu}</p> : null}
  </div>
);

/** Điểm trung bình hiển thị `x.xx/5`, chưa có nhận xét thì `—`. */
const diemHienThi = (value, soLe = 1) =>
  Number(value) > 0 ? `${Number(value).toFixed(soLe)}/5` : '—';

/**
 * Nhận xét khách để lại cho phòng, dịch vụ, vệ sinh và phục vụ của khách sạn
 * (UC-KS-DANHGIA-02).
 *
 * Chỉ đọc + phản hồi mỗi nhận xét một lần; khách sạn không sửa/xoá nhận xét.
 * Vệ sinh/phục vụ phản hồi qua route tiêu chí, phòng/dịch vụ qua route theo mã đối tượng.
 * Danh sách phân trang phía server (FE-PAG-01..07), lọc theo loại, số sao, chưa phản hồi.
 */
const DanhGiaKhachSan = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [toast, setToast] = useState(EMPTY_TOAST);

  // Bộ lọc nằm trên URL: link từ trang thống kê mở đúng danh sách, F5/chia sẻ giữ nguyên
  // (TK-16). Thiếu tham số = mặc định như trước đây.
  const loc = useMemo(
    () => ({
      loai: searchParams.get('loai') || 'all',
      sao: searchParams.get('sao') || 'all',
      trangThai: searchParams.get('tt') || 'tat_ca',
      tuNgay: searchParams.get('tuNgay') || '',
      denNgay: searchParams.get('denNgay') || '',
      khuMa: searchParams.get('khuMa') || '',
      phongMa: searchParams.get('phongMa') || '',
      dvksMa: searchParams.get('dvksMa') || '',
      dmdvksMa: searchParams.get('dmdvksMa') || '',
    }),
    [searchParams]
  );

  const tongQuan = useTongQuanDanhGia();
  const boLocData = useBoLocDanhGia();

  const list = usePagedList(danhGiaKSService.getPage, {
    params: {
      loai: loc.loai,
      sao: loc.sao,
      trang_thai_phan_hoi: loc.trangThai,
      chua_phan_hoi: loc.trangThai === 'chua' ? '1' : 'all',
      tuNgay: loc.tuNgay,
      denNgay: loc.denNgay,
      khuMa: loc.khuMa,
      phongMa: loc.phongMa,
      dvksMa: loc.dvksMa,
      dmdvksMa: loc.dmdvksMa,
    },
  });

  const [dangTraLoi, setDangTraLoi] = useState('');
  const [noiDungTraLoi, setNoiDungTraLoi] = useState('');
  const [dangGui, setDangGui] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(EMPTY_TOAST), 3000);
  };

  /** Ghi bộ lọc lên URL và về trang 1 (FE-PAG-05, TK-16). */
  const doiLoc = (thayDoi) => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        Object.entries(thayDoi).forEach(([khoa, giaTri]) => {
          const value = giaTri === null || giaTri === undefined ? '' : String(giaTri);
          const macDinh = khoa === 'tt' ? 'tat_ca' : 'all';
          if (!value || value === macDinh) params.delete(khoa);
          else params.set(khoa, value);
        });
        params.delete('page');
        return params;
      },
      { replace: true }
    );
  };

  const tenTheoMa = (danhSach, ma) => {
    const item = (danhSach || []).find((dong) => dong.ma === ma);
    return item ? item.ten : ma;
  };

  const tuyChon = boLocData.data || {};
  const chips = [];
  if (loc.tuNgay || loc.denNgay) {
    chips.push({
      khoa: 'ngay',
      nhan: `Ngày ${loc.tuNgay ? dinhDangNgay(loc.tuNgay) : '…'} – ${
        loc.denNgay ? dinhDangNgay(loc.denNgay) : '…'
      }`,
    });
  }
  if (loc.khuMa) {
    chips.push({ khoa: 'khuMa', nhan: `Khu: ${tenTheoMa(tuyChon.khu, loc.khuMa)}` });
  }
  if (loc.phongMa) {
    chips.push({ khoa: 'phongMa', nhan: `Phòng: ${tenTheoMa(tuyChon.phong, loc.phongMa)}` });
  }
  if (loc.dmdvksMa) {
    chips.push({
      khoa: 'dmdvksMa',
      nhan: `Danh mục: ${tenTheoMa(tuyChon.danh_muc_dich_vu, loc.dmdvksMa)}`,
    });
  }
  if (loc.dvksMa) {
    chips.push({ khoa: 'dvksMa', nhan: `Dịch vụ: ${tenTheoMa(tuyChon.dich_vu, loc.dvksMa)}` });
  }

  const boChip = (khoa) => {
    if (khoa === 'ngay') doiLoc({ tuNgay: '', denNgay: '' });
    else if (khoa === 'khuMa') doiLoc({ khuMa: '', phongMa: '' });
    else if (khoa === 'tt') doiLoc({ tt: 'tat_ca' });
    else if (khoa === 'sao') doiLoc({ sao: 'all' });
    else if (khoa === 'loai') doiLoc({ loai: 'all' });
    else doiLoc({ [khoa]: '' });
  };

  const xoaHetLoc = () =>
    doiLoc({
      loai: 'all',
      sao: 'all',
      tt: 'tat_ca',
      tuNgay: '',
      denNgay: '',
      khuMa: '',
      phongMa: '',
      dvksMa: '',
      dmdvksMa: '',
    });

  const khoaMuc = (item) => `${item.loai}:${item.hdks_ma}:${item.ma_doi_tuong}`;

  const moTraLoi = (item) => {
    setDangTraLoi(khoaMuc(item));
    setNoiDungTraLoi('');
  };

  const dongTraLoi = () => {
    setDangTraLoi('');
    setNoiDungTraLoi('');
  };

  const guiTraLoi = async (item) => {
    const noiDung = noiDungTraLoi.trim();
    if (!noiDung) {
      showToast('Nhập nội dung phản hồi trước khi gửi.', 'error');
      return;
    }

    setDangGui(true);
    try {
      if (item.loai === 'vesinh' || item.loai === 'phucvu') {
        await danhGiaKSService.phanHoiTieuChi(item.hdks_ma, item.loai, noiDung);
      } else {
        await danhGiaKSService.phanHoi(item.loai, item.hdks_ma, item.ma_doi_tuong, noiDung);
      }
      dongTraLoi();
      showToast('Đã gửi phản hồi tới khách.');
      list.reload();
      tongQuan.reload();
    } catch (error) {
      showToast(toApiError(error).message, 'error');
    } finally {
      setDangGui(false);
    }
  };

  const data = tongQuan.data || {};
  const soNhanXet = Number(data.so_nhan_xet) || 0;

  return (
    <div className="flex min-h-full flex-col space-y-5 overflow-y-auto bg-background p-4 sm:p-6">
      <div className="min-w-0">
        <h1 className="text-headline-md font-headline-md font-bold text-on-surface">
          Nhận xét của khách
        </h1>
        <p className="mt-1 text-body-sm text-on-surface-variant">
          Bốn mục độc lập: phòng, dịch vụ, vệ sinh, phục vụ. Mỗi nhận xét chỉ phản hồi một lần.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <TheSoLieu
          nhan="Điểm phòng"
          icon="star"
          giaTri={diemHienThi(data.diem_phong)}
          ghiChu="Trung bình sao đánh giá phòng"
        />
        <TheSoLieu
          nhan="Điểm dịch vụ"
          icon="room_service"
          giaTri={diemHienThi(data.diem_dichvu)}
          ghiChu="Trung bình sao đánh giá dịch vụ"
        />
        <TheSoLieu
          nhan="Điểm vệ sinh"
          icon="cleaning_services"
          giaTri={diemHienThi(data.diem_vesinh, 2)}
          ghiChu="Trung bình sao đánh giá vệ sinh"
        />
        <TheSoLieu
          nhan="Điểm phục vụ"
          icon="support_agent"
          giaTri={diemHienThi(data.diem_phucvu, 2)}
          ghiChu="Trung bình sao đánh giá phục vụ"
        />
        <TheSoLieu
          nhan="Tổng nhận xét"
          icon="reviews"
          giaTri={soNhanXet}
          ghiChu="Phòng + dịch vụ + vệ sinh + phục vụ"
        />
        <TheSoLieu
          nhan="Chưa phản hồi"
          icon="mark_chat_unread"
          giaTri={Number(data.so_chua_phan_hoi) || 0}
          ghiChu="Cần trả lời khách"
        />
      </div>

      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-wrap gap-1.5 md:col-span-2">
          {LOAI_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => doiLoc({ loai: filter.value })}
              className={`min-h-11 rounded-lg border px-3 text-sm font-semibold transition-colors sm:min-h-9 ${
                loc.loai === filter.value
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <label className="flex min-w-0 flex-col gap-1">
          <span className="sr-only">Lọc theo số sao</span>
          <select
            value={loc.sao}
            onChange={(event) => doiLoc({ sao: event.target.value })}
            className={`${O_LOC} min-w-[8rem]`}
          >
            {SO_SAO.map((value) => (
              <option key={value} value={value}>
                {value === 'all' ? 'Mọi số sao' : `${value} sao`}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-h-11 items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface">
          <input
            type="checkbox"
            checked={loc.trangThai === 'chua'}
            onChange={(event) => doiLoc({ tt: event.target.checked ? 'chua' : 'tat_ca' })}
            className="h-4 w-4 accent-primary"
          />
          Chỉ chưa phản hồi
        </label>
      </div>

      {chips.length > 0 ? (
        <div className="rounded-xl border border-primary/40 bg-primary-container/10 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-primary">
              Đang lọc theo
            </span>
            {chips.map((chip) => (
              <button
                key={chip.khoa}
                type="button"
                onClick={() => boChip(chip.khoa)}
                title={`Bỏ lọc ${chip.nhan}`}
                className="inline-flex min-h-11 min-w-0 items-center gap-1 rounded-full border border-outline-variant bg-surface-container-lowest px-3 text-sm font-semibold text-on-surface transition hover:bg-surface-container-low sm:min-h-9"
              >
                <span className="min-w-0 truncate">{chip.nhan}</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  close
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={xoaHetLoc}
              className="ml-auto min-h-11 rounded-lg px-3 text-sm font-semibold text-primary underline-offset-2 transition hover:underline sm:min-h-9"
            >
              Xoá bộ lọc
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-body-sm text-on-surface-variant">
          Tổng: {list.total} nhận xét
        </span>
      </div>

      {list.loading ? (
        <div className="space-y-2" aria-hidden="true">
          {[0, 1, 2].map((dong) => (
            <div
              key={dong}
              className="h-24 animate-pulse rounded-xl border border-outline-variant/60 bg-surface-container-low"
            />
          ))}
        </div>
      ) : list.error ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-2 rounded-xl border border-outline-variant bg-surface-container-low px-4 py-4 text-sm text-on-surface-variant sm:flex-row sm:items-center sm:justify-between"
        >
          <span>Không tải được danh sách nhận xét: {list.error}</span>
          <button
            type="button"
            onClick={list.reload}
            className="min-h-11 rounded-lg border border-outline-variant px-3 font-medium text-on-surface transition hover:bg-surface-container-lowest sm:min-h-9"
          >
            Thử lại
          </button>
        </div>
      ) : list.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-10 text-center text-sm text-on-surface-variant">
          Chưa có nhận xét nào khớp bộ lọc.
        </p>
      ) : (
        <ul className="space-y-2">
          {list.items.map((item) => {
            const khoa = khoaMuc(item);
            const dangMo = dangTraLoi === khoa;
            const nhanLoai = LOAI_NHAN[item.loai] || LOAI_NHAN.phong;
            return (
              <li
                key={khoa}
                className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-on-surface">
                        {item.ten_khach || 'Khách'}
                      </span>
                      <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-surface-container px-2 py-0.5 text-xs font-medium text-on-surface-variant">
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          {nhanLoai.icon}
                        </span>
                        <span className="min-w-0 truncate">
                          {item.doi_tuong || nhanLoai.nhan}
                        </span>
                      </span>
                      <span className="font-mono text-xs text-on-surface-variant">
                        {item.hdks_ma}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <SaoDanhGia giaTri={item.sao || 0} />
                      <span className="text-xs text-on-surface-variant">
                        {formatThoiDiem(item.thoi_diem)}
                      </span>
                    </div>
                  </div>

                  {item.da_phan_hoi ? (
                    <span className="inline-flex flex-wrap items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        check_circle
                      </span>
                      Đã phản hồi
                      {item.phan_hoi_thoidiem
                        ? ` · ${formatThoiDiem(item.phan_hoi_thoidiem)}`
                        : ''}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => (dangMo ? dongTraLoi() : moTraLoi(item))}
                      className="inline-flex min-h-11 items-center justify-center gap-1 rounded-lg border border-outline-variant px-3 text-sm font-semibold text-on-surface transition hover:bg-surface-container-low sm:min-h-9"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        reply
                      </span>
                      {dangMo ? 'Đóng' : 'Phản hồi'}
                    </button>
                  )}
                </div>

                {item.noi_dung ? (
                  <p className="mt-2 whitespace-pre-line break-words text-sm text-on-surface">
                    {item.noi_dung}
                  </p>
                ) : (
                  <p className="mt-2 text-sm italic text-on-surface-variant">
                    Khách chỉ chấm điểm, không để lại lời nhắn.
                  </p>
                )}

                <AnhDanhGia danhSach={item.hinh_anh} kichThuoc="sm" className="mt-2" />

                {item.phan_hoi ? (
                  <div className="mt-2 rounded-lg border-l-4 border-primary/60 bg-primary-container/10 px-3 py-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                      Phản hồi của khách sạn
                      {item.phan_hoi_thoidiem
                        ? ` · ${formatThoiDiem(item.phan_hoi_thoidiem)}`
                        : ''}
                    </p>
                    <p className="mt-0.5 whitespace-pre-line break-words text-sm text-on-surface">
                      {item.phan_hoi}
                    </p>
                  </div>
                ) : null}

                {dangMo ? (
                  <div className="mt-3 space-y-2">
                    <label className="block min-w-0">
                      <span className="text-xs font-semibold uppercase tracking-wide text-outline">
                        Nội dung phản hồi
                      </span>
                      <textarea
                        value={noiDungTraLoi}
                        onChange={(event) => setNoiDungTraLoi(event.target.value)}
                        rows={3}
                        maxLength={1000}
                        placeholder="Cảm ơn bạn đã lưu trú và chia sẻ cảm nhận…"
                        className={`${O_LOC} mt-1 resize-y py-2`}
                      />
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                      <button
                        type="button"
                        onClick={dongTraLoi}
                        className="min-h-11 rounded-lg border border-outline-variant px-3 text-sm font-medium text-on-surface transition hover:bg-surface-container-low"
                      >
                        Huỷ
                      </button>
                      <button
                        type="button"
                        onClick={() => guiTraLoi(item)}
                        disabled={dangGui}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          send
                        </span>
                        {dangGui ? 'Đang gửi…' : 'Gửi phản hồi'}
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {!list.loading && !list.error && list.total > 0 ? (
        <Pagination
          page={list.page}
          pageSize={list.pageSize}
          total={list.total}
          totalPages={list.totalPages}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
          stacked
        />
      ) : null}

      <ToastNotification toast={toast} />
    </div>
  );
};

export default DanhGiaKhachSan;
