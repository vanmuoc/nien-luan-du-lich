import { useState, useEffect } from "react";
import phiChiecKhauService from "../../services/san/phiChiecKhauService";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import CrudDrawer from "../../components/common/Crud/CrudDrawer";
import EditableCell from "../../components/common/EditableCell";
// 1. Import Component Drawer xem chi tiết
import NganhDichVuDetailDrawer from "../../components/common/NganhDichVuDetailDrawer";

// ==========================================
// HÀM DỰNG BẢNG (chuyển cây thành các hàng lá)
// ==========================================
const buildTableRows = (data) => {
  const n = data.length;

  const isLeaf = data.map(
    (row, i) => i === n - 1 || data[i + 1].level <= row.level,
  );

  const nextLeaf = new Array(n + 1).fill(-1);
  for (let i = n - 1; i >= 0; i--) {
    nextLeaf[i] = isLeaf[i] ? i : nextLeaf[i + 1];
  }

  const leafCount = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    let count = 0;
    for (let j = i; j < n; j++) {
      if (j > i && data[j].level <= data[i].level) break;
      if (isLeaf[j]) count++;
    }
    leafCount[i] = count;
  }

  const rows = [];
  const ancestors = {};

  for (let i = 0; i < n; i++) {
    const row = data[i];
    ancestors[row.level] = i;

    if (!isLeaf[i]) continue;

    const cells = [];

    for (let L = 1; L < row.level; L++) {
      const a = ancestors[L];
      if (a !== undefined && nextLeaf[a] === i) {
        cells.push({
          index: a,
          rowSpan: leafCount[a],
          colSpan: 1,
        });
      }
    }

    cells.push({
      index: i,
      rowSpan: 1,
      colSpan: 5 - row.level,
    });

    rows.push({
      key: row.NDV_Ma,
      leafIndex: i,
      cells,
    });
  }

  return rows;
};

