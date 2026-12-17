import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { moTaPhong } from "../../../utils/nhanPhong";
import { phongService } from "../../../services/khachsan/phongService";
import {
  Modal,
  PriceInput,
  formatVnd,
  fmtTimeShort,
  primaryBtnCls,
  ghostBtnCls,
} from "./phongShared";
import BulkGiaRoomDetail from "./BulkGiaRoomDetail";

/** Hôm nay theo lịch địa phương (không dùng toISOString để khỏi lệch ngày). */
const todayLocal = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

/** `YYYY-MM-DD` lùi một ngày, trả `dd/mm/yyyy` để hiển thị. */
const previousDayLabel = (value) => {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "";
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]) - 1);
  return date.toLocaleDateString("vi-VN");
};

/** `YYYY-MM-DD` → `dd/mm/yyyy` (rỗng nếu không đọc được). */
const dayLabel = (value) => {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : "";
};

/**
 * Cập nhật bảng giá mặc định cho nhiều phòng (UC-KS-PHONG-02).
 * Bảng khung giờ + nhãn "x/N phòng" bấm được để xem giá hiện tại từng phòng;
 * phòng đã đúng giá mới sẽ được backend bỏ qua khi lưu.
 */
const BulkGiaModal = ({
  isOpen,
  onClose,
  selectedMas = [],
  onSuccess,
  showToast,
}) => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(selectedMas.length > 0);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [prices, setPrices] = useState({});
  const [ngayApDung, setNgayApDung] = useState(todayLocal);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  /** Popover chi tiết đang mở: `{ kgMa, left, top, width, maxH, below }`. */
  const [detail, setDetail] = useState(null);
  const [highlightMa, setHighlightMa] = useState("");
  const [narrow, setNarrow] = useState(
    () => window.matchMedia("(max-width: 639px)").matches,
  );
  const detailRef = useRef(null);
  /** Khóa của lần tải gần nhất: đổi khóa ⇒ nạp lại ô giá, chỉ đổi ngày thì giữ số đã nhập. */
  const initKeyRef = useRef("");

  const phongKey = selectedMas.join(",");

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const onChange = (event) => setNarrow(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Mở hộp thoại hoặc đổi ngày áp dụng: một request lấy khung giờ + giá bán **tại
  // ngày đó** (dòng phủ ngày) và giá hẹn sau ngày. Đổi ngày chỉ tải lại số liệu,
  // giữ nguyên mức giá người dùng đã nhập.
  useEffect(() => {
    if (!isOpen || !phongKey) return;
    const phongMas = phongKey.split(",");
    const initKey = `${phongKey}|${reloadKey}`;
    const isInit = initKeyRef.current !== initKey;
    initKeyRef.current = initKey;
    let ignore = false;

    if (isInit) {
      setLoading(true);
      setLoadError("");
    } else {
      setRefreshing(true);
    }

    phongService
      .getBulkGiaSummary(phongMas, ngayApDung)
      .then((data) => {
        if (ignore) return;
        setSummary(data);
        setLoadError("");
        if (isInit) {
          const init = {};
          (data?.khung_gio || []).forEach((kg) => {
            init[kg.kg_ma] = "";
          });
          setPrices(init);
        }
      })
      .catch((error) => {
        if (ignore) return;
        setLoadError(
          error.response?.data?.message || "Không tải được bảng giá của phòng đã chọn.",
        );
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [isOpen, phongKey, reloadKey, ngayApDung]);

  // Đóng hộp thoại ⇒ lần mở sau nạp lại ô giá từ đầu.
  useEffect(() => {
    if (!isOpen) initKeyRef.current = "";
  }, [isOpen]);

  const retry = () => {
    setLoading(true);
    setLoadError("");
    setFormError("");
    setReloadKey((value) => value + 1);
  };

  // Đóng popover chi tiết: bấm ra ngoài, Esc, cuộn hoặc đổi kích thước.
  // Dưới 640px chi tiết hiện ngay trong khung giờ nên chỉ đóng khi bấm lại nhãn
  // hoặc Esc — không tự đóng khi người dùng cuộn.
  useEffect(() => {
    if (!detail) return;
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      // Chặn trước khi tới `Modal` để chỉ đóng popover, không đóng cả hộp thoại.
      event.preventDefault();
      event.stopPropagation();
      setDetail(null);
    };
    document.addEventListener("keydown", onKeyDown, true);
    if (narrow) {
      return () => document.removeEventListener("keydown", onKeyDown, true);
    }

    const onPointerDown = (event) => {
      if (detailRef.current?.contains(event.target)) return;
      if (event.target.closest?.("[data-gia-badge],[data-room-chip]")) return;
      setDetail(null);
    };
    const onScroll = (event) => {
      if (detailRef.current?.contains(event.target)) return;
      setDetail(null);
    };
    const onResize = () => setDetail(null);

    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [detail, narrow]);

  const rooms = summary?.phong || [];
  const khungGios = summary?.khung_gio || [];

  const giaTheoPhong = useMemo(() => {
    const map = new Map();
    (summary?.gia || []).forEach((row) => {
      map.set(`${row.phong_ma}|${row.kg_ma}`, Number(row.gp_giathue));
    });
    return map;
  }, [summary]);

  /** Giá hẹn áp dụng **sau** ngày đang chọn, theo phòng đại diện + khung giờ. */
  const henTheoPhong = useMemo(() => {
    const map = new Map();
    (summary?.hen || []).forEach((row) => {
      map.set(`${row.phong_ma}|${row.kg_ma}`, {
        gia: Number(row.gp_giathue),
        ngay: row.gp_ngaybatdau || "",
      });
    });
    return map;
  }, [summary]);

  const soPhongHen = useMemo(() => {
    const mas = new Set();
    (summary?.hen || []).forEach((row) => mas.add(row.phong_ma));
    return mas.size;
  }, [summary]);

  const ngayHenSomNhat = useMemo(() => {
    const days = (summary?.hen || []).map((row) => row.gp_ngaybatdau).filter(Boolean);
    return days.sort()[0] || "";
  }, [summary]);

  if (!isOpen) return null;

  const giaCuaPhong = (room, kgMa) =>
    giaTheoPhong.get(`${room.dai_dien_ma}|${kgMa}`);

  const henCuaPhong = (room, kgMa) =>
    henTheoPhong.get(`${room.dai_dien_ma}|${kgMa}`) || null;

  /** Số phòng đang có giá + khoảng giá hiện tại của một khung giờ. */
  const thongKeKg = (kg) => {
    const values = rooms
      .map((room) => giaCuaPhong(room, kg.kg_ma))
      .filter((value) => value != null);
    const distinct = [...new Set(values)];
    const min = distinct.length ? Math.min(...distinct) : 0;
    const max = distinct.length ? Math.max(...distinct) : 0;
    const henRows = rooms
      .map((room) => henCuaPhong(room, kg.kg_ma))
      .filter(Boolean);
    return {
      count: values.length,
      henCount: henRows.length,
      henNgay: henRows.map((row) => row.ngay).filter(Boolean).sort()[0] || "",
      text:
        distinct.length === 0
          ? ""
          : distinct.length === 1
            ? `${formatVnd(min)} đ`
            : `${formatVnd(min)} – ${formatVnd(max)} đ`,
    };
  };

  const openDetailAt = (kgMa, anchor) => {
    if (narrow) {
      setDetail({ kgMa });
      return;
    }
    const rect = anchor.getBoundingClientRect();
    const width = Math.min(360, window.innerWidth - 24);
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const below = spaceBelow >= Math.min(240, spaceAbove);
    const maxH = Math.max(
      120,
      Math.min(360, window.innerHeight - 24, below ? spaceBelow : spaceAbove),
    );

    setDetail({
      kgMa,
      left: Math.min(
        Math.max(12, rect.left),
        Math.max(12, window.innerWidth - width - 12),
      ),
      top: below ? rect.bottom + 6 : Math.max(12, rect.top - 6),
      width,
      maxH,
      below,
    });
  };

  const handleBadgeClick = (event, kgMa) => {
    event.stopPropagation();
    if (detail?.kgMa === kgMa) {
      setDetail(null);
      return;
    }
    openDetailAt(kgMa, event.currentTarget);
  };

  /** Bấm chip phòng: mở khung giờ đầu tiên phòng còn thiếu/sẽ đổi giá. */
  const handleRoomChip = (event, room) => {
    setHighlightMa(room.phong_ma);

    const missing = khungGios.find(
      (kg) => giaCuaPhong(room, kg.kg_ma) == null,
    );
    if (missing) {
      openDetailAt(missing.kg_ma, event.currentTarget);
      return;
    }

    const seDoi = khungGios.find((kg) => {
      const giaMoi = Number(prices[kg.kg_ma] || 0);
      return giaMoi > 0 && giaCuaPhong(room, kg.kg_ma) !== giaMoi;
    });
    if (seDoi) {
      openDetailAt(seDoi.kg_ma, event.currentTarget);
      return;
    }

    showToast?.(`Phòng ${moTaPhong(room)} đã có giá cho tất cả khung giờ.`);
  };

  const setPrice = (kgMa, value) =>
    setPrices((prev) => ({ ...prev, [kgMa]: value }));

  const hasPrice = khungGios.some((kg) => Number(prices[kg.kg_ma] || 0) > 0);
  const canSave =
    !loading && !loadError && khungGios.length > 0 && hasPrice && !saving;

  const handleSave = async () => {
    setFormError("");
    const dataArray = khungGios
      .map((kg) => ({
        kg_ma: kg.kg_ma,
        gp_giathue: Number(prices[kg.kg_ma] || 0),
      }))
      .filter((item) => item.gp_giathue > 0);

    if (dataArray.length === 0) {
      setFormError("Vui lòng nhập ít nhất 1 mức giá.");
      return;
    }
    if (!ngayApDung) {
      setFormError("Vui lòng chọn ngày áp dụng.");
      return;
    }

    setSaving(true);
    try {
      await onSuccess({
        phongMas: selectedMas,
        dataArray,
        ngayApDung,
      });
      onClose();
    } catch (error) {
      setFormError(error.response?.data?.message || "Lỗi khi lưu bảng giá.");
    } finally {
      setSaving(false);
    }
  };

  const detailKg = khungGios.find((kg) => kg.kg_ma === detail?.kgMa);

  const renderDetail = (kgMa) => (
    <BulkGiaRoomDetail
      rooms={rooms}
      giaTheoPhong={giaTheoPhong}
      kgMa={kgMa}
      giaMoi={Number(prices[kgMa] || 0)}
      highlightMa={highlightMa}
      onHighlight={setHighlightMa}
    />
  );

  const renderBadge = (kg, stats) => (
    <button
      type="button"
      data-gia-badge={kg.kg_ma}
      aria-pressed={detail?.kgMa === kg.kg_ma}
      onClick={(event) => handleBadgeClick(event, kg.kg_ma)}
      className={`inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-left text-xs transition ${
        stats.count === 0
          ? "border-dashed border-slate-300 bg-slate-50 text-slate-500 hover:border-blue-400 hover:text-blue-600"
          : stats.count === rooms.length
            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-400"
            : "border-amber-200 bg-amber-50 text-amber-700 hover:border-amber-400"
      }`}
      title="Bấm để xem giá hiện tại của từng phòng"
    >
      <span className="material-symbols-outlined text-[14px]">visibility</span>
      <span className="min-w-0">
        {stats.count === 0
          ? "Chưa phòng nào có giá"
          : stats.count === rooms.length
            ? `Đủ ${stats.count}/${rooms.length} phòng`
            : `${stats.count}/${rooms.length} phòng`}
      </span>
    </button>
  );

  const renderPriceInput = (kg, extraClass = "", placeholder = "Bỏ trống nếu không đổi") => (
    <div
      className={`flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 focus-within:border-blue-500 ${extraClass}`}
    >
      <PriceInput
        value={prices[kg.kg_ma] || ""}
        onChange={(value) => setPrice(kg.kg_ma, value)}
        className="w-full min-w-0 text-right font-bold text-blue-600 outline-none placeholder:font-normal placeholder:text-slate-400"
        placeholder={placeholder}
      />
      <span className="shrink-0 text-xs text-slate-400">đ</span>
    </div>
  );

  const emptyKhungGio = !loading && !loadError && khungGios.length === 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Cập nhật bảng giá hàng loạt"
      subtitle={`Áp dụng cho ${summary?.tong_phong || selectedMas.length} phòng đang chọn`}
      maxWidth="max-w-3xl"
      footer={
        <>
          <button type="button" onClick={onClose} className={ghostBtnCls}>
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!canSave}
            className={primaryBtnCls}
          >
            {saving ? "Đang lưu..." : "Áp dụng"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {rooms.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500">
              Phòng đang chọn:
            </span>
            {rooms.map((room) => (
              <button
                key={room.phong_ma}
                type="button"
                data-room-chip={room.phong_ma}
                aria-pressed={highlightMa === room.phong_ma}
                onClick={(event) => handleRoomChip(event, room)}
                className={`rounded-full border px-2 py-0.5 text-xs transition ${
                  highlightMa === room.phong_ma
                    ? "border-blue-400 bg-blue-50 font-semibold text-blue-700 ring-2 ring-blue-300"
                    : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"
                }`}
              >
                {moTaPhong(room)}
              </button>
            ))}
          </div>
        )}

        <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
          <label
            htmlFor="bulk-gia-ngay-ap-dung"
            className="mb-2 block text-sm font-semibold text-slate-800"
          >
            Ngày bắt đầu áp dụng
          </label>
          <input
            id="bulk-gia-ngay-ap-dung"
            type="date"
            value={ngayApDung}
            min={todayLocal()}
            onChange={(event) => setNgayApDung(event.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
          />
          {refreshing && (
            <p className="mt-1 text-xs font-medium text-blue-600">
              Đang tải giá của ngày đã chọn...
            </p>
          )}
          {ngayApDung && soPhongHen > 0 && (
            <p className="mt-2 text-xs text-slate-600">
              <span className="font-semibold text-amber-700">{soPhongHen} phòng</span>{" "}
              đang hẹn giá từ{" "}
              <span className="font-semibold text-slate-800">
                {dayLabel(ngayHenSomNhat)}
              </span>
              : sẽ <span className="font-semibold text-slate-800">thêm giá bán trước</span>{" "}
              cho khoảng từ {dayLabel(ngayApDung)} tới trước ngày hẹn, giá hẹn giữ nguyên.
            </p>
          )}
          {ngayApDung && soPhongHen === 0 && (
            <p className="mt-2 text-xs text-slate-500">
              * Giá cũ của các phòng sẽ được đóng vào ngày{" "}
              <span className="font-semibold text-slate-700">
                {previousDayLabel(ngayApDung)}
              </span>
              , sau đó áp dụng mức giá mới.
            </p>
          )}
        </div>

        {formError && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
          >
            {formError}
          </p>
        )}

        {loading && (
          <div className="space-y-2 rounded-xl border border-slate-200 p-4">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="h-12 animate-pulse rounded-lg bg-slate-100"
              />
            ))}
          </div>
        )}

        {!loading && loadError && (
          <div className="rounded-xl border border-dashed border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>{loadError}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-2 font-semibold underline"
            >
              Thử lại
            </button>
          </div>
        )}

        {emptyKhungGio && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
            Khách sạn chưa có khung giờ thuê nào. Hãy thêm khung giờ trước khi
            cập nhật bảng giá.
          </div>
        )}

        {!loading && !loadError && khungGios.length > 0 && (
          <>
            {/* Desktop: bảng khung giờ + nhãn hiện tại + ô giá mới. */}
            {!narrow && (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-slate-50">
                    <tr>
                      <th className="w-[38%] p-3 font-semibold">Khung giờ</th>
                      <th className="w-[34%] p-3 font-semibold">Hiện tại</th>
                      <th className="w-[28%] p-3 font-semibold">
                        Giá mới (VNĐ)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {khungGios.map((kg) => {
                      const stats = thongKeKg(kg);
                      return (
                        <tr key={kg.kg_ma}>
                          <td className="p-3">
                            <p className="font-bold text-slate-800">
                              {kg.kg_ten}
                            </p>
                            <p className="text-xs text-slate-500">
                              {fmtTimeShort(kg.kg_checkin)} -{" "}
                              {fmtTimeShort(kg.kg_checkout)}
                            </p>
                          </td>
                          <td className="p-3">
                            {renderBadge(kg, stats)}
                            {stats.text && (
                              <p className="mt-1 text-xs font-semibold text-slate-700">
                                {stats.text}
                              </p>
                            )}
                            {stats.henCount > 0 && (
                              <p className="mt-1 text-[11px] font-semibold text-amber-600">
                                {stats.henCount}/{rooms.length} phòng hẹn giá từ{" "}
                                {dayLabel(stats.henNgay)}
                              </p>
                            )}
                          </td>
                          <td className="p-3">
                            {renderPriceInput(kg, "", "Bỏ trống = giữ giá")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Mobile: mỗi khung giờ một khối, chi tiết hiện ngay bên dưới. */}
            {narrow && (
              <div className="space-y-3">
                {khungGios.map((kg) => {
                  const stats = thongKeKg(kg);
                  return (
                    <div
                      key={kg.kg_ma}
                      className="rounded-xl border border-slate-200 p-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800">
                            {kg.kg_ten}
                          </p>
                          <p className="text-xs text-slate-500">
                            {fmtTimeShort(kg.kg_checkin)} -{" "}
                            {fmtTimeShort(kg.kg_checkout)}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          {renderBadge(kg, stats)}
                          {stats.text && (
                            <span className="text-xs font-semibold text-slate-700">
                              {stats.text}
                            </span>
                          )}
                          {stats.henCount > 0 && (
                            <span className="text-[11px] font-semibold text-amber-600">
                              {stats.henCount}/{rooms.length} phòng hẹn từ{" "}
                              {dayLabel(stats.henNgay)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-2">{renderPriceInput(kg)}</div>

                      {detail?.kgMa === kg.kg_ma && (
                        <div className="mt-3 border-t border-slate-100 pt-3">
                          {renderDetail(kg.kg_ma)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {!narrow &&
        detail &&
        detailKg &&
        createPortal(
          <div
            ref={detailRef}
            role="dialog"
            aria-label="Giá hiện tại của từng phòng"
            style={{
              position: "fixed",
              left: detail.left,
              top: detail.top,
              width: detail.width,
              maxHeight: detail.maxH,
              transform: detail.below ? undefined : "translateY(-100%)",
            }}
            className="z-[80] overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 shadow-2xl"
          >
            <p className="mb-2 text-sm font-semibold text-slate-800">
              {detailKg.kg_ten}{" "}
              <span className="font-normal text-slate-500">
                ({fmtTimeShort(detailKg.kg_checkin)} -{" "}
                {fmtTimeShort(detailKg.kg_checkout)})
              </span>
            </p>
            {renderDetail(detailKg.kg_ma)}
          </div>,
          document.body,
        )}
    </Modal>
  );
};

export default BulkGiaModal;
