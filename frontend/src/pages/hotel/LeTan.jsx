// src/pages/hotel/LeTan.jsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Pagination from '../../components/common/Pagination';
import ToastNotification from '../../components/common/Crud/ToastNotification';
import BangSuatPhong from '../../components/letan/BangSuatPhong';
import HopThoaiCheckin from '../../components/letan/HopThoaiCheckin';
import HopThoaiKhachSuat from '../../components/letan/HopThoaiKhachSuat';
import HopThoaiTraPhong from '../../components/letan/HopThoaiTraPhong';
import KhuDichVu from '../../components/letan/KhuDichVu';
import { useToast } from '../../components/hotel/phong/phongShared';
import { useKhachSuat } from '../../hooks/useKhachSuat';
import { useLeTan } from '../../hooks/useLeTan';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useConfirm } from '../../contexts/ConfirmContext';
import { datPhongKSService } from '../../services/khachsan/datPhongService';
import { checkinService } from '../../services/khachsan/checkinService';
import { toApiError } from '../../config/http';
import { CHU_KY_LAM_MOI_GIAY, ngayCong, ngayIso } from '../../utils/traCuuPhong';
import {
  LOC_TRANG_THAI,
  NHAN_TRANG_THAI_SUAT,
  coTheChon,
  coTheNhan,
  coTheTra,
  gomTheoDon,
  khachGuiLen,
  khoaSuat,
  loiDinhDangKhach,
  lyDoKhoaNhan,
  moTaCanhBaoLuot,
  moTaLoiCheckin,
  nhanNgayLeTan,
  soKhachToiDaSuat,
  taoKhachTrong,
  truongKhachThieu,
} from '../../utils/leTan';

/** `Date.now()` ⇒ `HH:MM:SS`. */
const gioCapNhat = (moc) => {
  if (!moc) return '';
  const date = new Date(moc);
  const hai = (so) => String(so).padStart(2, '0');
  return `${hai(date.getHours())}:${hai(date.getMinutes())}:${hai(date.getSeconds())}`;
};

const lopONhap =
  'min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary';

const lopNut =
  'min-h-11 rounded-lg border border-outline-variant px-3 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-container-low sm:min-h-9';

/** Thẻ tổng quan đầu trang (UC-KS-CHECKIN-01 §6.3, UC-KS-TRAPHONG-01 §6.2). */
const THE_TONG_QUAN = [
  { key: 'tong_suat', nhan: 'Tổng suất', icon: 'event_seat', lop: 'text-on-surface' },
  { key: 'da_nhan', nhan: NHAN_TRANG_THAI_SUAT.DANG_O, icon: 'check_circle', lop: 'text-tertiary' },
  { key: 'cho_nhan', nhan: NHAN_TRANG_THAI_SUAT.CHO_NHAN, icon: 'hourglass_top', lop: 'text-secondary' },
  { key: 'qua_gio', nhan: NHAN_TRANG_THAI_SUAT.QUA_GIO, icon: 'alarm', lop: 'text-error' },
  { key: 'giu_cho', nhan: NHAN_TRANG_THAI_SUAT.GIU_CHO, icon: 'schedule', lop: 'text-on-surface-variant' },
  { key: 'da_tra', nhan: NHAN_TRANG_THAI_SUAT.DA_TRA, icon: 'logout', lop: 'text-on-surface-variant' },
  { key: 'tre_gio', nhan: 'Trễ giờ trả', icon: 'timer', lop: 'text-error' },
  { key: 'tong_khach', nhan: 'Tổng khách', icon: 'groups', lop: 'text-primary' },
];

/**
 * Lễ tân – nhận / trả phòng (UC-KS-CHECKIN-01, UC-KS-TRAPHONG-01).
 *
 * - Danh sách suất phòng của một ngày (kèm suất qua đêm của hôm qua còn trong phòng),
 *   phân trang **phía server**, tự làm mới 20 giây khi tab hiện.
 * - Tick nhiều suất rồi bấm **Nhận phòng** hoặc **Trả phòng**: hộp thoại giữa vùng nội dung,
 *   mỗi **đơn** gửi một `POST` (transaction theo đơn).
 * - Huỷ nhận/trả phòng hỏi lại qua `useConfirm` (không dùng `window.confirm`).
 */