const PhiChiecKhauCRUD = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentMerchantId, setCurrentMerchantId] = useState("");
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({
    NDV_Ma: "",
    NDV_Ten: "",
    NDV_MoTa: "",
    NDV_Cha: "",
  });
  const [formError, setFormError] = useState("");

  // 2. Thêm State cho Drawer Xem Chi Tiết
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      const user = JSON.parse(userStr);
      setCurrentMerchantId(user.STMDTL_Ma || user.maSan || "SAN_MAC_DINH");
    }
  }, []);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await phiChiecKhauService.getTableData(currentMerchantId);
      setData(res.data || []);
    } catch (error) {
      showToast("Không thể tải dữ liệu từ máy chủ", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentMerchantId) fetchData();
  }, [currentMerchantId]);

  // === CẬP NHẬT PHÍ ===
  const handleUpdateFee = async (rowId, phiMoi) => {
    try {
      await phiChiecKhauService.updateFee({
        NDV_Ma: rowId,
        STMDTL_Ma: currentMerchantId,
        PCKS_PhanTram: phiMoi,
      });
      setData((prev) =>
        prev.map((item) =>
          item.NDV_Ma === rowId ? { ...item, PCKS_PhanTram: phiMoi } : item,
        ),
      );
      showToast("Cập nhật phí thành công!");
    } catch (error) {
      showToast("Lỗi khi cập nhật phí", "error");
      fetchData();
    }
  };

  // === CRUD DANH MỤC ===
  const handleOpenAdd = (parentId = null) => {
    setEditingCategory(null);
    setFormData({
      NDV_Ma: "", // Để trống, Backend sẽ tự sinh
      NDV_Ten: "",
      NDV_MoTa: "",
      NDV_Cha: parentId || "",
    });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (category) => {
    setEditingCategory(category);
    setFormData({
      NDV_Ma: category.NDV_Ma,
      NDV_Ten: category.NDV_Ten,
      NDV_MoTa: category.NDV_MoTa || "",
      NDV_Cha: category.NDV_Cha || "",
    });
    setFormError("");
    setIsDrawerOpen(true);
  };

  // 3. Hàm xử lý Mở xem chi tiết
  const handleOpenDetail = (category) => {
    setSelectedCategory(category);
    setIsDetailOpen(true);
  };

  const handleDeleteCategory = async (id, name) => {
    if (window.confirm(`Bạn có chắc chắn muốn xóa danh mục "${name}"?`)) {
      try {
        await phiChiecKhauService.deleteCategory(id);
        showToast("Xóa danh mục thành công!");
        fetchData();
      } catch (error) {
        showToast("Lỗi khi xóa danh mục", "error");
      }
    }
  };

  const handleSaveCategory = async (e) => {
    if (e) e.preventDefault();
    if (!formData.NDV_Ten) return setFormError("Vui lòng nhập tên danh mục.");

    try {
      if (editingCategory) {
        await phiChiecKhauService.updateCategory(
          editingCategory.NDV_Ma,
          formData,
        );
        showToast("Cập nhật danh mục thành công!");
      } else {
        await phiChiecKhauService.createCategory(formData);
        showToast("Thêm danh mục thành công!");
      }
      setIsDrawerOpen(false);
      fetchData();
    } catch (error) {
      setFormError(error.response?.data?.message || "Có lỗi xảy ra.");
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // ==========================================
  // RENDER Ô TÊN NGÀNH HÀNG (dùng chung cho cha và lá)
  // ==========================================
  const renderNameCell = (item, { rowSpan, colSpan, key }) => {
    const canAddChild = item.level < 4;

    return (
      <td
        key={key}
        rowSpan={rowSpan}
        colSpan={colSpan}
        className="px-4 py-3 border border-outline-variant/60 align-top bg-surface-container-lowest group/cell"
      >
        <div className="flex items-start justify-between gap-2">
          <span
            className={
              item.level === 1
                ? "font-semibold text-primary pt-1"
                : "font-medium pt-1"
            }
          >
            {item.NDV_Ten}
          </span>
          <div className="flex items-center gap-1 opacity-0 group-hover/cell:opacity-100 transition-opacity shrink-0">
            {/* 4. THÊM NÚT XEM CHI TIẾT (Icon con mắt) */}
            <button
              onClick={() => handleOpenDetail(item)}
              title="Xem chi tiết"
              className="p-1 text-outline hover:text-primary hover:bg-primary/10 rounded transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">
                visibility
              </span>
            </button>

            {canAddChild && (
              <button
                onClick={() => handleOpenAdd(item.NDV_Ma)}
                title="Thêm cấp con"
                className="p-1 text-primary hover:bg-primary/10 rounded"
              >
                <span className="material-symbols-outlined text-[16px]">
                  subdirectory_arrow_right
                </span>
              </button>
            )}

            <button
              onClick={() => handleOpenEdit(item)}
              title="Sửa tên"
              className="p-1 text-outline hover:text-tertiary-container rounded transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">
                edit
              </span>
            </button>

            <button
              onClick={() => handleDeleteCategory(item.NDV_Ma, item.NDV_Ten)}
              title="Xóa"
              className="p-1 text-outline hover:text-error rounded transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">
                delete
              </span>
            </button>
          </div>
        </div>
      </td>
    );
  };

  const tableRows = buildTableRows(data);

  return (
    <div className="h-full flex flex-col p-6 space-y-6 overflow-y-auto bg-background">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-headline-lg font-headline-lg font-bold text-on-surface">
            Cấu hình Phí Chiết Khấu
          </h2>
          <p className="text-body-sm text-on-surface-variant">
            Quản lý ngành hàng đa cấp.{" "}
            <strong>Rê chuột vào tên ngành hàng</strong> để xem các nút thao
            tác.
          </p>
        </div>
        <button
          onClick={() => handleOpenAdd(null)}
          className="flex items-center gap-2 bg-primary text-on-primary px-4 py-2 rounded-lg font-semibold shadow-sm hover:bg-primary-container transition-colors"
        >
          <span className="material-symbols-outlined">add</span> Thêm Ngành Hàng
          Gốc
        </button>
      </div>

      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-[#1e3a5f] text-white">
                <th className="px-4 py-3 border border-[#2a4b73] font-semibold text-center w-[22%]">
                  Ngành hàng
                </th>
                <th className="px-4 py-3 border border-[#2a4b73] font-semibold text-center w-[22%]">
                  Ngành hàng cấp 1
                </th>
                <th className="px-4 py-3 border border-[#2a4b73] font-semibold text-center w-[22%]">
                  Ngành hàng cấp 2
                </th>
                <th className="px-4 py-3 border border-[#2a4b73] font-semibold text-center w-[22%]">
                  Ngành hàng cấp 3
                </th>
                <th className="px-4 py-3 border border-[#2a4b73] font-semibold text-center bg-[#e65c00] w-[12%]">
                  Phí Cố Định
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-8">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-outline">
                    Chưa có dữ liệu.
                  </td>
                </tr>
              ) : (
                tableRows.map((tableRow) => {
                  const leaf = data[tableRow.leafIndex];

                  return (
                    <tr
                      key={tableRow.key}
                      className="hover:bg-surface-container-low/30 text-body-sm border-b border-outline-variant/60 transition-colors group"
                    >
                      {/* CÁC Ô TÊN NGÀNH HÀNG (cha có rowSpan, lá có colSpan) */}
                      {tableRow.cells.map((cell) =>
                        renderNameCell(data[cell.index], {
                          rowSpan: cell.rowSpan,
                          colSpan: cell.colSpan,
                          key: cell.index,
                        }),
                      )}

                      {/* CỘT PHÍ CỐ ĐỊNH - CHỈ HIỂN THỊ Ở NODE LÁ */}
                      <td className="px-2 py-2 border border-outline-variant/60 align-top text-center bg-green-50/20">
                        <EditableCell
                          value={leaf.PCKS_PhanTram}
                          onSave={(val) => handleUpdateFee(leaf.NDV_Ma, val)}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* FORM THÊM/SỬA */}
      <CrudDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={
          editingCategory
            ? "Sửa Danh Mục"
            : formData.NDV_Cha
              ? "Thêm Ngành Hàng Cấp Con"
              : "Thêm Ngành Hàng Gốc/Cùng Cấp"
        }
        description={
          formData.NDV_Cha
            ? `Thêm cấp con cho mã: ${formData.NDV_Cha}`
            : "Tạo ngành hàng cấp cao nhất"
        }
        isEditing={!!editingCategory}
        onSubmit={handleSaveCategory}
        error={formError}
      >
        <div className="space-y-4">
          <div>
            <label className="text-label-md font-label-md block mb-1.5">
              Mã Danh Mục
            </label>
            <input
              readOnly
              name="NDV_Ma"
              value={formData.NDV_Ma || "(Hệ thống tự động sinh)"} // ✅ Hiển thị thông báo
              className="w-full bg-surface-container-high border border-outline-variant rounded-lg px-3 py-2 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="text-label-md font-label-md block mb-1.5">
              Tên Danh Mục <span className="text-error">*</span>
            </label>
            <input
              required
              name="NDV_Ten"
              value={formData.NDV_Ten}
              onChange={handleInputChange}
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary"
              placeholder="Nhập tên ngành hàng..."
            />
          </div>
          <div>
            <label className="text-label-md font-label-md block mb-1.5">
              Thuộc Danh Mục Cha
            </label>
            <input
              readOnly
              value={formData.NDV_Cha || "Không có (Cấp gốc)"}
              className="w-full bg-surface-container-high border border-outline-variant rounded-lg px-3 py-2 cursor-not-allowed text-outline italic"
            />
          </div>
          <div>
            <label className="text-label-md font-label-md block mb-1.5">
              Mô tả
            </label>
            <textarea
              name="NDV_MoTa"
              value={formData.NDV_MoTa}
              onChange={handleInputChange}
              rows="3"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-3 focus:ring-2 focus:ring-primary"
              placeholder="Mô tả chi tiết..."
            ></textarea>
          </div>
        </div>
      </CrudDrawer>

      {/* 5. THÊM DRAWER XEM CHI TIẾT */}
      <NganhDichVuDetailDrawer
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        category={selectedCategory}
      />

      <ToastNotification toast={toast} />
    </div>
  );
};

export default PhiChiecKhauCRUD;
