// src/components/hotel/BangGiaPhongModal.jsx
import { useState, useEffect } from "react";
import { khungGioService } from "../../services/san/khungGioService";
import { giaPhongService } from "../../services/khachsan/giaPhongService";
import ToastNotification from "../common/Crud/ToastNotification";
import { useConfirm } from "../../contexts/ConfirmContext";
import { moTaPhong } from "../../utils/nhanPhong";

const BangGiaPhongModal = ({ isOpen, onClose, phong, ksMa }) => {
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState("mac-dinh");
  const [khungGios, setKhungGios] = useState([]);
  const [loading, setLoading] = useState(false);
  const [giaMacDinh, setGiaMacDinh] = useState({});
  const [cacDotGia, setCacDotGia] = useState([]);
  const [isAddDotModalOpen, setIsAddDotModalOpen] = useState(false);

  // ✅ FIX #12: Thêm state ngày áp dụng
  const [ngayApDung, setNgayApDung] = useState(
    new Date().toISOString().split("T")[0],
  );

  const [newDotData, setNewDotData] = useState({
    ten_dot: "",
    ngay_bat_dau: "",
    ngay_ket_thuc: "",
    chi_tiet: {},
  });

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
    if (!isOpen || !phong || !ksMa) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const kgRows = await khungGioService.getAll();
        setKhungGios(kgRows || []);

        const cauHinh = await giaPhongService.getCauHinhGia(phong.phong_ma);

        const macDinhObj = {};
        (cauHinh?.giaMacDinh || []).forEach((item) => {
          macDinhObj[item.kg_ma] = item.gp_giathue;
        });
        setGiaMacDinh(macDinhObj);

        // ✅ cacDotGia giờ đã có sẵn từ BE (không cần filter)
        setCacDotGia(cauHinh?.cacDotGia || []);

        const initialChiTiet = {};
        (kgRows || []).forEach((kg) => (initialChiTiet[kg.kg_ma] = ""));
        setNewDotData((prev) => ({ ...prev, chi_tiet: initialChiTiet }));
      } catch (error) {
        showToast("Lỗi tải cấu hình giá", "error");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isOpen, phong, ksMa]);

  if (!isOpen) return null;

  // ✅ FIX #12: Truyền ngayBatDau
  const handleSaveMacDinh = async () => {
    if (!ngayApDung) return showToast("Vui lòng chọn ngày áp dụng.", "error");

    try {
      const dataToSave = Object.keys(giaMacDinh)
        .map((kg_ma) => ({ kg_ma, gp_giathue: Number(giaMacDinh[kg_ma]) }))
        .filter((item) => item.gp_giathue > 0);

      if (dataToSave.length === 0) {
        return showToast("Vui lòng nhập ít nhất 1 mức giá.", "error");
      }

      await giaPhongService.saveGiaMacDinh(
        phong.phong_ma,
        dataToSave,
        ngayApDung,
      );
      showToast("Lưu giá mặc định thành công!");
    } catch (e) {
      showToast(e.response?.data?.message || "Lỗi khi lưu", "error");
    }
  };

  const handleAddDotGia = async () => {
    if (
      !newDotData.ten_dot ||
      !newDotData.ngay_bat_dau ||
      !newDotData.ngay_ket_thuc
    ) {
      return showToast("Vui lòng nhập đầy đủ tên và thời gian.", "error");
    }
    try {
      const chiTietArray = Object.keys(newDotData.chi_tiet)
        .map((kg_ma) => ({
          kg_ma,
          gp_giathue: Number(newDotData.chi_tiet[kg_ma]),
        }))
        .filter((item) => item.gp_giathue > 0);

      if (chiTietArray.length === 0) {
        return showToast("Vui lòng nhập ít nhất 1 giá.", "error");
      }

      await giaPhongService.saveDotGia(phong.phong_ma, {
        ten_dot: newDotData.ten_dot,
        ngay_bat_dau: newDotData.ngay_bat_dau,
        ngay_ket_thuc: newDotData.ngay_ket_thuc,
        chi_tiet: chiTietArray,
      });
      showToast("Thêm đợt giá thành công!");
      setIsAddDotModalOpen(false);

      const cauHinh = await giaPhongService.getCauHinhGia(phong.phong_ma);
      setCacDotGia(cauHinh?.cacDotGia || []);
    } catch (e) {
      showToast(e.response?.data?.message || "Lỗi khi lưu đợt giá", "error");
    }
  };

  const handleDeleteDot = async (tenDot) => {
    if (await confirm(`Xóa đợt giá "${tenDot}"?`, { title: "Xác nhận xoá", confirmText: "Xoá", danger: true })) {
      try {
        await giaPhongService.deleteDotGia(phong.phong_ma, tenDot);
        showToast("Đã xóa đợt giá!");
        setCacDotGia(cacDotGia.filter((d) => d.gp_ten_dot !== tenDot));
      } catch (e) {
        showToast("Lỗi khi xóa", "error");
      }
    }
  };

  // Nhóm cacDotGia theo (ten_dot, ngaybatdau, ngayketthuc) để hiển thị 1 row
  const groupedDots = Object.values(
    cacDotGia.reduce((acc, d) => {
      const key = `${d.gp_ten_dot}-${d.gp_ngaybatdau}-${d.gp_ngayketthuc}`;
      if (!acc[key]) {
        acc[key] = {
          gp_ten_dot: d.gp_ten_dot,
          gp_ngaybatdau: d.gp_ngaybatdau,
          gp_ngayketthuc: d.gp_ngayketthuc,
        };
      }
      return acc;
    }, {}),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl flex flex-col max-h-[90vh]">
        <div className="border-b bg-slate-50">
          <div className="flex items-center justify-between px-6 py-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Cấu hình Bảng giá: {phong ? moTaPhong(phong) : ""}
              </h2>
              <p className="text-sm text-slate-500">
                Mã phòng: {phong?.phong_ma}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <div className="flex px-6 gap-6">
            <button
              onClick={() => setActiveTab("mac-dinh")}
              className={`pb-3 font-bold text-sm transition-colors border-b-2 ${
                activeTab === "mac-dinh"
                  ? "border-[#ff5e5e] text-[#ff5e5e]"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              Giá Mặc Định (Hàng ngày)
            </button>
            <button
              onClick={() => setActiveTab("dot-gia")}
              className={`pb-3 font-bold text-sm transition-colors border-b-2 ${
                activeTab === "dot-gia"
                  ? "border-[#ff5e5e] text-[#ff5e5e]"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              Các Đợt Giá Đặc Biệt (Lễ, Tết...)
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6 bg-slate-50/50 min-h-[400px]">
          {loading ? (
            <div className="text-center py-10 text-slate-500">
              Đang tải dữ liệu...
            </div>
          ) : khungGios.length === 0 ? (
            <div className="text-center py-10 text-slate-500">
              Vui lòng tạo Khung giờ thuê trước.
            </div>
          ) : activeTab === "mac-dinh" ? (
            <div className="space-y-4">
              {/* ✅ FIX #12: Ô chọn ngày áp dụng */}
              <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 flex items-center justify-between gap-4">
                <div>
                  <label className="text-sm font-semibold text-slate-800 block">
                    Ngày bắt đầu áp dụng giá mới
                  </label>
                  <p className="text-xs text-slate-500 mt-1">
                    Giá cũ sẽ tự động đóng lại vào ngày{" "}
                    {new Date(
                      new Date(ngayApDung).getTime() - 86400000,
                    ).toLocaleDateString("vi-VN")}
                    .
                  </p>
                </div>
                <input
                  type="date"
                  value={ngayApDung}
                  onChange={(e) => setNgayApDung(e.target.value)}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:border-blue-500 outline-none"
                />
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm max-w-3xl mx-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-100 border-b">
                    <tr>
                      <th className="p-4 font-bold text-slate-700">
                        Khung giờ
                      </th>
                      <th className="p-4 font-bold text-slate-700 w-1/2">
                        Mức giá (VND)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {khungGios.map((kg) => (
                      <tr key={kg.kg_ma} className="hover:bg-slate-50">
                        <td className="p-4">
                          <p className="font-bold text-[#ff5e5e]">
                            {kg.kg_ten}
                          </p>
                          <p className="text-xs text-slate-500">
                            {kg.kg_checkin?.slice(0, 5)} -{" "}
                            {kg.kg_checkout?.slice(0, 5)}
                          </p>
                        </td>
                        <td className="p-4">
                          <input
                            type="number"
                            placeholder="Nhập giá mặc định..."
                            className="w-full border border-slate-300 rounded-xl p-2.5 text-sm focus:border-[#ff5e5e] focus:ring-2 focus:ring-[#ff5e5e]/20 outline-none transition-all"
                            value={giaMacDinh[kg.kg_ma] || ""}
                            onChange={(e) =>
                              setGiaMacDinh({
                                ...giaMacDinh,
                                [kg.kg_ma]: e.target.value,
                              })
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto">
              <div className="flex justify-between items-center mb-4">
                <p className="text-sm text-slate-600 font-medium">
                  Giá trong các đợt này sẽ được ưu tiên áp dụng thay cho giá mặc
                  định.
                </p>
                <button
                  onClick={() => setIsAddDotModalOpen(true)}
                  className="px-4 py-2.5 bg-[#ff5e5e] text-white rounded-xl font-bold flex items-center gap-2 hover:bg-[#ff4242] transition-colors shadow-sm"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    add
                  </span>{" "}
                  Thêm Đợt Giá
                </button>
              </div>

              {groupedDots.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                  <span className="material-symbols-outlined text-4xl text-slate-300 mb-2">
                    event_busy
                  </span>
                  <p className="text-slate-500 font-medium">
                    Chưa có đợt giá đặc biệt nào.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {groupedDots.map((dot, idx) => (
                    <div
                      key={idx}
                      className="bg-white p-4 rounded-xl border border-slate-200 flex justify-between items-center shadow-sm hover:shadow-md transition-shadow"
                    >
                      <div>
                        <h4 className="font-bold text-slate-900 text-lg">
                          {dot.gp_ten_dot}
                        </h4>
                        <p className="text-sm text-[#ff5e5e] font-semibold mt-1">
                          {new Date(dot.gp_ngaybatdau).toLocaleDateString(
                            "vi-VN",
                          )}{" "}
                          -{" "}
                          {new Date(dot.gp_ngayketthuc).toLocaleDateString(
                            "vi-VN",
                          )}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteDot(dot.gp_ten_dot)}
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <span className="material-symbols-outlined">
                          delete
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="border-t px-6 py-4 bg-white flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 font-semibold text-slate-600 transition-colors"
          >
            Đóng
          </button>
          {activeTab === "mac-dinh" && (
            <button
              onClick={handleSaveMacDinh}
              className="px-6 py-2.5 bg-[#ff5e5e] text-white rounded-xl font-bold hover:bg-[#ff4242] shadow-sm transition-colors"
            >
              Lưu Giá Mặc Định
            </button>
          )}
        </div>
      </div>

      {isAddDotModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setIsAddDotModalOpen(false)}
          />
          <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b bg-slate-50 flex justify-between items-center">
              <h3 className="font-bold text-lg">Tạo Đợt Giá Mới</h3>
              <button
                onClick={() => setIsAddDotModalOpen(false)}
                className="p-1 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="text-sm font-semibold mb-1 block">
                    Tên đợt giá <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="VD: Lễ Quốc Khánh 2/9"
                    className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:border-[#ff5e5e] focus:ring-2 focus:ring-[#ff5e5e]/20 outline-none"
                    value={newDotData.ten_dot}
                    onChange={(e) =>
                      setNewDotData({ ...newDotData, ten_dot: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold mb-1 block">
                    Từ ngày <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:border-[#ff5e5e] outline-none"
                    value={newDotData.ngay_bat_dau}
                    onChange={(e) =>
                      setNewDotData({
                        ...newDotData,
                        ngay_bat_dau: e.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold mb-1 block">
                    Đến ngày <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:border-[#ff5e5e] outline-none"
                    value={newDotData.ngay_ket_thuc}
                    onChange={(e) =>
                      setNewDotData({
                        ...newDotData,
                        ngay_ket_thuc: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div className="mt-4">
                <h4 className="font-bold text-sm mb-2 text-[#ff5e5e]">
                  Bảng giá áp dụng cho đợt này:
                </h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {khungGios.map((kg) => (
                        <tr key={kg.kg_ma}>
                          <td className="p-3 text-sm font-medium">
                            {kg.kg_ten}{" "}
                            <span className="text-xs text-slate-400">
                              ({kg.kg_checkin?.slice(0, 5)} -{" "}
                              {kg.kg_checkout?.slice(0, 5)})
                            </span>
                          </td>
                          <td className="p-3">
                            <input
                              type="number"
                              placeholder="Giá mới..."
                              className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:border-[#ff5e5e] outline-none"
                              value={newDotData.chi_tiet[kg.kg_ma] || ""}
                              onChange={(e) =>
                                setNewDotData({
                                  ...newDotData,
                                  chi_tiet: {
                                    ...newDotData.chi_tiet,
                                    [kg.kg_ma]: e.target.value,
                                  },
                                })
                              }
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t bg-slate-50 flex justify-end gap-3">
              <button
                onClick={() => setIsAddDotModalOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 font-semibold hover:bg-slate-100 transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={handleAddDotGia}
                className="px-6 py-2 bg-[#ff5e5e] text-white font-bold rounded-xl hover:bg-[#ff4242] transition-colors shadow-sm"
              >
                Lưu Đợt Giá
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastNotification toast={toast} />
    </div>
  );
};

export default BangGiaPhongModal;
