// src/pages/hotel/TraCuuPhong.jsx
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ToastNotification from '../../components/common/Crud/ToastNotification';
import DaiNgay from '../../components/hotel/tracuuphong/DaiNgay';
import BangDichVuTheoNgay from '../../components/hotel/tracuuphong/BangDichVuTheoNgay';
import CheDoLuoi from '../../components/hotel/tracuuphong/CheDoLuoi';
import CheDoDanhSach from '../../components/hotel/tracuuphong/CheDoDanhSach';
import HopThoaiCheckin from '../../components/letan/HopThoaiCheckin';
import HopThoaiTraPhong from '../../components/letan/HopThoaiTraPhong';
import HopThoaiKhachSuat from '../../components/letan/HopThoaiKhachSuat';
import KhuDichVu from '../../components/letan/KhuDichVu';
import { useToast } from '../../components/hotel/phong/phongShared';
import { useConfirm } from '../../contexts/ConfirmContext';
import { useTonDichVuTraCuu } from '../../hooks/useTonDichVuTraCuu';
import { useNghiepVuSuat } from '../../hooks/useNghiepVuSuat';
import { useKhachSuat } from '../../hooks/useKhachSuat';
import { datPhongKSService } from '../../services/khachsan/datPhongService';
import { checkinService } from '../../services/khachsan/checkinService';
import { tonPhongKSService } from '../../services/khachsan/tonPhongKSService';
import { toApiError } from '../../config/http';
import { CHU_KY_LAM_MOI_GIAY, ngayIso } from '../../utils/traCuuPhong';
import {
  coTheNhan,
  coTheTra,
  gomTheoDon,
  khachGuiLen,
  khoaSuat,
  loiDinhDangKhach,
  lyDoKhoaNhan,
  moTaCanhBaoLuot,
  moTaLoiCheckin,
  soKhachToiDaSuat,
  taoKhachTrong,
  truongKhachThieu,
} from '../../utils/leTan';

const LOP_CHE_DO =
  'min-h-11 rounded-lg px-4 text-label-md font-semibold transition-colors sm:min-h-9';

/**
 * Tra cứu phòng (UC-KS-TRACUU-01) + nghiệp vụ lễ tân (UC-KS-CHECKIN-01,
 * UC-KS-TRAPHONG-01) trên **một** trang:
 *
 * - **Lưới phòng** (mặc định): lưới phòng vật lý × khung giờ như cũ; ô đã bán hiện
 *   trạng thái con chờ nhận / quá giờ / đang ở / đã trả (`TON-21`). Panel chi tiết ô có
 *   nút Nhận/Trả/Huỷ nhận/Huỷ trả.
 * - **Danh sách suất**: bảng lễ tân (thẻ tổng quan, bộ lọc, tick nhiều suất) đặt ngay
 *   trong trang; hộp thoại nhận/trả dùng đúng `GET /api/le-tan`.
 * - **Nhận dịch vụ**: nhúng nguyên tab dịch vụ của lễ tân (`KhuDichVu` —
 *   UC-KS-CHECKINDV-01) để lễ tân vừa tra cứu phòng vừa nhận/huỷ lượt dịch vụ mà không
 *   phải chuyển sang `/hotel/le-tan`.
 * - Ba chế độ có **bộ lọc + khoá phân trang URL riêng** (lưới: `page`; danh sách:
 *   `s_page`), ngày dùng chung `ngay`; trang lễ tân `/hotel/le-tan` vẫn chạy song song.
 * - Mọi thao tác ghi đi qua service hiện có; sau khi xong tăng `lanCapNhat` để cả hai
 *   chế độ và bảng dịch vụ cùng nạp lại.
 */