const LeTan = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const confirm = useConfirm();
  const [toast, showToast] = useToast();
  /** Tab nghiệp vụ: nhận/trả phòng hay nhận dịch vụ (UC-KS-CHECKINDV-01). */
  const [tab, setTab] = useState('phong');

  const homNay = ngayIso();
  const ngay = searchParams.get('ngay') || homNay;
  const kgMa = searchParams.get('kg_ma') || '';
  const trangThai = searchParams.get('trang_thai') || '';
  const locTreGio = searchParams.get('tre_gio') === '1';
  const q = searchParams.get('q') || '';

  const boLoc = useMemo(() => {
    const loc = { ngay, kg_ma: kgMa, trang_thai: trangThai, q };
    if (locTreGio) loc.tre_gio = 1;
    return loc;
  }, [ngay, kgMa, trangThai, locTreGio, q]);

  const leTan = useLeTan(boLoc);
  /** Bấm một dòng đã nhận phòng ⇒ xem khách lưu trú của suất (`CI-29`). */
  const xemKhach = useKhachSuat();

  const [search, setSearch] = useState(q);
  const searchTre = useDebouncedValue(search);

  const [chonKeys, setChonKeys] = useState([]);
  const [dangHuy, setDangHuy] = useState('');
  const [dangHuyTra, setDangHuyTra] = useState('');
  const [thongBao, setThongBao] = useState(null);

  // Hộp thoại nhận phòng: giữ **ảnh chụp** suất đã chọn lúc mở để tự làm mới
  // phía sau không rút suất khỏi hộp thoại đang mở.
  const [hopThoai, setHopThoai] = useState(false);
  const [hopThoaiSuat, setHopThoaiSuat] = useState([]);
  // Khách lưu trú theo từng suất: khoá = `khoaSuat`, giá trị = mảng biểu mẫu khách (CI-21).
  const [dsKhach, setDsKhach] = useState({});
  const [ghiChu, setGhiChu] = useState('');
  const [dangGui, setDangGui] = useState(false);
  const [loiHopThoai, setLoiHopThoai] = useState('');
  // Đã bấm **Xác nhận** ít nhất một lần ⇒ bắt đầu hiện lỗi định dạng tại ô (CI-27).
  const [daThuGui, setDaThuGui] = useState(false);
  const [chiTietDon, setChiTietDon] = useState({});

  // Hộp thoại trả phòng: cùng cách giữ ảnh chụp như hộp thoại nhận phòng.
  const [hopThoaiTra, setHopThoaiTra] = useState(false);
  const [hopThoaiTraSuat, setHopThoaiTraSuat] = useState([]);
  const [ghiChuTra, setGhiChuTra] = useState('');
  const [dangGuiTra, setDangGuiTra] = useState(false);
  const [loiHopThoaiTra, setLoiHopThoaiTra] = useState('');

  /** Ghi bộ lọc lên URL và luôn về trang 1 (FE-PAG-05). */
  const capNhatLoc = useCallback(
    (partial) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(partial)) {
            if (value === '' || value === null || value === undefined) params.delete(key);
            else params.set(key, String(value));
          }
          params.set('page', '1');
          return params;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  // Đồng bộ ô tìm kiếm (debounce) lên URL.
  useEffect(() => {
    if (searchTre === q) return;
    capNhatLoc({ q: searchTre });
  }, [searchTre, q, capNhatLoc]);

  const chonSet = useMemo(() => new Set(chonKeys), [chonKeys]);

  const suatChon = useMemo(
    () => leTan.items.filter((suat) => chonSet.has(khoaSuat(suat)) && coTheChon(suat)),
    [leTan.items, chonSet]
  );

  const suatNhan = useMemo(() => suatChon.filter(coTheNhan), [suatChon]);
  const suatTra = useMemo(() => suatChon.filter(coTheTra), [suatChon]);

  const nhomChon = useMemo(() => gomTheoDon(suatChon), [suatChon]);
  const nhomHopThoai = useMemo(() => gomTheoDon(hopThoaiSuat), [hopThoaiSuat]);
  const nhomHopThoaiTra = useMemo(
    () => gomTheoDon(hopThoaiTraSuat),
    [hopThoaiTraSuat]
  );

  /**
   * Lỗi **định dạng** theo từng khách của hộp thoại nhận phòng (`CI-27`), chỉ dựng sau lần
   * bấm **Xác nhận** đầu tiên để không báo đỏ khi lễ tân đang gõ.
   * Khoá `khoaSuat` → mảng theo index khách, phần tử `null` khi khách không lỗi.
   */
  const dsLoiKhach = useMemo(() => {
    if (!daThuGui) return {};
    const map = {};
    for (const suat of hopThoaiSuat) {
      const khoa = khoaSuat(suat);
      map[khoa] = (dsKhach[khoa] || []).map((nguoi) => {
        const loi = loiDinhDangKhach(nguoi);
        return Object.keys(loi).length ? loi : null;
      });
    }
    return map;
  }, [daThuGui, hopThoaiSuat, dsKhach]);

  const toggle = useCallback((suat) => {
    const khoa = khoaSuat(suat);
    setChonKeys((prev) =>
      prev.includes(khoa) ? prev.filter((item) => item !== khoa) : [...prev, khoa]
    );
  }, []);

  const toggleTrang = useCallback(
    (checked) => {
      const trenTrang = leTan.items.filter(coTheChon).map(khoaSuat);
      setChonKeys((prev) =>
        checked
          ? [...new Set([...prev, ...trenTrang])]
          : prev.filter((khoa) => !trenTrang.includes(khoa))
      );
    },
    [leTan.items]
  );

  /** Dịch vụ của đơn hiện **chỉ đọc** trong hộp thoại (`CI-12`). */
  const taiChiTietDon = useCallback(async (dsMa) => {
    setChiTietDon((prev) => {
      const next = { ...prev };
      for (const ma of dsMa) {
        if (!next[ma] || next[ma].error) next[ma] = { loading: true, error: '', dichVu: [] };
      }
      return next;
    });

    for (const ma of dsMa) {
      try {
        const don = await datPhongKSService.getById(ma);
        setChiTietDon((prev) => ({
          ...prev,
          [ma]: { loading: false, error: '', dichVu: Array.isArray(don?.dichVu) ? don.dichVu : [] },
        }));
      } catch (error) {
        setChiTietDon((prev) => ({
          ...prev,
          [ma]: { loading: false, error: toApiError(error).message, dichVu: [] },
        }));
      }
    }
  }, []);

  const moHopThoai = useCallback(
    (dsSuat) => {
      const biKhoa = dsSuat.filter((suat) => !coTheNhan(suat));
      const ds = dsSuat.filter(coTheNhan);
      if (!ds.length) {
        showToast(
          biKhoa.map(lyDoKhoaNhan).find(Boolean) ||
            'Suất này không còn ở trạng thái chờ nhận',
          'error'
        );
        return;
      }
      if (biKhoa.length) {
        showToast(
          `${
            biKhoa.map(lyDoKhoaNhan).find(Boolean) || 'Có suất chưa tới cửa sổ nhận phòng'
          } · bỏ ${biKhoa.length} suất`,
          'error'
        );
      }

      setHopThoaiSuat(ds);
      setDsKhach((prev) => {
        const next = { ...prev };
        for (const suat of ds) {
          const khoa = khoaSuat(suat);
          if (!Array.isArray(next[khoa]) || next[khoa].length === 0) {
            next[khoa] = [taoKhachTrong()];
          }
        }
        return next;
      });
      setGhiChu('');
      setLoiHopThoai('');
      setDaThuGui(false);
      setThongBao(null);
      setHopThoai(true);
      taiChiTietDon([...new Set(ds.map((suat) => suat.hdks_ma))]);
    },
    [taiChiTietDon, showToast]
  );

  const nhanMotSuat = useCallback(
    (suat) => {
      setChonKeys([khoaSuat(suat)]);
      moHopThoai([suat]);
    },
    [moHopThoai]
  );

  const moHopThoaiTra = useCallback((dsSuat) => {
    const ds = dsSuat.filter(coTheTra);
    if (!ds.length) return;

    setHopThoaiTraSuat(ds);
    setGhiChuTra('');
    setLoiHopThoaiTra('');
    setThongBao(null);
    setHopThoaiTra(true);
  }, []);

  const traMotSuat = useCallback(
    (suat) => {
      setChonKeys([khoaSuat(suat)]);
      moHopThoaiTra([suat]);
    },
    [moHopThoaiTra]
  );

  /** Thêm biểu mẫu khách — dừng ở sức chứa phòng (`CI-26`), không vượt trần 20 khách/suất. */
  const themKhach = useCallback(
    (khoa) => {
      setDsKhach((prev) => {
        const ds = prev[khoa] || [];
        const suat = hopThoaiSuat.find((item) => khoaSuat(item) === khoa);
        if (ds.length >= soKhachToiDaSuat(suat)) return prev;
        return { ...prev, [khoa]: [...ds, taoKhachTrong()] };
      });
    },
    [hopThoaiSuat]
  );

  const xoaKhach = useCallback((khoa, index) => {
    setDsKhach((prev) => {
      const ds = prev[khoa] || [];
      if (ds.length <= 1) return prev;
      return { ...prev, [khoa]: ds.filter((_, i) => i !== index) };
    });
  }, []);

  const doiKhach = useCallback((khoa, index, field, value) => {
    setDsKhach((prev) => {
      const ds = prev[khoa] || [];
      return {
        ...prev,
        [khoa]: ds.map((nguoi, i) => (i === index ? { ...nguoi, [field]: value } : nguoi)),
      };
    });
  }, []);

  /** Mỗi đơn một `POST` — đơn nào lỗi thì báo riêng, đơn khác vẫn ghi (transaction theo đơn). */
  const guiNhanPhong = useCallback(async () => {
    if (dangGui || !hopThoai || !nhomHopThoai.length) return;

    // Suất có thể đã ra khỏi cửa sổ nhận phòng trong lúc hộp thoại mở (trang tự làm mới) —
    // chặn trước khi gửi; BE vẫn là nơi chặn cuối (`CI-30`).
    const ngoaiCuaSo = [];
    for (const don of nhomHopThoai) {
      for (const item of don.suats) {
        if (!coTheNhan(item)) {
          ngoaiCuaSo.push(
            `Suất ${item.don_vi}: ${lyDoKhoaNhan(item) || 'không nhận phòng được lúc này'}`
          );
        }
      }
    }
    if (ngoaiCuaSo.length) {
      setLoiHopThoai(ngoaiCuaSo.join(' · '));
      showToast(ngoaiCuaSo[0], 'error');
      return;
    }

    // Kiểm nhanh phía FE để lễ tân thấy ngay khách còn thiếu trường nào / sai định dạng
    // (server vẫn kiểm lại toàn bộ — E15).
    const thieu = [];
    for (const don of nhomHopThoai) {
      for (const item of don.suats) {
        const khach = dsKhach[khoaSuat(item)] || [];
        if (!khach.length) {
          thieu.push(`Suất ${item.don_vi}: chưa khai khách`);
          continue;
        }

        const toiDa = soKhachToiDaSuat(item);
        if (khach.length > toiDa) {
          thieu.push(`Suất ${item.don_vi}: tối đa ${toiDa} khách theo sức chứa phòng`);
        }

        khach.forEach((nguoi, index) => {
          const ds = truongKhachThieu(nguoi);
          if (ds.length) {
            thieu.push(`Suất ${item.don_vi} · khách ${index + 1}: thiếu ${ds.join(', ')}`);
          }
          for (const message of Object.values(loiDinhDangKhach(nguoi))) {
            thieu.push(`Suất ${item.don_vi} · khách ${index + 1}: ${message}`);
          }
        });
      }
    }
    if (thieu.length) {
      setDaThuGui(true);
      setLoiHopThoai(thieu.join(' · '));
      showToast('Kiểm tra lại thông tin khách lưu trú', 'error');
      return;
    }

    setDangGui(true);
    setLoiHopThoai('');

    const daNhan = [];
    const canhBao = [];
    const loi = [];

    for (const don of nhomHopThoai) {
      const suat = don.suats.map((item) => ({
        donVi: item.don_vi,
        khach: (dsKhach[khoaSuat(item)] || []).map(khachGuiLen),
      }));

      try {
        const ketQua = await checkinService.checkin(don.hdks_ma, {
          suat,
          ghiChu: ghiChu.trim() || undefined,
        });
        daNhan.push(...(Array.isArray(ketQua?.checkin) ? ketQua.checkin : []));
        canhBao.push(...(Array.isArray(ketQua?.canh_bao) ? ketQua.canh_bao : []));
      } catch (error) {
        // Hiện đủ `errors[]` kèm vị trí suất/khách, không chỉ `message` chung (CI-28).
        loi.push({
          hdks_ma: don.hdks_ma,
          message: moTaLoiCheckin(toApiError(error), don.suats),
        });
      }
    }

    setDangGui(false);

    if (daNhan.length) {
      // Đóng hộp thoại nhưng **giữ ảnh chụp suất** tới khi hết hiệu ứng fade (200ms): xoá
      // ngay thì tiêu đề nhảy về “0 suất · 0 khách” trong lúc hộp thoại còn mờ dần. Lần mở
      // sau `moHopThoai` luôn thay ảnh chụp mới nên không cần xoá ở đây.
      setHopThoai(false);
      setChonKeys([]);
      leTan.refresh();
    }

    const dong = [
      ...canhBao.map(moTaCanhBaoLuot).filter(Boolean),
      ...loi.map((item) => `Đơn ${item.hdks_ma}: ${item.message}`),
    ];
    setThongBao(dong.length ? { loi: loi.length > 0, dong } : null);

    if (loi.length && !daNhan.length) {
      setLoiHopThoai(loi.map((item) => `Đơn ${item.hdks_ma}: ${item.message}`).join(' · '));
      showToast(loi[0].message, 'error');
    } else if (loi.length) {
      showToast(`Đã nhận ${daNhan.length} suất, ${loi.length} đơn lỗi`, 'error');
    } else {
      showToast(`Đã nhận phòng ${daNhan.length} suất`, 'success');
    }
  }, [dangGui, hopThoai, nhomHopThoai, dsKhach, ghiChu, leTan, showToast]);

  /** Mỗi đơn một `POST` trả phòng — cùng quy ước transaction theo đơn (`CI-16`). */
  const guiTraPhong = useCallback(async () => {
    if (dangGuiTra || !hopThoaiTra || !nhomHopThoaiTra.length) return;

    setDangGuiTra(true);
    setLoiHopThoaiTra('');

    const daTra = [];
    const loi = [];

    for (const don of nhomHopThoaiTra) {
      try {
        const ketQua = await checkinService.checkout(don.hdks_ma, {
          suat: don.suats.map((item) => ({ donVi: item.don_vi })),
          ghiChu: ghiChuTra.trim() || undefined,
        });
        daTra.push(...(Array.isArray(ketQua?.checkout) ? ketQua.checkout : []));
      } catch (error) {
        loi.push({ hdks_ma: don.hdks_ma, message: toApiError(error).message });
      }
    }

    setDangGuiTra(false);

    if (daTra.length) {
      // Cùng lý do với hộp thoại nhận phòng: giữ ảnh chụp suất tới khi hết fade.
      setHopThoaiTra(false);
      setChonKeys([]);
      leTan.refresh();
    }

    const dong = loi.map((item) => `Đơn ${item.hdks_ma}: ${item.message}`);
    setThongBao(dong.length ? { loi: true, dong } : null);

    if (loi.length && !daTra.length) {
      setLoiHopThoaiTra(dong.join(' · '));
      showToast(loi[0].message, 'error');
    } else if (loi.length) {
      showToast(`Đã trả ${daTra.length} suất, ${loi.length} đơn lỗi`, 'error');
    } else {
      showToast(`Đã trả phòng ${daTra.length} suất`, 'success');
    }
  }, [dangGuiTra, hopThoaiTra, nhomHopThoaiTra, ghiChuTra, leTan, showToast]);

  const huyTraPhong = useCallback(
    async (suat) => {
      const phong = suat.phong_so || suat.phong_ma || `suất ${suat.don_vi}`;
      const dongY = await confirm(
        `Huỷ trả phòng của phòng ${phong} (suất ${suat.don_vi})? Phòng đã được khách đánh giá thì không huỷ được.`,
        { title: 'Huỷ trả phòng', confirmText: 'Huỷ trả phòng', danger: true }
      );
      if (!dongY) return;

      const khoa = khoaSuat(suat);
      setDangHuyTra(khoa);
      try {
        await checkinService.huyCheckout(suat.hdks_ma, suat.don_vi);
        showToast(`Đã huỷ trả phòng ${phong}`, 'success');
        setThongBao(null);
        leTan.refresh();
      } catch (error) {
        showToast(toApiError(error).message, 'error');
      } finally {
        setDangHuyTra('');
      }
    },
    [confirm, leTan, showToast]
  );

  const huyNhanPhong = useCallback(
    async (suat) => {
      const phong = suat.phong_so || suat.phong_ma || `suất ${suat.don_vi}`;
      const dongY = await confirm(
        `Huỷ nhận phòng của phòng ${phong} (suất ${suat.don_vi})? Khách lưu trú và ghi chú đã ghi sẽ mất.`,
        { title: 'Huỷ nhận phòng', confirmText: 'Huỷ nhận phòng', danger: true }
      );
      if (!dongY) return;

      const khoa = khoaSuat(suat);
      setDangHuy(khoa);
      try {
        await checkinService.huyCheckin(suat.hdks_ma, suat.don_vi);
        showToast(`Đã huỷ nhận phòng ${phong}`, 'success');
        setThongBao(null);
        leTan.refresh();
      } catch (error) {
        showToast(toApiError(error).message, 'error');
      } finally {
        setDangHuy('');
      }
    },
    [confirm, leTan, showToast]
  );

  const xoaBoLoc = () => {
    setSearch('');
    setChonKeys([]);
    capNhatLoc({ ngay: '', kg_ma: '', trang_thai: '', tre_gio: '', q: '' });
  };

  const coBoLoc = Boolean(kgMa || trangThai || locTreGio || q || ngay !== homNay);
  const dangTaiLanDau = leTan.loading && leTan.items.length === 0;
  const matKetNoi = Boolean(leTan.error) && leTan.items.length > 0;
  const tongQuan = leTan.tongQuan ?? {};

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto bg-background p-4 sm:p-6">
      {/* ===== Tab nghiệp vụ: nhận/trả phòng | nhận dịch vụ ===== */}
      <div
        role="tablist"
        aria-label="Nghiệp vụ lễ tân"
        className="flex flex-wrap gap-1 rounded-xl border border-outline-variant/60 bg-surface-container-low p-1"
      >
        {[
          { key: 'phong', label: 'Nhận / trả phòng', icon: 'hotel' },
          { key: 'dich-vu', label: 'Nhận dịch vụ', icon: 'room_service' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-4 text-sm font-semibold transition-colors sm:min-h-9 ${
              tab === item.key
                ? 'bg-primary text-on-primary'
                : 'text-on-surface hover:bg-surface-container-lowest'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'dich-vu' ? (
        <KhuDichVu />
      ) : (
        <>
      {/* ===== Đầu trang ===== */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-on-surface sm:text-3xl">Lễ tân – nhận / trả phòng</h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Suất phòng của ngày đang xem, kèm số khách thực tế đã nhận, giờ nhận và giờ trả.
            Bấm vào dòng đã nhận phòng để xem khách lưu trú. Tự cập nhật mỗi{' '}
            {CHU_KY_LAM_MOI_GIAY} giây khi tab đang mở.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {leTan.capNhatLuc && (
            <span className="rounded-full bg-surface-container px-3 py-1 text-xs text-on-surface-variant">
              Cập nhật lúc {gioCapNhat(leTan.capNhatLuc)}
            </span>
          )}
          {leTan.dangCapNhat && (
            <span className="rounded-full bg-primary-container/15 px-3 py-1 text-xs font-semibold text-primary">
              Đang cập nhật…
            </span>
          )}
          {matKetNoi && (
            <span className="rounded-full bg-error-container px-3 py-1 text-xs font-semibold text-on-error-container">
              Mất kết nối, đang thử lại
            </span>
          )}
          <button
            type="button"
            onClick={leTan.refresh}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary-container px-4 text-sm font-semibold text-on-primary hover:bg-primary"
          >
            <span className="material-symbols-outlined text-[20px]">refresh</span>
            Cập nhật ngay
          </button>
        </div>
      </div>

      {/* ===== Thẻ tổng quan ===== */}
      <section aria-label="Tổng quan suất phòng" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-8">
        {THE_TONG_QUAN.map((the) => (
          <div
            key={the.key}
            className="min-w-0 rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-3"
          >
            <div className={`flex items-center gap-1.5 ${the.lop}`}>
              <span className="material-symbols-outlined text-[18px]">{the.icon}</span>
              <span className="truncate text-xs font-medium">{the.nhan}</span>
            </div>
            <p className="mt-1 text-xl font-bold tabular-nums text-on-surface">
              {Number(tongQuan[the.key] ?? 0)}
            </p>
          </div>
        ))}
      </section>

      {/* ===== Ngày + bộ lọc ===== */}
      <section aria-label="Bộ lọc" className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-on-surface">{nhanNgayLeTan(ngay)}</span>
          <button
            type="button"
            onClick={() => capNhatLoc({ ngay: ngayCong(-1) })}
            className={lopNut}
          >
            Hôm qua
          </button>
          <button
            type="button"
            onClick={() => capNhatLoc({ ngay: '' })}
            className={lopNut}
          >
            Hôm nay
          </button>
          <button
            type="button"
            onClick={() => capNhatLoc({ ngay: ngayCong(1) })}
            className={lopNut}
          >
            Ngày mai
          </button>
          <input
            type="date"
            value={ngay}
            min={ngayCong(-1)}
            max={ngayCong(30)}
            onChange={(event) => capNhatLoc({ ngay: event.target.value || '' })}
            aria-label="Chọn ngày xem"
            className="min-h-11 min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary sm:min-h-9"
          />
        </div>

        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm theo mã đơn, tên khách, SĐT hoặc số phòng…"
            aria-label="Tìm suất phòng"
            className={`${lopONhap} md:flex-1`}
          />

          <label className="min-w-0 md:w-64">
            <span className="sr-only">Khung giờ</span>
            <select
              value={kgMa}
              onChange={(event) => capNhatLoc({ kg_ma: event.target.value })}
              className={lopONhap}
            >
              <option value="">Tất cả khung giờ</option>
              {leTan.khungGio.map((kg) => (
                <option key={kg.kg_ma} value={kg.kg_ma}>
                  {kg.kg_ten} · {kg.gio}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {LOC_TRANG_THAI.map((item) => (
            <button
              key={item.value || 'all'}
              type="button"
              onClick={() => capNhatLoc({ trang_thai: item.value })}
              aria-pressed={trangThai === item.value}
              className={`min-h-11 rounded-lg border px-3 text-xs font-semibold transition-colors sm:min-h-9 ${
                trangThai === item.value
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => capNhatLoc({ tre_gio: locTreGio ? '' : 1 })}
            aria-pressed={locTreGio}
            className={`min-h-11 rounded-lg border px-3 text-xs font-semibold transition-colors sm:min-h-9 ${
              locTreGio
                ? 'border-error bg-error text-on-error'
                : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
            }`}
          >
            Trễ giờ trả
          </button>
          {coBoLoc && (
            <button type="button" onClick={xoaBoLoc} className={lopNut}>
              Xoá bộ lọc
            </button>
          )}
        </div>
      </section>

      {/* ===== Thông báo sau khi nhận phòng ===== */}
      {thongBao && (
        <div
          className={`flex flex-wrap items-start justify-between gap-2 rounded-lg p-3 text-sm ${
            thongBao.loi
              ? 'bg-error-container text-on-error-container'
              : 'bg-secondary-fixed text-on-secondary-fixed-variant'
          }`}
        >
          <ul className="min-w-0 space-y-0.5">
            {thongBao.dong.map((dong, index) => (
              <li key={`${index}-${dong}`}>{dong}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setThongBao(null)}
            className="rounded-lg border border-current/30 px-2 py-1 text-xs font-semibold"
          >
            Đóng
          </button>
        </div>
      )}

      {/* ===== Thanh chọn nhiều suất ===== */}
      {suatChon.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/40 bg-primary-container/10 p-2">
          <span className="text-sm font-semibold text-on-surface">
            Đã chọn {suatChon.length} suất · {nhomChon.length} đơn
            {suatTra.length > 0 && suatNhan.length > 0 ? ' (nhận + trả)' : ''}
          </span>
          {suatNhan.length > 0 && (
            <button
              type="button"
              onClick={() => moHopThoai(suatNhan)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-container"
            >
              <span className="material-symbols-outlined text-[18px]">login</span>
              Nhận phòng ({suatNhan.length})
            </button>
          )}
          {suatTra.length > 0 && (
            <button
              type="button"
              onClick={() => moHopThoaiTra(suatTra)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-container"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
              Trả phòng ({suatTra.length})
            </button>
          )}
          <button type="button" onClick={() => setChonKeys([])} className={lopNut}>
            Bỏ chọn
          </button>
        </div>
      )}

      {/* ===== Bảng suất ===== */}
      {dangTaiLanDau ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-16 animate-pulse rounded-lg bg-surface-container" />
          ))}
        </div>
      ) : leTan.error && leTan.items.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-error-container p-4 text-on-error-container">
          <span>{leTan.error}</span>
          <button
            type="button"
            onClick={leTan.refresh}
            className="min-h-11 rounded-lg border border-on-error-container/40 px-3 font-semibold"
          >
            Thử lại
          </button>
        </div>
      ) : leTan.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest p-8 text-center text-outline">
          <span className="material-symbols-outlined text-4xl">luggage</span>
          <p className="mt-2 text-sm text-on-surface">
            {coBoLoc
              ? 'Không có suất phù hợp bộ lọc'
              : 'Không có suất phòng nào trong ngày này'}
          </p>
          <button type="button" onClick={coBoLoc ? xoaBoLoc : () => capNhatLoc({ ngay: '' })} className={`${lopNut} mt-3`}>
            {coBoLoc ? 'Xoá bộ lọc' : 'Về hôm nay'}
          </button>
        </div>
      ) : (
        <>
          <BangSuatPhong
            items={leTan.items}
            ngay={ngay}
            chonKeys={chonKeys}
            dangHuy={dangHuy}
            dangHuyTra={dangHuyTra}
            onToggle={toggle}
            onToggleTrang={toggleTrang}
            onNhanMot={nhanMotSuat}
            onTraMot={traMotSuat}
            onHuy={huyNhanPhong}
            onHuyTra={huyTraPhong}
            onXemKhach={xemKhach.mo}
          />

          <Pagination
            page={leTan.page}
            pageSize={leTan.pageSize}
            total={leTan.total}
            totalPages={leTan.totalPages}
            onPageChange={leTan.setPage}
            onPageSizeChange={leTan.setPageSize}
          />

          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-outline">
            <span>Suất chưa nhận thì tick để nhận; suất đang ở tick để trả.</span>
            <span>Quá giờ chưa tới và trễ giờ trả chỉ cảnh báo, không tự huỷ đơn.</span>
            <span>Trả sớm không nhả suất đã bán; khách đánh giá được ngay sau khi trả.</span>
          </p>
        </>
      )}
        </>
      )}

      <HopThoaiCheckin
        isOpen={hopThoai}
        onClose={() => {
          if (dangGui) return;
          setHopThoai(false);
          setHopThoaiSuat([]);
          setLoiHopThoai('');
          setDaThuGui(false);
        }}
        nhom={nhomHopThoai}
        chiTietDon={chiTietDon}
        dsKhach={dsKhach}
        dsLoi={dsLoiKhach}
        onThemKhach={themKhach}
        onXoaKhach={xoaKhach}
        onDoiKhach={doiKhach}
        ghiChu={ghiChu}
        onChangeGhiChu={setGhiChu}
        submitting={dangGui}
        error={loiHopThoai}
        onSubmit={guiNhanPhong}
      />

      <HopThoaiTraPhong
        isOpen={hopThoaiTra}
        onClose={() => {
          if (dangGuiTra) return;
          setHopThoaiTra(false);
          setHopThoaiTraSuat([]);
          setLoiHopThoaiTra('');
        }}
        nhom={nhomHopThoaiTra}
        ngay={ngay}
        ghiChu={ghiChuTra}
        onChangeGhiChu={setGhiChuTra}
        submitting={dangGuiTra}
        error={loiHopThoaiTra}
        onSubmit={guiTraPhong}
      />

      <HopThoaiKhachSuat
        isOpen={xemKhach.dangMo}
        onClose={xemKhach.dong}
        suat={xemKhach.suat}
        khach={xemKhach.khach}
        loading={xemKhach.loading}
        error={xemKhach.error}
        onThuLai={xemKhach.thuLai}
      />

      <ToastNotification toast={toast} />
    </div>
  );
};

export default LeTan;
