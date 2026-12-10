// src/pages/hotel/HotelOverview.jsx
import { useContext } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../../contexts/AuthContext";

const HotelOverview = () => {
  const { user } = useContext(AuthContext);

  // Màu hồng chủ đạo giống Localhome (sử dụng trực tiếp mã màu để không đổi config)
  const PRIMARY_PINK = "text-[#ff5e5e]";
  const PRIMARY_BG = "bg-[#ff5e5e]";
  const PRIMARY_HOVER = "hover:bg-[#ff4242]";
  const LIGHT_PINK_BG = "bg-[#fff5f5]";

  return (
    <div className="max-w-content mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8 pb-10">
      {/* ================= CỘT TRÁI (2/3 MÀN HÌNH) ================= */}
      <div className="lg:col-span-2 space-y-8">
        {/* Tên Khách sạn & Đánh giá */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {user?.KhachSan_Ten || "Sweet Heart"}
          </h1>
          <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px] text-amber-500">
              star
            </span>
            <span className="font-semibold text-gray-700">4.8</span> (120 đánh
            giá) ·
            <span className="text-[#ff5e5e] ml-2 cursor-pointer hover:underline">
              Xem chi tiết
            </span>
          </p>
        </div>

        {/* Hình ảnh Gallery */}
        <div className="rounded-2xl overflow-hidden grid grid-cols-3 grid-rows-2 gap-2 h-[400px]">
          <Link
            to="/hotel/thong-tin-khach-san"
            className="col-span-2 row-span-2 relative group"
          >
            <img
              src="https://images.unsplash.com/photo-1611892440504-42a792e24d32?q=80&w=2070"
              alt="Hotel"
              className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            />
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
              <span className="bg-white text-gray-900 px-4 py-2 rounded-full font-semibold flex items-center gap-2 shadow-lg">
                <span className="material-symbols-outlined text-[18px]">
                  edit
                </span>
                Sửa thông tin KS
              </span>
            </div>
          </Link>
          <img
            src="https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?q=80&w=2070"
            alt="Room 1"
            className="w-full h-full object-cover"
          />
          <img
            src="https://images.unsplash.com/photo-1590490360182-c33d57733427?q=80&w=2070"
            alt="Room 2"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Tiện nghi phòng */}
        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            Tiện nghi phòng
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {[
              { icon: "wifi", name: "Wifi tốc độ cao" },
              { icon: "tv", name: "Smart TV" },
              { icon: "ac_unit", name: "Điều hòa" },
              { icon: "free_breakfast", name: "Đồ ăn sáng" },
              { icon: "local_laundry_service", name: "Giặt ủi" },
              { icon: "pool", name: "Hồ bơi" },
            ].map((item, idx) => (
              <Link
                to="/hotel/quan-ly-tien-nghi-phong"
                key={idx}
                className="flex items-center gap-3 p-3 bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition"
              >
                <span
                  className={`material-symbols-outlined text-2xl ${PRIMARY_PINK}`}
                >
                  {item.icon}
                </span>
                <span className="text-sm font-medium text-gray-700">
                  {item.name}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Bảng giá chưa giảm */}
        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            Bảng giá chưa giảm
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {[
              { time: "8:00 - 10:50", price: "175.000", old: "198.000" },
              { time: "11:20 - 14:10", price: "195.000", old: "204.000" },
              { time: "14:40 - 17:30", price: "195.000", old: "204.000" },
              { time: "18:00 - 20:50", price: "205.000", old: "216.000" },
              { time: "21:20 - 00:00", price: "245.000", old: "265.000" },
              { time: "Qua đêm (21h - 8h)", price: "395.000", old: "595.000" },
            ].map((item, idx) => (
              <Link
                to="/hotel/khung-gio"
                key={idx}
                className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm hover:border-[#ff5e5e] transition group flex flex-col justify-between"
              >
                <div>
                  <span className="text-[#ff5e5e] font-bold text-lg">
                    {item.price} đ
                  </span>
                  <span className="text-gray-500 text-xs ml-1">
                    / {item.time}
                  </span>
                </div>
                <span className="text-gray-400 text-sm line-through mt-1">
                  {item.old} đ/giờ
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Lịch (Mock UI giống hình) */}
        <section className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
            <h2 className="text-xl font-bold text-gray-900">
              Lựa chọn khung giờ dựa trên
            </h2>
            <div className="flex items-center gap-2 text-xs">
              <span className="px-2 py-1 rounded bg-red-50 text-red-500 font-medium">
                Kín
              </span>
              <span className="px-2 py-1 rounded bg-green-50 text-green-600 font-medium">
                Trống
              </span>
              <span className="px-2 py-1 rounded bg-amber-50 text-amber-600 font-medium">
                Giữ chỗ
              </span>
            </div>
          </div>
          <p className="text-sm text-gray-500 mb-4 bg-[#fff5f5] p-3 rounded-lg text-[#ff5e5e]">
            <span className="material-symbols-outlined text-[16px] align-middle mr-1">
              info
            </span>
            Chế độ xem trước lịch. Vui lòng vào "Quản lý phòng" để cập nhật
            trạng thái thực tế.
          </p>

          <div className="overflow-x-auto">
            <div className="min-w-[600px]">
              <div className="grid grid-cols-8 gap-1 text-center text-xs font-semibold text-gray-500 mb-2">
                <div className="p-2">Tên phòng</div>
                <div className="p-2">8:00 - 10:50</div>
                <div className="p-2">11:20 - 14:10</div>
                <div className="p-2">14:40 - 17:30</div>
                <div className="p-2">18:00 - 20:50</div>
                <div className="p-2">21:20 - 00:00</div>
                <div className="p-2">Qua đêm</div>
                <div className="p-2">Theo ngày</div>
              </div>
              {["P.101", "P.102", "P.201"].map((phong, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-8 gap-1 text-center text-sm mb-1"
                >
                  <div className="p-2 font-medium text-gray-700 bg-gray-50 rounded">
                    {phong}
                  </div>
                  <div className="p-2 rounded bg-red-100 border border-red-200"></div>
                  <div className="p-2 rounded bg-green-100 border border-green-200"></div>
                  <div className="p-2 rounded bg-red-100 border border-red-200"></div>
                  <div className="p-2 rounded bg-green-100 border border-green-200"></div>
                  <div className="p-2 rounded bg-amber-100 border border-amber-200"></div>
                  <div className="p-2 rounded bg-green-100 border border-green-200"></div>
                  <div className="p-2 rounded bg-red-100 border border-red-200"></div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* ================= CỘT PHẢI (1/3 MÀN HÌNH - TRUNG TÂM ĐIỀU KHIỂN) ================= */}
      <div className="lg:col-span-1">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xl p-6 sticky top-24">
          <div className="mb-6 border-b border-gray-100 pb-4">
            <p
              className={`text-xs font-bold uppercase tracking-wider mb-1 ${PRIMARY_PINK}`}
            >
              Hệ thống quản trị
            </p>
            <h3 className="text-xl font-bold text-gray-900">
              Trung tâm điều khiển
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Quản lý nhanh các hoạt động của khách sạn.
            </p>
          </div>

          <div className="space-y-3">
            {/* Các nút shortcut (Thay cho Form đặt phòng trong ảnh) */}
            <Link
              to="/hotel/khu-tang"
              className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50 hover:bg-[#fff5f5] transition border border-transparent hover:border-[#ff5e5e]/30 group"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`material-symbols-outlined group-hover:scale-110 transition ${PRIMARY_PINK}`}
                >
                  domain
                </span>
                <span className="font-semibold text-gray-700 group-hover:text-[#ff5e5e]">
                  Quản lý Khu & Tầng
                </span>
              </div>
              <span className="material-symbols-outlined text-gray-400 text-sm">
                chevron_right
              </span>
            </Link>

            <Link
              to="/hotel/ma-giam-gia"
              className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50 hover:bg-[#fff5f5] transition border border-transparent hover:border-[#ff5e5e]/30 group"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`material-symbols-outlined group-hover:scale-110 transition ${PRIMARY_PINK}`}
                >
                  sell
                </span>
                <span className="font-semibold text-gray-700 group-hover:text-[#ff5e5e]">
                  Mã giảm giá
                </span>
              </div>
              <span className="material-symbols-outlined text-gray-400 text-sm">
                chevron_right
              </span>
            </Link>

            <Link
              to="/hotel/danh-muc-dich-vu-ks"
              className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50 hover:bg-[#fff5f5] transition border border-transparent hover:border-[#ff5e5e]/30 group"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`material-symbols-outlined group-hover:scale-110 transition ${PRIMARY_PINK}`}
                >
                  room_service
                </span>
                <span className="font-semibold text-gray-700 group-hover:text-[#ff5e5e]">
                  Dịch vụ khách sạn
                </span>
              </div>
              <span className="material-symbols-outlined text-gray-400 text-sm">
                chevron_right
              </span>
            </Link>

            <Link
              to="/hotel/khung-gio"
              className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50 hover:bg-[#fff5f5] transition border border-transparent hover:border-[#ff5e5e]/30 group"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`material-symbols-outlined group-hover:scale-110 transition ${PRIMARY_PINK}`}
                >
                  schedule
                </span>
                <span className="font-semibold text-gray-700 group-hover:text-[#ff5e5e]">
                  Khung giờ thuê
                </span>
              </div>
              <span className="material-symbols-outlined text-gray-400 text-sm">
                chevron_right
              </span>
            </Link>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100">
            <div className={`${LIGHT_PINK_BG} p-4 rounded-xl`}>
              <p className="text-sm text-gray-700 font-medium mb-1">
                Trạng thái hệ thống:
              </p>
              <div className="flex items-center gap-2 text-green-600 text-sm font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></span>{" "}
                Đang hoạt động
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HotelOverview;
