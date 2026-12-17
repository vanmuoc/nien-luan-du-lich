import { useState, useContext, useMemo } from "react";
import { giaPhongService } from "../../../services/khachsan/giaPhongService";
import { khungGioService } from "../../../services/san/khungGioService";
import { AuthContext } from "../../../contexts/AuthContext";
import { useConfirm } from "../../../contexts/ConfirmContext";
import { moTaPhong } from "../../../utils/nhanPhong";
import { ngayVn, giaMacDinhTaiNgay, giaMacDinhHenSauNgay } from "../../../utils/giaHieuLuc";
import {
  Modal,
  PriceInput,
  fmtTimeShort,
  inputCls,
  labelCls,
  primaryBtnCls,
  ghostBtnCls,
  sectionTitleCls,
  formatVnd,
} from "./phongShared";

const EMPTY_DOT = {
  ten_dot: "",
  ngay_bat_dau: "",
  ngay_ket_thuc: "",
  chi_tiet: {},
};
const EMPTY_KG = { kg_ten: "", kg_checkin: "", kg_checkout: "" };

// ✅ Đã giữ nguyên helper xử lý ngày
const formatDateVN = (d) => {
  if (!d) return "";
  const ymd = ymdLocal(d);
  const [y, m, day] = ymd.split("-");
  if (y && m && day) return `${day}/${m}/${y}`;
  return new Date(d).toLocaleDateString("vi-VN");
};

