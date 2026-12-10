import { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../contexts/AuthContext";
import khungGioService from "../../services/san/khungGioService";
import CrudToolbar from "../../components/common/Crud/CrudToolbar";
import CrudDataTable from "../../components/common/Crud/CrudDataTable";
import CrudDrawer from "../../components/common/Crud/CrudDrawer";
import ToastNotification from "../../components/common/Crud/ToastNotification";

const KhungGioCRUD = () => {
  const { user } = useContext(AuthContext);
  const ksMa = user?.KS_Ma || user?.ks_ma;

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const [formData, setFormData] = useState({
    kg_ten: "",
    kg_checkin: "",
    kg_checkout: "",
  });
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };

  const fetchData = async () => {
    if (!ksMa) return;
    try {
      setLoading(true);
      const res = await khungGioService.getAll(ksMa);
      setData(res.data || []);
    } catch (error) {
      showToast("Lỗi tải dữ liệu khung giờ", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [ksMa]);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormData({ kg_ten: "", kg_checkin: "", kg_checkout: "" });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormData({
      kg_ten: item.kg_ten || "",
      kg_checkin: item.kg_checkin ? item.kg_checkin.slice(0, 5) : "",
      kg_checkout: item.kg_checkout ? item.kg_checkout.slice(0, 5) : "",
    });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.kg_ten || !formData.kg_checkin || !formData.kg_checkout) {
      return setFormError("Vui lòng nhập đầy đủ thông tin.");
    }
    try {
      if (editingItem) {
        await khungGioService.update(editingItem.kg_ma, formData);
        showToast("Cập nhật thành công!");
      } else {
        await khungGioService.create({ ...formData, ks_ma: ksMa });
        showToast("Thêm mới thành công!");
      }
      setIsDrawerOpen(false);
      fetchData();
    } catch (error) {
      setFormError(error.response?.data?.message || "Lỗi khi lưu");
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Xóa khung giờ "${name}"?`)) {
      try {
        await khungGioService.delete(id);
        showToast("Xóa thành công!");
        fetchData();
      } catch (error) {
        showToast(error.response?.data?.message || "Lỗi khi xóa", "error");
      }
    }
  };

  const formatTime = (timeStr) => (timeStr ? timeStr.slice(0, 5) : "");

  const columns = [
    {
      key: "kg_ma",
      label: "Mã",
      render: (i) => (
        <span className="font-mono text-primary font-bold">{i.kg_ma}</span>
      ),
    },
    {
      key: "kg_ten",
      label: "Tên Khung Giờ",
      render: (i) => <span className="font-semibold">{i.kg_ten}</span>,
    },
    {
      key: "kg_checkin",
      label: "Giờ Check-in",
      render: (i) => formatTime(i.kg_checkin),
    },
    {
      key: "kg_checkout",
      label: "Giờ Check-out",
      render: (i) => formatTime(i.kg_checkout),
    },
  ];

  return (
    <div className="p-6 h-full flex flex-col space-y-6">
      <CrudToolbar
        title="Quản lý Khung Giờ Thuê"
        subtitle="Thiết lập các khung giờ cho thuê phòng của khách sạn"
        totalItems={data.length}
        onAdd={handleOpenAdd}
        addButtonText="Thêm Khung Giờ"
      />
      <CrudDataTable
        columns={columns}
        data={data}
        loading={loading}
        keyField="kg_ma"
        nameField="kg_ten"
        onEdit={handleOpenEdit}
        onDelete={handleDelete}
      />
      <CrudDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={editingItem ? "Sửa Khung Giờ" : "Thêm Khung Giờ"}
        isEditing={!!editingItem}
        onSubmit={handleSave}
        error={formError}
      >
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1">
              Tên khung giờ <span className="text-red-500">*</span>
            </label>
            <input
              required
              value={formData.kg_ten}
              onChange={(e) =>
                setFormData({ ...formData, kg_ten: e.target.value })
              }
              className="w-full border rounded-lg px-3 py-2"
              placeholder="VD: Qua đêm, Theo ngày..."
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium block mb-1">
                Giờ Check-in <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                required
                value={formData.kg_checkin}
                onChange={(e) =>
                  setFormData({ ...formData, kg_checkin: e.target.value })
                }
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">
                Giờ Check-out <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                required
                value={formData.kg_checkout}
                onChange={(e) =>
                  setFormData({ ...formData, kg_checkout: e.target.value })
                }
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
          </div>
        </div>
      </CrudDrawer>
      <ToastNotification toast={toast} />
    </div>
  );
};
export default KhungGioCRUD;
