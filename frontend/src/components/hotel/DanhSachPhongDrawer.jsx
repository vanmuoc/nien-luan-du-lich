// src/components/hotel/DanhSachPhongDrawer.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom"; // <-- THÊM IMPORT
import phongService from "../../services/khachsan/phongService";
import ToastNotification from "../common/Crud/ToastNotification";
import BangGiaPhongModal from "./BangGiaPhongModal";

const STATUS_STYLE = {
  TTDP01: { badge: "bg-slate-100 text-slate-600", bar: "bg-slate-300" },
  TTDP02: { badge: "bg-amber-50 text-amber-700", bar: "bg-amber-400" },
  TTDP03: { badge: "bg-emerald-50 text-emerald-700", bar: "bg-emerald-500" },
  TTDP04: { badge: "bg-red-50 text-red-600", bar: "bg-red-500" },
};
const DEFAULT_STATUS = STATUS_STYLE.TTDP01;

const DanhSachPhongDrawer = ({ isOpen, onClose, tang, ksMa }) => {
  const navigate = useNavigate(); // <-- THÊM HOOK
  const [phongs, setPhongs] = useState([]);
  const [loading, setLoading] = useState(false);

  const [requesting, setRequesting] = useState(null);
  const [yeuCau, setYeuCau] = useState("");
  const [sending, setSending] = useState(false);

  const [isPriceModalOpen, setIsPriceModalOpen] = useState(false);
  const [selectedPhongForPrice, setSelectedPhongForPrice] = useState(null);

  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };

  const fetchPhong = async () => {
    if (!tang) return;
    try {
      setLoading(true);
      const res = await phongService.getAllByTang(tang.tang_stt);
      setPhongs(res.data || []);
    } catch (error) {
      showToast("Lỗi tải danh sách phòng", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setRequesting(null);
      fetchPhong();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, tang]);

  // Nhấn Esc để đóng
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const handleXoaPhong = async (id, ten) => {
    if (!window.confirm(`Xóa ${ten}?`)) return;
    try {
      await phongService.delete(id);
      showToast("Đã xóa phòng!");
      fetchPhong();
    } catch (error) {
      showToast("Lỗi khi xóa", "error");
    }
  };

  const openRequest = (phong) => {
    setRequesting(phong);
    setYeuCau("");
  };

  const handleSubmitApproval = async () => {
    setSending(true);
    try {
      await phongService.submitForApproval(requesting.phong_ma, yeuCau);
      showToast("Đã gửi yêu cầu duyệt!");
      setRequesting(null);
      fetchPhong();
    } catch (error) {
      showToast(error.response?.data?.message || "Lỗi", "error");
    } finally {
      setSending(false);
    }
  };

  // HÀM CHUYỂN SANG TRANG TẠO PHÒNG MỚI
  const handleGoToCreatePage = () => {
    onClose(); // Đóng drawer trước
    navigate(
      `/hotel/tao-phong?tangStt=${tang.tang_stt}&tangTen=${tang.tang_ten}`,
    );
  };

  if (!isOpen) return null;

  const tongSo = phongs.length;
  const choDuyet = phongs.filter((p) => p.ttdp_ma === "TTDP02").length;
  const daDuyet = phongs.filter((p) => p.ttdp_ma === "TTDP03").length;

  const renderCard = (p) => {
    const style = STATUS_STYLE[p.ttdp_ma] || DEFAULT_STATUS;
    const canRequest =
      !p.ttdp_ma || p.ttdp_ma === "TTDP01" || p.ttdp_ma === "TTDP04";
    const canDelete = p.ttdp_ma !== "TTDP02" && p.ttdp_ma !== "TTDP03";
    const isRequesting = requesting?.phong_ma === p.phong_ma;

    return (
      <div
        key={p.phong_ma}
        className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow"
      >
        <span className={`absolute left-0 top-0 h-full w-1.5 ${style.bar}`} />

        <div className="flex items-start justify-between gap-3 pl-2">
          <div className="min-w-0">
            <p className="truncate font-bold text-slate-900">{p.phong_ten}</p>
            <p className="mt-1 text-xs text-slate-500 font-medium">
              Sức chứa: {p.phong_succhua || "?"} người
            </p>
            <span
              className={`mt-2.5 inline-block rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${style.badge}`}
            >
              {p.ttdp_ten || "Chưa gửi duyệt"}
            </span>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                onClick={() => {
                  setSelectedPhongForPrice(p);
                  setIsPriceModalOpen(true);
                }}
                className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold bg-blue-50 text-blue-600 hover:bg-blue-100 transition"
                title="Thiết lập bảng giá"
              >
                <span className="material-symbols-outlined text-[14px]">
                  calendar_month
                </span>
                Bảng giá
              </button>

              {canRequest && (
                <button
                  onClick={() =>
                    isRequesting ? setRequesting(null) : openRequest(p)
                  }
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                    isRequesting
                      ? "bg-slate-100 text-slate-600"
                      : "bg-[#fff5f5] text-[#ff5e5e] hover:bg-[#ffe5e5]"
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">
                    send
                  </span>
                  {isRequesting ? "Đóng" : "Gửi duyệt"}
                </button>
              )}
              {canDelete && (
                <button
                  onClick={() => handleXoaPhong(p.phong_ma, p.phong_ten)}
                  title="Xóa phòng"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    delete
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Ô gửi duyệt nội tuyến */}
        {isRequesting && (
          <div className="mt-3 space-y-2 rounded-xl border border-[#ff5e5e]/30 bg-[#fff5f5] p-3">
            <p className="text-xs font-semibold text-slate-700">
              Lời nhắn cho Sàn{" "}
              <span className="font-normal text-slate-400">
                (không bắt buộc)
              </span>
            </p>
            <textarea
              rows="2"
              value={yeuCau}
              onChange={(e) => setYeuCau(e.target.value)}
              placeholder="VD: Nhờ sàn duyệt sớm giúp em..."
              className="w-full resize-none rounded-lg border border-slate-200 bg-white p-2.5 text-sm focus:border-[#ff5e5e] focus:outline-none focus:ring-2 focus:ring-[#ff5e5e]/20"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setRequesting(null)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                onClick={handleSubmitApproval}
                disabled={sending}
                className="rounded-lg bg-[#ff5e5e] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#ff4242] disabled:opacity-60"
              >
                {sending ? "Đang gửi..." : "Gửi yêu cầu"}
              </button>
            </div>
          </div>
        )}

        {p.yeu_cau_ks && (
          <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 border border-slate-100">
            <span className="font-bold text-[#ff5e5e]">Yêu cầu KS: </span>
            {p.yeu_cau_ks}
          </div>
        )}
        {p.phan_hoi_san && (
          <div className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700 border border-red-100">
            <span className="font-bold">Phản hồi Sàn: </span>
            {p.phan_hoi_san}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />

      <aside className="fixed right-0 top-0 z-50 flex h-full w-full max-w-lg flex-col bg-slate-50 shadow-2xl">
        {/* Header */}
        <header className="border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#ff5e5e]">
                Danh sách phòng
              </p>
              <h2 className="text-xl font-bold text-slate-900">
                Tầng {tang?.tang_ten}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { label: "Tổng phòng", value: tongSo, cls: "text-slate-900" },
              { label: "Chờ duyệt", value: choDuyet, cls: "text-amber-600" },
              { label: "Đã duyệt", value: daDuyet, cls: "text-emerald-600" },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl bg-slate-50 px-3 py-2.5 border border-slate-100"
              >
                <p className="text-[11px] font-semibold text-slate-500">
                  {s.label}
                </p>
                <p className={`text-lg font-bold ${s.cls}`}>{s.value}</p>
              </div>
            ))}
          </div>
        </header>

        {/* Nội dung */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
              <span className="material-symbols-outlined animate-spin text-[18px]">
                progress_activity
              </span>
              Đang tải...
            </div>
          ) : phongs.length === 0 ? (
            <div className="flex flex-col items-center py-14 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <span className="material-symbols-outlined text-[28px]">
                  bed
                </span>
              </div>
              <p className="text-sm font-bold text-slate-700">
                Tầng này chưa có phòng nào
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Nhấn “Thêm phòng” bên dưới để bắt đầu.
              </p>
            </div>
          ) : (
            <div className="space-y-3">{phongs.map(renderCard)}</div>
          )}
        </div>

        {/* Footer - Nút chuyển sang trang tạo phòng */}
        <footer className="border-t border-slate-200 bg-white p-4">
          <button
            onClick={handleGoToCreatePage}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#ff5e5e] py-3 text-sm font-bold text-white shadow-sm hover:bg-[#ff4242] transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Thêm phòng
          </button>
        </footer>

        {/* Modal cấu hình giá */}
        <BangGiaPhongModal
          isOpen={isPriceModalOpen}
          onClose={() => setIsPriceModalOpen(false)}
          phong={selectedPhongForPrice}
          ksMa={ksMa}
        />

        <ToastNotification toast={toast} />
      </aside>
    </>
  );
};

export default DanhSachPhongDrawer;
