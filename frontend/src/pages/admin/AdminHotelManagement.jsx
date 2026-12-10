import { useState, useEffect } from "react";
import khachSanService from "../../services/san/khachSanService";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import AdminHotelDetailDrawer from "../../components/san/AdminHotelDetailDrawer";

const AdminHotelManagement = () => {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedKs, setSelectedKs] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });
  const showToast = (msg, type = "success") => {
    setToast({ show: true, message: msg, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };

  useEffect(() => {
    khachSanService
      .getAllForAdmin()
      .then((res) => setHotels(res.data || []))
      .catch(() => showToast("Lỗi tải danh sách khách sạn", "error"))
      .finally(() => setLoading(false));
  }, []);

  const filteredHotels = hotels.filter(
    (h) =>
      h.ks_ten?.toLowerCase().includes(search.toLowerCase()) ||
      h.ks_ma?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Quản lý Khách sạn
          </h1>
          <p className="text-sm text-slate-500">
            Xem thông tin và danh sách phòng của tất cả khách sạn trên sàn
          </p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <input
          type="text"
          placeholder="Tìm mã hoặc tên khách sạn..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-md border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-blue-500 outline-none"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <span className="material-symbols-outlined animate-spin text-[32px] text-blue-500">
            progress_activity
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredHotels.map((h) => (
            <div
              key={h.ks_ma}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-lg text-slate-800 line-clamp-1">
                    {h.ks_ten}
                  </h3>
                  <span className="px-2 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-md shrink-0">
                    {h.ks_ma}
                  </span>
                </div>
                <div className="space-y-2 text-sm text-slate-600 mb-4">
                  <p className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-slate-400">
                      mail
                    </span>{" "}
                    {h.ks_email}
                  </p>
                  <p className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-slate-400">
                      call
                    </span>{" "}
                    {h.ks_sdt || "---"}
                  </p>
                  <p
                    className="flex items-center gap-2 line-clamp-1"
                    title={[h.dc_mota, h.xa_ten, h.th_ten]
                      .filter(Boolean)
                      .join(", ")}
                  >
                    <span className="material-symbols-outlined text-[16px] text-slate-400">
                      location_on
                    </span>
                    {[h.dc_mota, h.xa_ten, h.th_ten]
                      .filter(Boolean)
                      .join(", ") || "Chưa cập nhật địa chỉ"}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between mt-2 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-4 text-xs font-medium">
                  <span className="flex items-center gap-1 text-amber-600">
                    <span className="material-symbols-outlined text-[16px]">
                      star
                    </span>{" "}
                    {h.ks_danhgia || "0.0"}
                  </span>
                  <span className="flex items-center gap-1 text-slate-600">
                    <span className="material-symbols-outlined text-[16px]">
                      bed
                    </span>{" "}
                    {h.ks_ts_phong || 0} phòng
                  </span>
                </div>
                <button
                  onClick={() => {
                    setSelectedKs(h);
                    setIsDetailOpen(true);
                  }}
                  className="text-blue-600 font-semibold text-sm hover:underline flex items-center gap-1"
                >
                  Chi tiết{" "}
                  <span className="material-symbols-outlined text-[16px]">
                    arrow_forward
                  </span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AdminHotelDetailDrawer
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        hotel={selectedKs}
      />

      <ToastNotification toast={toast} />
    </div>
  );
};

export default AdminHotelManagement;
