import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import HotelProfile from "../../pages/hotel/HotelProfile";
import DuyetPhongDetailDrawer from "../san/DuyetPhongDetailDrawer"; // ✅ Drawer xem chi tiết
import AdminPhongTab from "./AdminPhongTab";
import { usePhongBoLoc } from "../../hooks/usePhongBoLoc";

const AdminHotelDetailDrawer = ({ isOpen, onClose, hotel }) => {
  const [activeTab, setActiveTab] = useState("thong-tin");

  // ✅ State để mở Drawer xem chi tiết phòng
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [isRoomDetailOpen, setIsRoomDetailOpen] = useState(false);

  // Số liệu bộ lọc + tổng phòng hiển thị trên tab (UC-ADM-KHACHSAN-02).
  const boLoc = usePhongBoLoc(hotel?.ks_ma, isOpen && Boolean(hotel));

  // A11Y-04: đóng drawer bằng `Esc` (trừ khi đang mở drawer phòng con).
  useEffect(() => {
    if (!isOpen || isRoomDetailOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, isRoomDetailOpen, onClose]);

  if (!isOpen || !hotel) return null;

  // Render vào `body`: `position: fixed` không còn bị khung trang có `transform`
  // (animation) làm gốc toạ độ, nhờ đó drawer nổi giữa màn hình và rộng đúng 80%.
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* FE-RSP-23: mobile 92vw, từ `sm` chiếm 80% màn hình, không đặt trần px. */}
      <aside className="relative flex max-h-[80dvh] w-[92vw] flex-col overflow-hidden rounded-2xl bg-slate-50 shadow-2xl sm:w-[80vw]">
        <header className="shrink-0 border-b border-slate-200 bg-white px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {hotel.ks_ten}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Mã khách sạn:{" "}
              <span className="font-mono font-semibold">{hotel.ks_ma}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <span className="material-symbols-outlined text-[28px]">close</span>
          </button>
        </header>

        {/* TABS */}
        <div className="shrink-0 flex border-b border-slate-200 bg-white px-6">
          <button
            onClick={() => setActiveTab("thong-tin")}
            className={`px-4 py-3 font-semibold text-sm border-b-2 transition-colors ${activeTab === "thong-tin" ? "border-blue-500 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700"}`}
          >
            Thông tin Khách sạn
          </button>
          <button
            onClick={() => setActiveTab("phong")}
            className={`px-4 py-3 font-semibold text-sm border-b-2 transition-colors ${activeTab === "phong" ? "border-blue-500 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700"}`}
          >
            Danh sách Phòng ({boLoc.data?.tong ?? hotel.ks_ts_phong ?? 0})
          </button>
        </div>

        {/* BODY */}
        <div className="min-h-0 flex-auto overflow-y-auto">
          {activeTab === "thong-tin" && (
            <HotelProfile isReadOnly={true} ksId={hotel.ks_ma} />
          )}

          {/* Giữ mount để không mất bộ lọc khi xem tab thông tin; chỉ tải khi tab mở. */}
          <div className={activeTab === "phong" ? "p-6" : "hidden"}>
            <AdminPhongTab
              hotel={hotel}
              enabled={activeTab === "phong"}
              boLoc={boLoc.data}
              boLocLoading={boLoc.loading}
              boLocError={boLoc.error}
              onRetryBoLoc={boLoc.reload}
              onViewRoom={(room) => {
                setSelectedRoom({
                  ...room,
                  ten_khach_san: hotel.ks_ten,
                  ks_ma: hotel.ks_ma,
                });
                setIsRoomDetailOpen(true);
              }}
            />
          </div>
        </div>
      </aside>

      {/* ✅ GẮN DRAWER XEM CHI TIẾT PHÒNG VÀO ĐÂY */}
      <DuyetPhongDetailDrawer
        isOpen={isRoomDetailOpen}
        onClose={() => setIsRoomDetailOpen(false)}
        phong={selectedRoom}
        isViewOnly={true} // Chỉ xem, ẩn nút duyệt
      />
    </div>,
    document.body
  );
};

export default AdminHotelDetailDrawer;
