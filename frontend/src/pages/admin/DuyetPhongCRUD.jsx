import { useState, useEffect } from "react";
import duyetPhongService from "../../services/san/duyetPhongService";
import CrudDataTable from "../../components/common/Crud/CrudDataTable";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import DuyetPhongDetailDrawer from "../../components/san/DuyetPhongDetailDrawer";

const DuyetPhongCRUD = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const [selectedPhong, setSelectedPhong] = useState(null);
  const [actionType, setActionType] = useState("");
  const [phanHoi, setPhanHoi] = useState("");
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await duyetPhongService.getAll();
      setData(res.data || []);
    } catch (error) {
      showToast("Lỗi tải dữ liệu", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAction = async () => {
    try {
      await duyetPhongService.updateStatus(selectedPhong.phong_ma, {
        ttdp_ma: actionType,
        phan_hoi_san: phanHoi,
      });
      showToast("Cập nhật trạng thái thành công!");
      setSelectedPhong(null);
      setPhanHoi("");
      fetchData();
    } catch (error) {
      showToast(error.response?.data?.message || "Lỗi", "error");
    }
  };

  // ✅ Hàm mở Modal phản hồi
  const openActionModal = (phong, type) => {
    setSelectedPhong(phong);
    setActionType(type);
    setPhanHoi("");
    setIsDetailOpen(false); // Tắt Drawer nếu đang mở
  };

  // ✅ Hàm Đóng Drawer an toàn (Xóa sạch state)
  const handleCloseDetail = () => {
    setIsDetailOpen(false);
    setSelectedPhong(null);
    setActionType("");
    setPhanHoi("");
  };

  const getStatusBadge = (ttdp_ma, ttdp_ten) => {
    let color = "bg-gray-100 text-gray-600";
    if (ttdp_ma === "TTDP02") color = "bg-amber-100 text-amber-700";
    if (ttdp_ma === "TTDP03") color = "bg-green-100 text-green-700";
    if (ttdp_ma === "TTDP04") color = "bg-red-100 text-red-700";
    return (
      <span className={`px-2 py-1 rounded text-xs font-semibold ${color}`}>
        {ttdp_ten}
      </span>
    );
  };

  const columns = [
    {
      key: "phong_ma",
      label: "Mã Phòng",
      render: (i) => <span className="font-mono font-bold">{i.phong_ma}</span>,
    },
    {
      key: "phong_ten",
      label: "Tên Phòng",
      render: (i) => <span className="font-semibold">{i.phong_ten}</span>,
    },
    { key: "ten_khach_san", label: "Khách Sạn" },
    {
      key: "ttdp_ten",
      label: "Trạng Thái",
      render: (i) => getStatusBadge(i.ttdp_ma, i.ttdp_ten),
    },
    {
      key: "yeu_cau_ks",
      label: "Lời nhắn KS",
      render: (i) => (
        <span
          className="text-sm text-outline italic line-clamp-1 max-w-[200px]"
          title={i.yeu_cau_ks}
        >
          {i.yeu_cau_ks || "---"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Thao tác",
      align: "center",
      render: (item) => (
        <div className="flex gap-1.5 justify-center items-center">
          <button
            onClick={() => {
              setSelectedPhong(item);
              setIsDetailOpen(true);
            }}
            className="p-1.5 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded transition-colors"
            title="Xem chi tiết phòng"
          >
            <span className="material-symbols-outlined text-[18px]">
              visibility
            </span>
          </button>

          {item.ttdp_ma === "TTDP02" && (
            <>
              <button
                onClick={() => openActionModal(item, "TTDP03")}
                className="px-2 py-1 bg-green-500 text-white rounded text-xs hover:bg-green-600 transition-colors"
              >
                Duyệt
              </button>
              <button
                onClick={() => openActionModal(item, "TTDP04")}
                className="px-2 py-1 bg-red-500 text-white rounded text-xs hover:bg-red-600 transition-colors"
              >
                Đình chỉ
              </button>
            </>
          )}
          {item.ttdp_ma === "TTDP03" && (
            <button
              onClick={() => openActionModal(item, "TTDP04")}
              className="px-2 py-1 bg-red-500 text-white rounded text-xs hover:bg-red-600 transition-colors"
            >
              Đình chỉ
            </button>
          )}
          {item.ttdp_ma === "TTDP04" && (
            <button
              onClick={() => openActionModal(item, "TTDP03")}
              className="px-2 py-1 bg-green-500 text-white rounded text-xs hover:bg-green-600 transition-colors"
            >
              Bỏ đình chỉ
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 h-full flex flex-col space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Quản lý Duyệt Phòng</h1>
        <p className="text-sm text-outline">
          Xem xét và phê duyệt các phòng do khách sạn gửi lên.
        </p>
      </div>

      <CrudDataTable
        columns={columns}
        data={data}
        loading={loading}
        keyField="phong_ma"
        nameField="phong_ten"
      />

      {/* ✅ Truyền handleCloseDetail vào onClose */}
      <DuyetPhongDetailDrawer
        isOpen={isDetailOpen}
        onClose={handleCloseDetail}
        phong={selectedPhong}
        onApprove={() => openActionModal(selectedPhong, "TTDP03")}
        onReject={() => openActionModal(selectedPhong, "TTDP04")}
      />

      {/* MODAL PHẢN HỒI */}
      {selectedPhong && !isDetailOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-surface-container-lowest rounded-xl p-6 w-full max-w-md shadow-2xl animate-fade-in">
            <h3 className="font-bold text-lg mb-2">
              {actionType === "TTDP03" ? "Phê duyệt" : "Đình chỉ"}:{" "}
              <span className="text-blue-600">{selectedPhong.phong_ten}</span>
            </h3>
            <p className="text-sm text-outline mb-4">
              Nhập phản hồi cho Khách sạn (không bắt buộc):
            </p>
            <textarea
              className="w-full border rounded-lg p-3 text-sm mb-4 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              rows="3"
              placeholder="VD: Đã duyệt / Hình ảnh chưa đạt yêu cầu..."
              value={phanHoi}
              onChange={(e) => setPhanHoi(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setSelectedPhong(null)}
                className="px-4 py-2 border rounded-lg hover:bg-surface-container font-medium"
              >
                Hủy
              </button>
              <button
                onClick={handleAction}
                className={`px-4 py-2 text-white rounded-lg font-medium shadow-sm transition-colors ${
                  actionType === "TTDP03"
                    ? "bg-green-500 hover:bg-green-600"
                    : "bg-red-500 hover:bg-red-600"
                }`}
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastNotification toast={toast} />
    </div>
  );
};

export default DuyetPhongCRUD;