const TraCuuPhong = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const confirm = useConfirm();
  const [toast, showToast] = useToast();

  const ngay = searchParams.get('ngay') || ngayIso();
  const xemRaw = searchParams.get('xem');
  const xem = xemRaw === 'danh-sach' || xemRaw === 'dich-vu' ? xemRaw : 'luoi';

  const [lanCapNhat, setLanCapNhat] = useState(0);
  const capNhatSauThaoTac = useCallback(() => setLanCapNhat((value) => value + 1), []);

  const dichVu = useTonDichVuTraCuu({ tu_ngay: ngay, so_ngay: 7 });
  const xemKhach = useKhachSuat();
  const { timSuat, dangTai: dangTaiSuat } = useNghiepVuSuat();

  const doiCheDo = useCallback(
    (next) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (next === 'luoi') params.delete('xem');
          else params.set('xem', next);
          return params;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  /**
   * Đổi ngày đang xem — dùng chung cho dải ngày, nút gợi ý “khách có đơn ngày khác”
   * (`TON-31`) và mọi chỗ cần nhảy ngày. Luôn đưa hai chế độ về trang 1 (FE-PAG-05).
   */
  const doiNgay = useCallback(
    (giaTri) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (giaTri === ngayIso()) params.delete('ngay');
          else params.set('ngay', giaTri);
          params.set('page', '1');
          params.set('s_page', '1');
          return params;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const capNhatNgay = useCallback(() => setLanCapNhat((value) => value + 1), []);

  // Bảng dịch vụ nạp lại sau thao tác / bấm "Cập nhật ngay" (bỏ qua lần mount đầu).
  const lamMoiDichVu = dichVu.refresh;
  const tokenDichVu = useRef(lanCapNhat);
  useEffect(() => {
    if (tokenDichVu.current === lanCapNhat) return;
    tokenDichVu.current = lanCapNhat;
    lamMoiDichVu();
  }, [lanCapNhat, lamMoiDichVu]);

  // ===== Hộp thoại nhận phòng =====
  const [hopThoai, setHopThoai] = useState(false);
  const [hopThoaiSuat, setHopThoaiSuat] = useState([]);
  const [dsKhach, setDsKhach] = useState({});
  const [ghiChu, setGhiChu] = useState('');
  const [dangGui, setDangGui] = useState(false);
  const [loiHopThoai, setLoiHopThoai] = useState('');
  const [daThuGui, setDaThuGui] = useState(false);
  const [chiTietDon, setChiTietDon] = useState({});

  // ===== Hộp thoại trả phòng =====
  const [hopThoaiTra, setHopThoaiTra] = useState(false);
  const [hopThoaiTraSuat, setHopThoaiTraSuat] = useState([]);
  const [ghiChuTra, setGhiChuTra] = useState('');
  const [dangGuiTra, setDangGuiTra] = useState(false);
  const [loiHopThoaiTra, setLoiHopThoaiTra] = useState('');

  // ===== Khoá nút khi đang huỷ nhận/trả =====
  const [xuLy, setXuLy] = useState('');
  const [xuLyKhoa, setXuLyKhoa] = useState('');
  // Mã phòng đang gọi vô hiệu / mở lại (UC-KS-VOHIEU-01) — khoá nút của đúng phòng đó.
  const [xuLyVoHieu, setXuLyVoHieu] = useState('');

  const nhomHopThoai = useMemo(() => gomTheoDon(hopThoaiSuat), [hopThoaiSuat]);
  const nhomHopThoaiTra = useMemo(() => gomTheoDon(hopThoaiTraSuat), [hopThoaiTraSuat]);

  /** Lỗi định dạng theo từng khách, chỉ dựng sau lần bấm Xác nhận đầu tiên (`CI-27`). */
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
          [ma]: {
            loading: false,
            error: '',
            dichVu: Array.isArray(don?.dichVu) ? don.dichVu : [],
          },
        }));
      } catch (error) {
        setChiTietDon((prev) => ({
          ...prev,
          [ma]: { loading: false, error: toApiError(error).message, dichVu: [] },
        }));
      }
    }
  }, []);

  const moNhan = useCallback(
    (dsSuat) => {
      const biKhoa = dsSuat.filter((suat) => !coTheNhan(suat));
      const ds = dsSuat.filter(coTheNhan);
      const lyDo = biKhoa.map(lyDoKhoaNhan).find(Boolean);
      if (!ds.length) {
        showToast(lyDo || 'Suất này không còn ở trạng thái chờ nhận', 'error');
        return;
      }
      if (biKhoa.length) {
        showToast(`${lyDo || 'Có suất chưa tới cửa sổ nhận phòng'} · bỏ ${biKhoa.length} suất`, 'error');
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
      setHopThoai(true);
      taiChiTietDon([...new Set(ds.map((suat) => suat.hdks_ma))]);
    },
    [taiChiTietDon, showToast]
  );

  const moTra = useCallback(
    (dsSuat) => {
      const ds = dsSuat.filter(coTheTra);
      if (!ds.length) {
        showToast('Suất này không còn ở trạng thái đang ở', 'error');
        return;
      }

      setHopThoaiTraSuat(ds);
      setGhiChuTra('');
      setLoiHopThoaiTra('');
      setHopThoaiTra(true);
    },
    [showToast]
  );

  /** Thêm biểu mẫu khách — dừng ở sức chứa phòng (`CI-26`). */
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

  /** Mỗi đơn một `POST` nhận phòng — đơn nào lỗi thì báo riêng (`CI-11`). */
  const guiNhanPhong = useCallback(async () => {
    if (dangGui || !hopThoai || !nhomHopThoai.length) return;

    // Chặn lại ở FE trước khi gửi: suất có thể đã ra khỏi cửa sổ nhận phòng trong lúc hộp
    // thoại đang mở (auto làm mới 20 giây ở trang) — BE vẫn là nơi chặn cuối (`CI-30`).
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
        loi.push({
          hdks_ma: don.hdks_ma,
          message: moTaLoiCheckin(toApiError(error), don.suats),
        });
      }
    }

    setDangGui(false);

    if (daNhan.length) {
      setHopThoai(false);
      capNhatSauThaoTac();
    }

    const dong = [
      ...canhBao.map(moTaCanhBaoLuot).filter(Boolean),
      ...loi.map((item) => `Đơn ${item.hdks_ma}: ${item.message}`),
    ];

    if (loi.length && !daNhan.length) {
      setLoiHopThoai(loi.map((item) => `Đơn ${item.hdks_ma}: ${item.message}`).join(' · '));
      showToast(loi[0].message, 'error');
    } else if (loi.length) {
      showToast(`Đã nhận ${daNhan.length} suất, ${loi.length} đơn lỗi`, 'error');
    } else {
      showToast(`Đã nhận phòng ${daNhan.length} suất`, 'success');
      if (dong.length) showToast(dong.join(' · '), 'success');
    }
  }, [dangGui, hopThoai, nhomHopThoai, dsKhach, ghiChu, capNhatSauThaoTac, showToast]);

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
      setHopThoaiTra(false);
      capNhatSauThaoTac();
    }

    const dong = loi.map((item) => `Đơn ${item.hdks_ma}: ${item.message}`);

    if (loi.length && !daTra.length) {
      setLoiHopThoaiTra(dong.join(' · '));
      showToast(loi[0].message, 'error');
    } else if (loi.length) {
      showToast(`Đã trả ${daTra.length} suất, ${loi.length} đơn lỗi`, 'error');
    } else {
      showToast(`Đã trả phòng ${daTra.length} suất`, 'success');
    }
  }, [dangGuiTra, hopThoaiTra, nhomHopThoaiTra, ghiChuTra, capNhatSauThaoTac, showToast]);

  const huyTraPhong = useCallback(
    async (suat) => {
      const phong = suat?.phong_so || suat?.phong_ma || `suất ${suat?.don_vi}`;
      const dongY = await confirm(
        `Huỷ trả phòng của phòng ${phong} (suất ${suat.don_vi})? Phòng đã được khách đánh giá thì không huỷ được.`,
        { title: 'Huỷ trả phòng', confirmText: 'Huỷ trả phòng', danger: true }
      );
      if (!dongY) return;

      setXuLy('huy-tra');
      setXuLyKhoa(khoaSuat(suat));
      try {
        await checkinService.huyCheckout(suat.hdks_ma, suat.don_vi);
        showToast(`Đã huỷ trả phòng ${phong}`, 'success');
        capNhatSauThaoTac();
      } catch (error) {
        showToast(toApiError(error).message, 'error');
      } finally {
        setXuLy('');
        setXuLyKhoa('');
      }
    },
    [confirm, capNhatSauThaoTac, showToast]
  );

  const huyNhanPhong = useCallback(
    async (suat) => {
      const phong = suat?.phong_so || suat?.phong_ma || `suất ${suat?.don_vi}`;
      const dongY = await confirm(
        `Huỷ nhận phòng của phòng ${phong} (suất ${suat.don_vi})? Khách lưu trú và ghi chú đã ghi sẽ mất.`,
        { title: 'Huỷ nhận phòng', confirmText: 'Huỷ nhận phòng', danger: true }
      );
      if (!dongY) return;

      setXuLy('huy-nhan');
      setXuLyKhoa(khoaSuat(suat));
      try {
        await checkinService.huyCheckin(suat.hdks_ma, suat.don_vi);
        showToast(`Đã huỷ nhận phòng ${phong}`, 'success');
        capNhatSauThaoTac();
      } catch (error) {
        showToast(toApiError(error).message, 'error');
      } finally {
        setXuLy('');
        setXuLyKhoa('');
      }
    },
    [confirm, capNhatSauThaoTac, showToast]
  );

  /**
   * Panel chi tiết chỉ biết `hdks_ma` + `don_vi`; hỏi lại đúng suất từ danh sách lễ tân
   * rồi mở hộp thoại (dùng chung một đường với chế độ danh sách).
   */
  const timSuatCuaO = useCallback(
    async (don) => {
      try {
        const suat = await timSuat({ hdks_ma: don?.hdks_ma, don_vi: don?.don_vi, ngay });
        if (!suat) {
          showToast(
            `Không tìm thấy suất ${don?.don_vi ?? ''} của đơn ${don?.hdks_ma ?? ''} trong ngày ${ngay}`,
            'error'
          );
          return null;
        }
        return suat;
      } catch (error) {
        showToast(toApiError(error).message, 'error');
        return null;
      }
    },
    [timSuat, ngay, showToast]
  );

  const nhanTuO = useCallback(
    async (don) => {
      const suat = await timSuatCuaO(don);
      if (suat) moNhan([suat]);
    },
    [timSuatCuaO, moNhan]
  );

  const traTuO = useCallback(
    async (don) => {
      const suat = await timSuatCuaO(don);
      if (suat) moTra([suat]);
    },
    [timSuatCuaO, moTra]
  );

  /**
   * Vô hiệu / mở lại phòng hoặc **một khung giờ** của phòng (UC-KS-VOHIEU-01, `VH-09`).
   * BE chặn khi còn đơn từ hôm nay (đúng khung giờ khi vô hiệu lẻ) nên FE chỉ hỏi xác nhận,
   * gọi API rồi làm mới lưới + panel; lỗi hiển thị nguyên văn message của BE (kèm ngày/khung
   * giờ/mã đơn khi bị chặn).
   */
  const voHieuPhong = useCallback(
    async (phongMa, kgMa = null, kgTen = '', laNhom = false) => {
      const phamVi = kgMa
        ? `khung giờ ${kgTen || 'này'}`
        : laNhom
          ? 'cả nhóm phòng'
          : 'cả phòng';
      const dongY = await confirm(
        `Vô hiệu ${phamVi} từ hôm nay? Khách sẽ không đặt được ${
          kgMa ? 'khung giờ này' : laNhom ? 'nhóm phòng này' : 'phòng này'
        } cho tới khi mở lại.`,
        { title: 'Vô hiệu phòng', confirmText: 'Vô hiệu', danger: true }
      );
      if (!dongY) return;

      setXuLyVoHieu(phongMa);
      try {
        const data = await tonPhongKSService.voHieu(phongMa, kgMa);
        showToast(data?.message || 'Đã vô hiệu phòng', 'success');
        capNhatSauThaoTac();
      } catch (error) {
        showToast(toApiError(error).message, 'error');
      } finally {
        setXuLyVoHieu('');
      }
    },
    [confirm, capNhatSauThaoTac, showToast]
  );

  const moLaiPhong = useCallback(
    async (phongMa, kgMa = null) => {
      setXuLyVoHieu(phongMa);
      try {
        const data = await tonPhongKSService.moLai(phongMa, kgMa);
        showToast(data?.message || 'Đã mở lại phòng', 'success');
        capNhatSauThaoTac();
      } catch (error) {
        showToast(toApiError(error).message, 'error');
      } finally {
        setXuLyVoHieu('');
      }
    },
    [capNhatSauThaoTac, showToast]
  );

  // ≥2560px (4xl) dùng master–detail: bỏ `overflow-y-auto` để `sticky` của panel chi tiết ô
  // bám theo trang cuộn thật (khung này không tự cuộn vì cao theo nội dung) — `FE-RSP-02`.
  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto bg-background p-4 sm:p-6 4xl:overflow-y-visible">
      {/* ===== Đầu trang ===== */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-headline-md font-headline-md font-bold text-on-surface">
            Tra cứu phòng trống
          </h1>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            {xem === 'dich-vu'
              ? 'Dịch vụ khách đã mua theo ngày, số lượt đã dùng và lượt còn lại; nhận/huỷ lượt ngay tại chỗ.'
              : 'Xem lưới phòng vật lý hoặc danh sách suất của ngày; nhận/trả phòng ngay tại chỗ.'}{' '}
            Tự cập nhật mỗi {CHU_KY_LAM_MOI_GIAY} giây khi tab đang mở.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Chế độ xem"
            className="inline-flex rounded-lg border border-outline-variant bg-surface-container-lowest p-0.5"
          >
            <button
              type="button"
              onClick={() => doiCheDo('luoi')}
              aria-pressed={xem === 'luoi'}
              className={`${LOP_CHE_DO} ${
                xem === 'luoi'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface hover:bg-surface-container-low'
              }`}
            >
              Lưới phòng
            </button>
            <button
              type="button"
              onClick={() => doiCheDo('danh-sach')}
              aria-pressed={xem === 'danh-sach'}
              className={`${LOP_CHE_DO} ${
                xem === 'danh-sach'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface hover:bg-surface-container-low'
              }`}
            >
              Danh sách suất
            </button>
            <button
              type="button"
              onClick={() => doiCheDo('dich-vu')}
              aria-pressed={xem === 'dich-vu'}
              className={`${LOP_CHE_DO} ${
                xem === 'dich-vu'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface hover:bg-surface-container-low'
              }`}
            >
              Nhận dịch vụ
            </button>
          </div>

          {xem !== 'dich-vu' && (
            <button
              type="button"
              onClick={capNhatNgay}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary-container px-4 text-label-md font-semibold text-on-primary hover:bg-primary"
            >
              <span className="material-symbols-outlined text-[20px]">refresh</span>
              Cập nhật ngay
            </button>
          )}
        </div>
      </div>

      {xem === 'dich-vu' ? (
        <KhuDichVu />
      ) : (
        <>
          <DaiNgay ngay={ngay} onChange={doiNgay} />

          {xem === 'luoi' ? (
            <CheDoLuoi
              ngay={ngay}
              onDoiNgay={doiNgay}
              xuLy={xuLy}
              dangTaiSuat={dangTaiSuat}
              onNhanO={nhanTuO}
              onTraO={traTuO}
              onHuyNhanO={huyNhanPhong}
              onHuyTraO={huyTraPhong}
              onVoHieuO={voHieuPhong}
              onMoLaiO={moLaiPhong}
              xuLyVoHieu={xuLyVoHieu}
              refreshToken={lanCapNhat}
            />
          ) : (
            <CheDoDanhSach
              ngay={ngay}
              xuLy={xuLy}
              xuLyKhoa={xuLyKhoa}
              refreshToken={lanCapNhat}
              onNhan={moNhan}
              onTra={moTra}
              onHuyNhan={huyNhanPhong}
              onHuyTra={huyTraPhong}
              onXemKhach={xemKhach.mo}
            />
          )}

          <BangDichVuTheoNgay
            items={dichVu.items}
            meta={dichVu.meta}
            loading={dichVu.loading}
            error={dichVu.error}
            onThuLai={dichVu.refresh}
          />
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

export default TraCuuPhong;
