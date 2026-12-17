import { useState, useEffect, useCallback, useRef } from "react";
import { phongService } from "../../services/khachsan/phongService";
import HotelProfile from "../../pages/hotel/HotelProfile";
import { getStatusStyle } from "../hotel/phong/phongShared";
import DuyetPhongDetailDrawer from "../san/DuyetPhongDetailDrawer"; // ✅ Import Drawer xem chi tiết
import Pagination from "../common/Pagination";
import { usePagedList } from "../../hooks/usePagedList";
import { moTaPhong } from "../../utils/nhanPhong";

const AdminHotelDetailDrawer = ({ isOpen, onClose, hotel }) => {
  const [activeTab, setActiveTab] = useState("thong-tin");

  // ✅ State để mở Drawer xem chi tiết phòng
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [isRoomDetailOpen, setIsRoomDetailOpen] = useState(false);

  // A11Y-04: đóng drawer bằng `Esc` (trừ khi đang mở drawer phòng con).
  useEffect(() => {
    if (!isOpen || isRoomDetailOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, isRoomDetailOpen, onClose]);

  // Danh sách phòng của khách sạn: phân trang phía server (FE-PAG-01)
  const fetchRooms = useCallback(
    (query) => phongService.getByKhachSan(hotel?.ks_ma, query),
    [hotel?.ks_ma]
  );

  const roomList = usePagedList(fetchRooms, {
    paramKey: "roomPage",
    pageSizeKey: "roomPageSize",
    enabled: isOpen && !!hotel && activeTab === "phong",
  });

  // Mở hồ sơ khách sạn khác ⇒ quay về trang 1
  const prevKsMa = useRef(null);
  useEffect(() => {
    if (!isOpen) return;
    const current = hotel?.ks_ma ?? null;
    if (prevKsMa.current !== null && prevKsMa.current !== current) {
      roomList.setPage(1);
    }
    prevKsMa.current = current;
  }, [hotel?.ks_ma, isOpen, roomList]);

  if (!isOpen || !hotel) return null;

  return (
    <div
      className="fixed inset-y-0 right-0 z-[100] flex items-center justify-center"
      style={{ left: "var(--sidebar-offset, 0px)" }}
    >
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      />

      <aside className="relative flex max-h-[80dvh] w-full max-w-[min(92vw,900px)] flex-col overflow-hidden rounded-2xl bg-slate-50 shadow-2xl sm:max-w-[min(80%,900px)]">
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
            Danh sách Phòng ({hotel.ks_ts_phong || 0})
          </button>
        </div>

        {/* BODY */}
        <div className="min-h-0 flex-auto overflow-y-auto">
          {activeTab === "thong-tin" && (
            <HotelProfile isReadOnly={true} ksId={hotel.ks_ma} />
          )}

          {activeTab === "phong" && (
            <div className="p-6">
              {roomList.error && (
                <p
                  className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
                  role="alert"
                >
                  {roomList.error}
                </p>
              )}
              {roomList.loading && roomList.items.length === 0 ? (
                <div className="text-center py-10 text-slate-500">
                  Đang tải danh sách phòng...
                </div>
              ) : roomList.items.length === 0 ? (
                <div className="text-center py-10 text-slate-500 italic">
                  Khách sạn này chưa có phòng nào.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {roomList.items.map((r) => (
                    <div
                      key={r.phong_ma}
                      className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-bold text-slate-800">
                            {moTaPhong(r)}{" "}
                            {r.is_dai_dien && (
                              <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded ml-1">
                                Đại diện
                              </span>
                            )}
                          </h4>
                        </div>
                        <p className="text-xs font-mono text-slate-500 mb-3">
                          {r.phong_ma}
                        </p>
                        <div className="text-sm text-slate-600 space-y-1 mb-3">
                          <p className="flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px]">
                              domain
                            </span>{" "}
                            {r.khu_ten} · Tầng {r.tang_ten}
                          </p>
                        </div>
                      </div>
                      <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${getStatusStyle(r.ttdp_ma).badge}`}
                        >
                          {r.ttdp_ten || "Chưa duyệt"}
                        </span>
                        <button
                          // ✅ Mở Drawer xem chi tiết thay vì navigate
                          onClick={() => {
                            setSelectedRoom({
                              ...r,
                              ten_khach_san: hotel.ks_ten,
                              ks_ma: hotel.ks_ma,
                            });
                            setIsRoomDetailOpen(true);
                          }}
                          className="text-blue-600 text-xs font-semibold hover:underline"
                        >
                          Xem chi tiết
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <Pagination
                page={roomList.page}
                pageSize={roomList.pageSize}
                total={roomList.total}
                totalPages={roomList.totalPages}
                onPageChange={roomList.setPage}
                onPageSizeChange={roomList.setPageSize}
                disabled={roomList.loading}
              />
            </div>
          )}
        </div>
      </aside>

      {/* ✅ GẮN DRAWER XEM CHI TIẾT PHÒNG VÀO ĐÂY */}
      <DuyetPhongDetailDrawer
        isOpen={isRoomDetailOpen}
        onClose={() => setIsRoomDetailOpen(false)}
        phong={selectedRoom}
        isViewOnly={true} // Chỉ xem, ẩn nút duyệt
      />
    </div>
  );
};

export default AdminHotelDetailDrawer;