/** Hôm nay dạng `YYYY-MM-DD` theo giờ địa phương (không dùng UTC). */
const todayYmd = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/** Ngày `YYYY-MM-DD` theo giờ địa phương từ `Date`, `YYYY-MM-DD` hoặc ISO của backend. */
const ymdLocal = (value) => {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const theoKhungGio = (rows) => {
  const map = new Map();
  (rows || []).forEach((row) => {
    if (row?.kg_ma) map.set(row.kg_ma, row);
  });
  return map;
};

const groupByDateRange = (rows) => {
  const map = new Map();
  (rows || []).forEach((r) => {
    const ten = r.gp_ten_dot || r.ten_dot || "";
    const start = ymdLocal(r.gp_ngaybatdau || r.ngay_bat_dau);
    const end = ymdLocal(r.gp_ngayketthuc || r.ngay_ket_thuc);
    const key = `${ten}__${start}__${end}`;
    if (!map.has(key)) map.set(key, { key, ten, start, end, items: [] });

    if (Array.isArray(r.chi_tiet)) {
      r.chi_tiet.forEach((ct) => {
        map.get(key).items.push({ kg_ma: ct.kg_ma, gp_giathue: ct.gp_giathue });
      });
    } else {
      map.get(key).items.push(r);
    }
  });
  return Array.from(map.values());
};

const summarizePrices = (items) => {
  const prices = items
    .map((i) => Number(i.gp_giathue))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (prices.length === 0) return "—";
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max
    ? `${formatVnd(min)} đ`
    : `${formatVnd(min)} – ${formatVnd(max)} đ`;
};

const isGroupActive = (group) => {
  const today = todayYmd();
  if (!group.end) return true;
  return group.end >= today;
};

const PhongBangGiaSection = ({
  phong,
  isCreating,
  isDaiDien,
  isReadOnly,
  readOnlyHint = "Giá kế thừa từ phòng đại diện",
  gia,
  showToast,
  expectedQuantity = 1, // ✅ NHẬN PROP NÀY (Mặc định là 1)
  soPhongVatLy = 0,
}) => {
  const confirm = useConfirm();
  const { user } = useContext(AuthContext);
  const ksMa = user?.KS_Ma || user?.ks_ma || null;

  const {
    khungGios = [],
    giaMacDinh = {},
    setGiaMacDinh,
    cacDotGia = [],
    setCacDotGia,
    lichSuGia = [],
    refreshKhungGio,
    refreshGiaMacDinh,
  } = gia || {};

  const locked = !phong && !isCreating;

  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("mac-dinh");
  const [saving, setSaving] = useState(false);

  const [ngayApDung, setNgayApDung] = useState(todayYmd);
  /** Giá người dùng nhập cho các khung giờ tại `ngayApDung` (chưa lưu). */
  const [giaNhap, setGiaNhap] = useState({});

  const [dotOpen, setDotOpen] = useState(false);
  const [dotData, setDotData] = useState(EMPTY_DOT);
  const [dotSaving, setDotSaving] = useState(false);

  const [kgOpen, setKgOpen] = useState(false);
  const [kgData, setKgData] = useState(EMPTY_KG);
  const [kgSaving, setKgSaving] = useState(false);
  const [editingKg, setEditingKg] = useState(null);

  const [selectedKgToAdd, setSelectedKgToAdd] = useState("");

  const [expandedDotKey, setExpandedDotKey] = useState(null);
  const [expandedHistoryKey, setExpandedHistoryKey] = useState(null);

  const activeKhungGios = useMemo(
    () => khungGios.filter((kg) => giaMacDinh[kg.kg_ma] !== undefined),
    [khungGios, giaMacDinh],
  );

  const availableKhungGios = useMemo(
    () => khungGios.filter((kg) => giaMacDinh[kg.kg_ma] === undefined),
    [khungGios, giaMacDinh],
  );

  const groupedCacDotGia = useMemo(
    () => groupByDateRange(cacDotGia),
    [cacDotGia],
  );
  const lichSuGrouped = useMemo(() => groupByDateRange(lichSuGia), [lichSuGia]);

  /** Dòng giá đang phủ ngày áp dụng và dòng hẹn bắt đầu sau ngày đó, theo khung giờ. */
  const giaTaiNgay = useMemo(
    () => theoKhungGio(giaMacDinhTaiNgay(lichSuGia, ngayApDung)),
    [lichSuGia, ngayApDung],
  );
  const giaHenSauNgay = useMemo(
    () => theoKhungGio(giaMacDinhHenSauNgay(lichSuGia, ngayApDung)),
    [lichSuGia, ngayApDung],
  );
  /** Giá đang bán hôm nay — mốc so sánh cho bảng đợt giá đặc biệt. */
  const giaBanHomNay = useMemo(
    () => theoKhungGio(giaMacDinhTaiNgay(lichSuGia, todayYmd())),
    [lichSuGia],
  );
  /** Khung giờ còn hẹn giá bắt đầu sau hôm nay (banner đầu thẻ). */
  const giaHenSauNgayHomNay = useMemo(
    () => theoKhungGio(giaMacDinhHenSauNgay(lichSuGia, todayYmd())),
    [lichSuGia],
  );

  const kgNameMap = useMemo(() => {
    const m = {};
    khungGios.forEach((kg) => (m[kg.kg_ma] = kg.kg_ten));
    return m;
  }, [khungGios]);

  const slotLabel = (kg) =>
    `${fmtTimeShort(kg.kg_checkin)} - ${fmtTimeShort(kg.kg_checkout)}`;

  /**
   * Giá đang áp dụng tại `ngayApDung` — nguồn khởi tạo cho ô nhập giá.
   * `giaMacDinh` chỉ giữ **dòng đang mở** nên có thể là giá hẹn tương lai; đọc từ
   * `lichSuGia` để ô nhập luôn khớp giá bán thật của ngày đã chọn.
   */
  const giaNhapCua = (kgMa) => {
    if (giaNhap[kgMa] !== undefined) return giaNhap[kgMa];
    const row = giaTaiNgay.get(kgMa);
    return row ? String(Math.round(Number(row.gp_giathue))) : "";
  };

  const datGiaNhap = (kgMa, value) =>
    setGiaNhap((prev) => ({ ...prev, [kgMa]: value }));

  /** Khung giờ đã có dòng hẹn bắt đầu **sau** ngày áp dụng. */
  const giaHenCua = (kgMa) => giaHenSauNgay.get(kgMa) || null;

  /** Khung giờ chưa có giá bán tại ngày áp dụng (chỉ có dòng hẹn tương lai). */
  const chuaCoGiaTaiNgay = (kgMa) => !giaTaiNgay.has(kgMa);

  /** Khung giờ sẽ được chèn giá bán trước khi lưu. */
  const seChenTruoc = useMemo(
    () =>
      activeKhungGios.filter((kg) => {
        if (giaTaiNgay.has(kg.kg_ma) || !giaHenSauNgay.has(kg.kg_ma)) return false;
        const nhap = giaNhap[kg.kg_ma];
        const gia = nhap !== undefined ? nhap : 0;
        return Number(gia) > 0;
      }),
    [activeKhungGios, giaTaiNgay, giaHenSauNgay, giaNhap],
  );

  /**
   * "Tồn kho" của phòng đại diện = số phòng vật lý của nhóm (`children.length`).
   * Backend tự tính lại đúng số này khi đọc và khi lưu (`soLuongMacDinh`), nên
   * giao diện phải hiện sẵn **trước** khi lưu, không đợi dữ liệu trả về.
   * Phòng đang tạo dùng số phòng sắp tạo (`expectedQuantity`).
   */
  const tonKhoCuaKhung = (kgMa) => {
    if (isCreating) return Math.max(Number(expectedQuantity) || 1, 1);

    // Số phòng vật lý là sự thật gốc: backend cũng ghi đè `so_luong` bằng đúng số
    // này khi đọc (`getCauHinhGia`) và khi lưu (`saveGiaMacDinh`). Ưu tiên nó để
    // dòng giá cũ lỡ lưu sai vẫn hiện đúng; chỉ khi chưa tải được danh sách phòng
    // con mới đọc `so_luong` do API trả về.
    const soPhongVatLyThat = Number(soPhongVatLy) || 0;
    if (soPhongVatLyThat > 0) return soPhongVatLyThat;

    return Math.max(Number(giaMacDinh?.[kgMa]?.so_luong) || 1, 1);
  };

  const handleAddKhungGio = () => {
    if (!selectedKgToAdd) return;
    setGiaMacDinh((prev) => ({
      ...prev,
      [selectedKgToAdd]: {
        gp_giathue: "",
        so_luong: tonKhoCuaKhung(selectedKgToAdd),
      },
    }));
    setSelectedKgToAdd("");
  };

  const handleRemoveKhungGio = (kg_ma) => {
    setGiaMacDinh((prev) => {
      const newObj = { ...prev };
      delete newObj[kg_ma];
      return newObj;
    });
  };

  const handleSaveMacDinh = async () => {
    if (isCreating) {
      setIsPopupOpen(false);
      showToast("Đã lưu nháp giá mặc định. Hãy bấm Tạo phòng để hoàn tất.");
      return;
    }
    if (!ngayApDung) return showToast("Vui lòng chọn ngày áp dụng.", "error");

    setSaving(true);
    try {
      const dataToSave = activeKhungGios
        .map((kg) => ({
          kg_ma: kg.kg_ma,
          gp_giathue: Number(giaNhapCua(kg.kg_ma) || 0),
          // Backend vẫn tự tính lại (`soLuongMacDinh`), gửi đúng số đang hiện
          // để payload không nói một đằng giao diện hiện một nẻo.
          so_luong: tonKhoCuaKhung(kg.kg_ma),
        }))
        .filter((item) => item.gp_giathue > 0);

      if (dataToSave.length === 0) {
        showToast("Vui lòng nhập ít nhất 1 mức giá.", "error");
        return;
      }

      const ketQua = await giaPhongService.saveGiaMacDinh(
        phong.phong_ma,
        dataToSave,
        ngayApDung,
      );
      const soChenTruoc = Number(ketQua?.so_chen_truoc) || 0;
      showToast(
        soChenTruoc > 0
          ? `Đã lưu bảng giá mặc định cho ${dataToSave.length} khung giờ, thêm giá bán trước cho ${soChenTruoc} khung giờ.`
          : `Đã lưu bảng giá mặc định cho ${dataToSave.length} khung giờ.`,
      );
      setGiaNhap({});
      setIsPopupOpen(false);

      if (refreshGiaMacDinh) await refreshGiaMacDinh();
    } catch (e) {
      const loiDauTien = e.response?.data?.errors?.[0]?.message;
      showToast(
        loiDauTien || e.response?.data?.message || "Lỗi khi lưu",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  const openAddDot = () => {
    const chi_tiet = {};
    activeKhungGios.forEach((kg) => (chi_tiet[kg.kg_ma] = ""));
    setDotData({ ...EMPTY_DOT, chi_tiet });
    setDotOpen(true);
  };

  const handleAddDot = async () => {
    if (!dotData.ten_dot || !dotData.ngay_bat_dau || !dotData.ngay_ket_thuc) {
      return showToast("Vui lòng nhập đầy đủ tên và thời gian.", "error");
    }
    if (dotData.ngay_ket_thuc < dotData.ngay_bat_dau) {
      return showToast("Ngày kết thúc phải sau ngày bắt đầu.", "error");
    }

    const isOverlap = groupedCacDotGia.some((dot) => {
      const dotStart = new Date(dot.start).getTime();
      const dotEnd = new Date(dot.end).getTime();
      const newStart = new Date(dotData.ngay_bat_dau).getTime();
      const newEnd = new Date(dotData.ngay_ket_thuc).getTime();
      return newStart <= dotEnd && newEnd >= dotStart;
    });
    if (isOverlap) {
      return showToast(
        "Khoảng thời gian này đã có đợt giá khác. Vui lòng chọn ngày khác!",
        "error",
      );
    }

    const isTrungTen = groupedCacDotGia.some(
      (dot) => dot.ten === dotData.ten_dot.trim(),
    );
    if (isTrungTen) {
      return showToast(
        `Đã tồn tại đợt giá tên "${dotData.ten_dot}". Vui lòng chọn tên khác.`,
        "error",
      );
    }

    const chiTietArray = Object.keys(dotData.chi_tiet)
      .map((kg_ma) => ({
        kg_ma,
        gp_giathue: Number(dotData.chi_tiet[kg_ma]),
      }))
      .filter((item) => item.gp_giathue > 0);

    if (chiTietArray.length === 0) {
      return showToast("Vui lòng nhập ít nhất 1 giá.", "error");
    }

    if (isCreating) {
      const newDot = { ...dotData, chi_tiet: chiTietArray };
      setCacDotGia((prev) => [...prev, newDot]);
      showToast("Đã lưu nháp đợt giá!");
      setDotOpen(false);
      setDotData(EMPTY_DOT);
      return;
    }

    setDotSaving(true);
    try {
      await giaPhongService.saveDotGia(phong.phong_ma, {
        ten_dot: dotData.ten_dot.trim(),
        ngay_bat_dau: dotData.ngay_bat_dau,
        ngay_ket_thuc: dotData.ngay_ket_thuc,
        chi_tiet: chiTietArray,
      });
      showToast("Thêm đợt giá thành công!");
      setDotOpen(false);
      setDotData(EMPTY_DOT);
      if (refreshGiaMacDinh) await refreshGiaMacDinh();
    } catch (e) {
      showToast(e.response?.data?.message || "Lỗi khi lưu đợt giá", "error");
    } finally {
      setDotSaving(false);
    }
  };

  const handleDeleteDot = async (tenDot) => {
    if (!(await confirm(`Xóa đợt giá "${tenDot}" này?`, { title: "Xác nhận xoá", confirmText: "Xoá", danger: true }))) return;

    if (isCreating) {
      setCacDotGia((prev) =>
        prev.filter((d) => (d.gp_ten_dot || d.ten_dot) !== tenDot),
      );
      showToast("Đã xóa đợt giá nháp!");
      return;
    }

    try {
      await giaPhongService.deleteDotGia(phong.phong_ma, tenDot);
      showToast("Đã xóa đợt giá!");
      if (refreshGiaMacDinh) await refreshGiaMacDinh();
    } catch (e) {
      showToast(e.response?.data?.message || "Lỗi khi xóa", "error");
    }
  };

  const openAddKg = () => {
    setEditingKg(null);
    setKgData(EMPTY_KG);
    setKgOpen(true);
  };

  const openEditKg = (kg) => {
    setEditingKg(kg);
    setKgData({
      kg_ten: kg.kg_ten || "",
      kg_checkin: kg.kg_checkin ? kg.kg_checkin.slice(0, 5) : "",
      kg_checkout: kg.kg_checkout ? kg.kg_checkout.slice(0, 5) : "",
    });
    setKgOpen(true);
  };

  const handleSaveKhungGio = async () => {
    if (!kgData.kg_ten || !kgData.kg_checkin || !kgData.kg_checkout) {
      return showToast("Vui lòng nhập đầy đủ thông tin khung giờ.", "error");
    }
    if (!ksMa) return showToast("Không tìm thấy mã khách sạn.", "error");

    setKgSaving(true);
    try {
      if (editingKg) {
        await khungGioService.update(editingKg.kg_ma, kgData);
        showToast("Cập nhật khung giờ thành công!");
      } else {
        await khungGioService.create(kgData);
        showToast("Thêm khung giờ thành công!");
      }
      setKgOpen(false);
      setKgData(EMPTY_KG);
      setEditingKg(null);
      if (refreshKhungGio) await refreshKhungGio();
    } catch (e) {
      showToast(e.response?.data?.message || "Lỗi khi lưu khung giờ", "error");
    } finally {
      setKgSaving(false);
    }
  };

  // Tổng hợp theo luật backend: "hiệu lực hôm nay" tách khỏi "hẹn áp dụng tương lai"
  // để thẻ này không báo "đã có giá" trong khi nút Gửi duyệt còn thiếu bảng giá.
  // Đếm trên **lichSuGia** (mọi dòng giá), không trên `giaMacDinh` (chỉ dòng đang mở):
  // phòng vừa được chèn giá bán trước vẫn còn dòng hẹn 20/12, nhưng hôm nay đã có giá.
  const tongHopGia = useMemo(() => {
    const activeMas = activeKhungGios.map((kg) => kg.kg_ma);
    const henRows = activeMas
      .map((kgMa) => giaHenSauNgayHomNay.get(kgMa))
      .filter(Boolean);
    return {
      soHieuLuc: activeMas.filter((kgMa) => giaBanHomNay.has(kgMa)).length,
      soChoApDung: henRows.length,
      soDaDatGia: activeMas.filter(
        (kgMa) => giaBanHomNay.has(kgMa) || giaHenSauNgayHomNay.has(kgMa),
      ).length,
      ngayChoApDung:
        henRows
          // `gp_ngaybatdau` của pg là ISO (nửa đêm giờ VN = 17:00Z hôm trước) nên phải
          // đổi theo giờ địa phương; cắt 10 ký tự sẽ lùi một ngày.
          .map((row) => ymdLocal(row.gp_ngaybatdau))
          .filter(Boolean)
          .sort()[0] || "",
    };
  }, [activeKhungGios, giaBanHomNay, giaHenSauNgayHomNay]);
  const soKhungGioDaDatGia = tongHopGia.soDaDatGia;

  return (
    <section>
      <h2 className={sectionTitleCls}>Bảng giá phòng</h2>

      <div className="mt-3 flex flex-col items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <span className="material-symbols-outlined">payments</span>
            </span>
            <div>
              <p className="font-bold text-slate-800 text-lg">
                {locked
                  ? "Chưa thiết lập"
                  : `${soKhungGioDaDatGia} khung giờ đã thiết lập giá`}
              </p>
              <p className="text-sm text-slate-500">
                {groupedCacDotGia.length > 0
                  ? `Đang có ${groupedCacDotGia.length} đợt giá đặc biệt`
                  : "Chưa có đợt giá đặc biệt nào"}
              </p>
              {!locked && tongHopGia.soChoApDung > 0 && (
                <p className="text-sm font-medium text-amber-600">
                  {tongHopGia.soChoApDung} khung giờ chờ áp dụng từ{" "}
                  {ngayVn(tongHopGia.ngayChoApDung)}
                </p>
              )}
            </div>
          </div>
        </div>

        {locked ? (
          <div className="rounded-lg border border-dashed border-blue-500/40 bg-blue-50 px-4 py-2 text-sm text-blue-600">
            Tạo phòng để cấu hình giá
          </div>
        ) : isReadOnly ? (
          <div className="flex items-center gap-2 rounded-lg bg-orange-50 px-4 py-2 text-sm text-orange-600 border border-orange-200">
            <span className="material-symbols-outlined text-[18px]">lock</span>
            {readOnlyHint}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              // Mở lại: nạp giá từ dữ liệu hiện tại của ngày đang chọn.
              setGiaNhap({});
              setIsPopupOpen(true);
            }}
            className={primaryBtnCls}
          >
            <span className="material-symbols-outlined text-[18px]">tune</span>
            Cấu hình bảng giá
          </button>
        )}
      </div>

      <Modal
        isOpen={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
        title="Cấu hình Bảng giá"
        subtitle={moTaPhong(phong)}
        maxWidth="max-w-3xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsPopupOpen(false)}
              className={ghostBtnCls}
            >
              Đóng
            </button>
            {activeTab === "mac-dinh" && !isReadOnly && (
              <button
                type="button"
                onClick={handleSaveMacDinh}
                disabled={saving}
                className={primaryBtnCls}
              >
                {saving
                  ? "Đang lưu..."
                  : isCreating
                    ? "Lưu nháp giá"
                    : "Lưu giá mặc định"}
              </button>
            )}
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex border-b border-slate-200 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab("mac-dinh")}
              className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === "mac-dinh"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              Giá Mặc Định
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("dot-gia")}
              className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors flex items-center gap-1 whitespace-nowrap ${
                activeTab === "dot-gia"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              Đợt Giá Đặc Biệt
              {groupedCacDotGia.length > 0 && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">
                  {groupedCacDotGia.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("lich-su")}
              className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === "lich-su"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              Lịch sử giá
            </button>
          </div>

          {activeTab === "mac-dinh" && (
            <div className="animate-fade-in space-y-4">
              {!isReadOnly && (
                <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <label className="text-sm font-semibold text-slate-800 block">
                      Ngày bắt đầu áp dụng giá mới
                    </label>
                    <p className="text-xs text-slate-500 mt-1">
                      Giá nhập bên dưới là giá bán <span className="font-semibold text-slate-700">từ ngày đã chọn</span>.
                      Khung giờ chưa có giá bán tại ngày đó mà đang hẹn giá từ
                      ngày sau sẽ được <span className="font-semibold text-slate-700">thêm giá bán trước</span>,
                      giá hẹn giữ nguyên.
                    </p>
                    {seChenTruoc.length > 0 && (
                      <p className="mt-1 text-xs font-semibold text-emerald-700">
                        Sẽ thêm giá bán trước cho:{" "}
                        {seChenTruoc.map((kg) => kg.kg_ten).join(", ")}
                      </p>
                    )}
                  </div>
                  <input
                    type="date"
                    value={ngayApDung}
                    min={todayYmd()}
                    onChange={(e) => {
                      setNgayApDung(e.target.value);
                      // Đổi ngày ⇒ nạp lại giá bán của ngày mới, không giữ số đã nhập
                      // của ngày cũ (mỗi ngày là một mức giá khác nhau).
                      setGiaNhap({});
                    }}
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-blue-500 outline-none w-full sm:w-auto sm:shrink-0"
                  />
                </div>
              )}

              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Chọn các khung giờ áp dụng cho phòng này.
                </p>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={openAddKg}
                    className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      add_circle
                    </span>
                    Tạo khung giờ mới
                  </button>
                )}
              </div>

              {!isReadOnly && (
                <div className="flex flex-col sm:flex-row items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <select
                    value={selectedKgToAdd}
                    onChange={(e) => setSelectedKgToAdd(e.target.value)}
                    className="flex-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-blue-500 outline-none"
                  >
                    <option value="">-- Chọn khung giờ muốn áp dụng --</option>
                    {availableKhungGios.map((kg) => (
                      <option key={kg.kg_ma} value={kg.kg_ma}>
                        {kg.kg_ten} ({slotLabel(kg)})
                      </option>
                    ))}
                  </select>

                  <div className="flex gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={handleAddKhungGio}
                      disabled={!selectedKgToAdd}
                      className="flex-1 sm:flex-none justify-center bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-600 disabled:opacity-50 transition flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        add
                      </span>
                      Thêm
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const kg = khungGios.find(
                          (k) => k.kg_ma === selectedKgToAdd,
                        );
                        if (kg) openEditKg(kg);
                      }}
                      disabled={!selectedKgToAdd}
                      className="flex-1 sm:flex-none justify-center bg-white border border-blue-500 text-blue-600 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-50 disabled:opacity-50 disabled:border-slate-300 disabled:text-slate-400 transition flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        edit
                      </span>
                      Sửa
                    </button>
                  </div>
                </div>
              )}

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Khung giờ</th>
                      <th className="px-4 py-3 font-semibold">Thời gian</th>
                      <th className="px-4 py-3 font-semibold w-40">
                        Giá (VNĐ)
                      </th>
                      {isDaiDien && (
                        <th className="px-4 py-3 font-semibold w-24 text-center">
                          Tồn kho
                        </th>
                      )}
                      {!isReadOnly && (
                        <th className="px-4 py-3 font-semibold w-12"></th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeKhungGios.length === 0 ? (
                      <tr>
                        <td
                          colSpan={(isDaiDien ? 4 : 3) + (!isReadOnly ? 1 : 0)}
                          className="px-4 py-6 text-center text-slate-500 italic"
                        >
                          Chưa có khung giờ nào được chọn.
                        </td>
                      </tr>
                    ) : (
                      activeKhungGios.map((kg) => (
                        <tr
                          key={kg.kg_ma}
                          className="hover:bg-slate-50 transition-colors"
                        >
                          <td className="px-4 py-2 font-medium text-slate-800">
                            <div className="flex items-center gap-2">
                              {kg.kg_ten}
                              {!isReadOnly && (
                                <button
                                  onClick={() => openEditKg(kg)}
                                  className="p-1 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors"
                                  title="Sửa tên/giờ của khung này"
                                >
                                  <span className="material-symbols-outlined text-[18px]">
                                    edit
                                  </span>
                                </button>
                              )}
                            </div>
                            {giaHenCua(kg.kg_ma) && (
                              <span className="mt-0.5 block text-[11px] font-semibold text-amber-600">
                                Chờ áp dụng từ{" "}
                                {formatDateVN(giaHenCua(kg.kg_ma).gp_ngaybatdau)}
                                {Number(giaHenCua(kg.kg_ma).gp_giathue) > 0
                                  ? ` · ${formatVnd(giaHenCua(kg.kg_ma).gp_giathue)} đ`
                                  : ""}
                              </span>
                            )}
                            {chuaCoGiaTaiNgay(kg.kg_ma) &&
                              !isReadOnly &&
                              Number(giaNhapCua(kg.kg_ma)) <= 0 && (
                                <span className="mt-0.5 block text-[11px] font-semibold text-amber-600">
                                  Chưa có giá bán từ ngày đã chọn
                                </span>
                              )}
                          </td>
                          <td className="px-4 py-2 text-slate-500">
                            {slotLabel(kg)}
                          </td>
                          <td className="px-4 py-2">
                            {isReadOnly ? (
                              <div className="text-right font-semibold text-blue-600 pr-2">
                                {Number(giaNhapCua(kg.kg_ma)) > 0
                                  ? `${formatVnd(giaNhapCua(kg.kg_ma))} đ`
                                  : "Chưa có giá"}
                              </div>
                            ) : (
                              <div className="flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500/30">
                                <PriceInput
                                  value={giaNhapCua(kg.kg_ma)}
                                  onChange={(v) => datGiaNhap(kg.kg_ma, v)}
                                  className="w-full bg-transparent text-right font-semibold text-blue-600 focus:outline-none placeholder:font-normal placeholder:text-[11px] placeholder:text-slate-400"
                                  placeholder="Nhập giá bán"
                                />
                                <span className="text-xs text-slate-400">
                                  đ
                                </span>
                              </div>
                            )}
                          </td>

                          {isDaiDien && (
                            <td className="px-4 py-2">
                              <div
                                className="w-full rounded border border-slate-200 bg-slate-50 px-2 py-1.5 text-center font-bold text-slate-600 cursor-not-allowed"
                                title="Tự động tính bằng số phòng vật lý của nhóm"
                                aria-label={`Tồn kho ${tonKhoCuaKhung(kg.kg_ma)} phòng vật lý`}
                              >
                                {tonKhoCuaKhung(kg.kg_ma)}
                              </div>
                            </td>
                          )}

                          {!isReadOnly && (
                            <td className="px-4 py-2 text-center">
                              <button
                                onClick={() => handleRemoveKhungGio(kg.kg_ma)}
                                className="text-slate-400 hover:text-red-500 p-1 rounded hover:bg-red-50 transition"
                                title="Bỏ khung giờ khỏi lần lưu này (giá đang áp dụng vẫn giữ)"
                              >
                                <span className="material-symbols-outlined text-[18px]">
                                  delete
                                </span>
                              </button>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {!isReadOnly && (
                <p className="text-[11px] italic leading-relaxed text-slate-400">
                  Bỏ trống ô giá hoặc bỏ một khung giờ chỉ để không cập nhật lần
                  này — giá đang áp dụng vẫn giữ nguyên.
                </p>
              )}
            </div>
          )}

          {/* TAB: ĐỢT GIÁ ĐẶC BIỆT VÀ LỊCH SỬ GIỮ NGUYÊN */}
          {/* ... (Bạn giữ nguyên code của 2 tab này như file tôi đã gửi trước đó) ... */}

          {/* Dưới đây là trích đoạn của 2 tab để đảm bảo code không bị lỗi syntax khi bạn copy toàn bộ */}
          {activeTab === "dot-gia" && (
            <div className="animate-fade-in space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Giá trong đợt này sẽ đè lên giá mặc định.
                </p>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={openAddDot}
                    disabled={activeKhungGios.length === 0}
                    className="flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-600 transition hover:bg-amber-100 disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      add
                    </span>
                    Thêm đợt mới
                  </button>
                )}
              </div>

              {groupedCacDotGia.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50 py-10 text-center">
                  <span className="material-symbols-outlined text-[32px] text-slate-300 mb-2">
                    event_busy
                  </span>
                  <p className="text-sm text-slate-500">
                    Chưa có đợt giá đặc biệt nào.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {groupedCacDotGia.map((dot) => {
                    const isExpanded = expandedDotKey === dot.key;
                    const active = isGroupActive(dot);
                    return (
                      <div
                        key={dot.key}
                        className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                      >
                        <div className="flex items-center justify-between gap-3 p-3 hover:bg-amber-50/30 transition-colors">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedDotKey(isExpanded ? null : dot.key)
                            }
                            className="flex flex-1 items-center gap-2 text-left"
                          >
                            <span
                              className={`material-symbols-outlined text-[18px] text-slate-400 transition-transform ${isExpanded ? "rotate-90" : ""}`}
                            >
                              chevron_right
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <p className="truncate font-semibold text-slate-800">
                                  {dot.ten}
                                </p>
                                {active ? (
                                  <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                                    Đang áp dụng
                                  </span>
                                ) : (
                                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                                    Đã qua
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {formatDateVN(dot.start)} –{" "}
                                {formatDateVN(dot.end)}
                                <span className="ml-2 font-semibold text-amber-600">
                                  {summarizePrices(dot.items)}
                                </span>
                              </p>
                            </div>
                          </button>
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={() => handleDeleteDot(dot.ten)}
                              className="shrink-0 rounded p-1 text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                              title="Xóa đợt giá"
                            >
                              <span className="material-symbols-outlined text-[18px]">
                                delete
                              </span>
                            </button>
                          )}
                        </div>

                        {isExpanded && (
                          <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-3">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="text-xs text-slate-500">
                                  <th className="pb-2 text-left font-medium">
                                    Khung giờ
                                  </th>
                                  <th className="pb-2 text-right font-medium">
                                    Giá
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {dot.items.map((item, idx) => (
                                  <tr key={idx}>
                                    <td className="py-1.5 text-slate-700">
                                      {kgNameMap[item.kg_ma] || item.kg_ma}
                                    </td>
                                    <td className="py-1.5 text-right font-semibold text-blue-600">
                                      {formatVnd(item.gp_giathue)} đ
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === "lich-su" && (
            <div className="animate-fade-in space-y-4">
              <p className="text-sm text-slate-500">
                Lưu trữ toàn bộ các mức giá đã từng áp dụng cho phòng này (Không
                thể sửa).
              </p>

              {lichSuGrouped.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50 py-10 text-center">
                  <span className="material-symbols-outlined text-[32px] text-slate-300 mb-2">
                    history
                  </span>
                  <p className="text-sm text-slate-500">
                    Chưa có lịch sử giá nào.
                  </p>
                </div>
              ) : (
                <div className="max-h-[420px] space-y-2 overflow-y-auto">
                  {lichSuGrouped.map((group) => {
                    const isExpanded = expandedHistoryKey === group.key;
                    const active = isGroupActive(group);
                    const isDefault = group.ten === "MẶC ĐỊNH";
                    return (
                      <div
                        key={group.key}
                        className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedHistoryKey(isExpanded ? null : group.key)
                          }
                          className="flex w-full items-center gap-2 p-3 text-left hover:bg-slate-50 transition-colors"
                        >
                          <span
                            className={`material-symbols-outlined text-[18px] text-slate-400 transition-transform ${isExpanded ? "rotate-90" : ""}`}
                          >
                            chevron_right
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p
                                className={`truncate font-semibold ${
                                  isDefault
                                    ? "text-slate-700"
                                    : "text-amber-600"
                                }`}
                              >
                                {isDefault ? "Giá mặc định" : group.ten}
                              </p>
                              {active && (
                                <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                                  Đang áp dụng
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {formatDateVN(group.start)} –{" "}
                              {group.end ? formatDateVN(group.end) : "nay"}
                              <span className="ml-2 font-semibold text-blue-600">
                                {summarizePrices(group.items)}
                              </span>
                            </p>
                          </div>
                        </button>

                        {isExpanded && (
                          <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-3">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="text-xs text-slate-500">
                                  <th className="pb-2 text-left font-medium">
                                    Khung giờ
                                  </th>
                                  <th className="pb-2 text-right font-medium">
                                    Giá
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {group.items.map((item, idx) => (
                                  <tr key={idx}>
                                    <td className="py-1.5 text-slate-700">
                                      {kgNameMap[item.kg_ma] || item.kg_ma}
                                    </td>
                                    <td className="py-1.5 text-right font-semibold text-blue-600">
                                      {formatVnd(item.gp_giathue)} đ
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      {/* CÁC MODAL CÒN LẠI */}
      <Modal
        isOpen={kgOpen}
        onClose={() => setKgOpen(false)}
        title={editingKg ? "Sửa Khung giờ thuê" : "Thêm Khung giờ thuê"}
        subtitle="Khung giờ này sẽ được áp dụng cho toàn bộ khách sạn"
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setKgOpen(false)}
              className={ghostBtnCls}
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSaveKhungGio}
              disabled={kgSaving}
              className={primaryBtnCls}
            >
              {kgSaving ? "Đang lưu..." : "Lưu khung giờ"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className={labelCls}>
              Tên khung giờ <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="VD: Qua đêm, Theo ngày, 2 tiếng..."
              className={inputCls}
              value={kgData.kg_ten}
              onChange={(e) => setKgData({ ...kgData, kg_ten: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>
                Giờ Check-in <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                className={inputCls}
                value={kgData.kg_checkin}
                onChange={(e) =>
                  setKgData({ ...kgData, kg_checkin: e.target.value })
                }
              />
            </div>
            <div>
              <label className={labelCls}>
                Giờ Check-out <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                className={inputCls}
                value={kgData.kg_checkout}
                onChange={(e) =>
                  setKgData({ ...kgData, kg_checkout: e.target.value })
                }
              />
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={dotOpen}
        onClose={() => setDotOpen(false)}
        title="Tạo đợt giá mới"
        subtitle={moTaPhong(phong)}
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDotOpen(false)}
              className={ghostBtnCls}
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleAddDot}
              disabled={dotSaving}
              className={primaryBtnCls}
            >
              {dotSaving ? "Đang lưu..." : "Lưu đợt giá"}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div className="col-span-2">
              <label className={labelCls}>
                Tên đợt giá <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="VD: Lễ Quốc Khánh 2/9"
                className={inputCls}
                value={dotData.ten_dot}
                onChange={(e) =>
                  setDotData({ ...dotData, ten_dot: e.target.value })
                }
              />
            </div>
            <div>
              <label className={labelCls}>
                Từ ngày <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                className={inputCls}
                value={dotData.ngay_bat_dau}
                onChange={(e) =>
                  setDotData({ ...dotData, ngay_bat_dau: e.target.value })
                }
              />
            </div>
            <div>
              <label className={labelCls}>
                Đến ngày <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                className={inputCls}
                value={dotData.ngay_ket_thuc}
                onChange={(e) =>
                  setDotData({ ...dotData, ngay_ket_thuc: e.target.value })
                }
              />
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-sm font-semibold text-slate-800">
              Bảng giá áp dụng cho đợt này
            </h4>
            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
              {activeKhungGios.map((kg) => {
                const giaHienTai = Number(
                  giaBanHomNay.get(kg.kg_ma)?.gp_giathue,
                );
                return (
                  <div
                    key={kg.kg_ma}
                    className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50 transition-colors"
                  >
                    <div className="min-w-0 text-sm">
                      <p className="font-bold text-slate-700">{kg.kg_ten}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {slotLabel(kg)}
                        {giaHienTai > 0 && (
                          <span className="ml-2 text-slate-400">
                            · Mặc định: {formatVnd(giaHienTai)} đ
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex w-44 items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">
                      <PriceInput
                        value={dotData.chi_tiet[kg.kg_ma]}
                        placeholder={
                          giaHienTai > 0 ? formatVnd(giaHienTai) : "Giá mới..."
                        }
                        onChange={(v) =>
                          setDotData({
                            ...dotData,
                            chi_tiet: { ...dotData.chi_tiet, [kg.kg_ma]: v },
                          })
                        }
                        className="w-full bg-transparent text-right font-bold text-blue-600 focus:outline-none"
                      />
                      <span className="text-sm font-semibold text-slate-400">
                        đ
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Modal>
    </section>
  );
};

export default PhongBangGiaSection;
