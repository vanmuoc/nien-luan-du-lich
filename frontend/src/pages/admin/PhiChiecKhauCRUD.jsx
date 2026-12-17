import { useState, useEffect, useCallback } from "react";
import { phiChiecKhauService } from "../../services/san/phiChiecKhauService";
import { nganhDichVuService } from "../../services/san/nganhDichVuService";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import CrudDrawer from "../../components/common/Crud/CrudDrawer";
import EditableCell from "../../components/common/EditableCell";
import NganhDichVuDetailDrawer from "../../components/common/NganhDichVuDetailDrawer";
import { useConfirm } from "../../contexts/ConfirmContext";
import { toApiError } from "../../config/http";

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
        cells.push({ index: a, rowSpan: leafCount[a], colSpan: 1 });
      }
    }

    cells.push({ index: i, rowSpan: 1, colSpan: 5 - row.level });

    rows.push({ key: row.ndv_ma, leafIndex: i, cells });
  }

  return rows;
};

const EMPTY_TOAST = { show: false, message: "", type: "success" };
const EMPTY_FORM = { ndv_ma: "", ndv_ten: "", ndv_mota: "", ndv_icon: "", ndv_cha: "" };

const PhiChiecKhauCRUD = () => {
  const confirm = useConfirm();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(EMPTY_TOAST);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(EMPTY_TOAST), 3000);
  };

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const rows = await phiChiecKhauService.getTable();
      setData(Array.isArray(rows) ? rows : []);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // === CẬP NHẬT PHÍ ===
  const handleUpdateFee = async (rowId, phiMoi) => {
    try {
      await phiChiecKhauService.setFee(rowId, phiMoi);
      setData((prev) =>
        prev.map((item) =>
          item.ndv_ma === rowId ? { ...item, pcks_phantram: phiMoi } : item,
        ),
      );
      showToast("Cập nhật phí thành công!");
    } catch (err) {
      showToast(toApiError(err).message, "error");
      fetchData();
    }
  };

  // === CRUD DANH MỤC ===
  const handleOpenAdd = (parentId = null) => {
    setEditingCategory(null);
    setFormData({ ...EMPTY_FORM, ndv_cha: parentId || "" });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (category) => {
    setEditingCategory(category);
    setFormData({
      ndv_ma: category.ndv_ma,
      ndv_ten: category.ndv_ten,
      ndv_mota: category.ndv_mota || "",
      ndv_icon: category.ndv_icon || "",
      ndv_cha: category.ndv_cha || "",
    });
    setFormError("");
    setIsDrawerOpen(true);
  };

  const handleOpenDetail = (category) => {
    setSelectedCategory(category);
    setIsDetailOpen(true);
  };

  const handleDeleteCategory = async (id, name) => {
    const accepted = await confirm(
      `Bạn có chắc chắn muốn xóa danh mục "${name}"?`,
      { title: "Xóa danh mục ngành", confirmText: "Xóa" }
    );
    if (!accepted) return;
    try {
      await nganhDichVuService.remove(id);
      showToast("Xóa danh mục thành công!");
      fetchData();
    } catch (err) {
      showToast(toApiError(err).message, "error");
    }
  };

  const handleSaveCategory = async (e) => {
    e?.preventDefault?.();
    if (!formData.ndv_ten) {
      setFormError("Vui lòng nhập tên danh mục.");
      return;
    }

    setSubmitting(true);
    setFormError("");
    try {
      const payload = {
        ndv_ten: formData.ndv_ten,
        ndv_mota: formData.ndv_mota,
        ndv_icon: formData.ndv_icon,
        ndv_cha: formData.ndv_cha || "",
      };
      if (editingCategory) {
        await nganhDichVuService.update(editingCategory.ndv_ma, payload);
        showToast("Cập nhật danh mục thành công!");
      } else {
        await nganhDichVuService.create(payload);
        showToast("Thêm danh mục thành công!");
      }
      setIsDrawerOpen(false);
      fetchData();
    } catch (err) {
      const apiError = toApiError(err);
      const details = (apiError.errors || []).map((item) => item.message).filter(Boolean).join("; ");
      setFormError(details ? `${apiError.message}: ${details}` : apiError.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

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
            {item.ndv_ten}
          </span>
          <div className="flex items-center gap-1 opacity-0 group-hover/cell:opacity-100 transition-opacity shrink-0">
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
                onClick={() => handleOpenAdd(item.ndv_ma)}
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
              <span className="material-symbols-outlined text-[16px]">edit</span>
            </button>

            <button
              onClick={() => handleDeleteCategory(item.ndv_ma, item.ndv_ten)}
              title="Xóa"
              className="p-1 text-outline hover:text-error rounded transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">delete</span>
            </button>
          </div>
        </div>
      </td>
    );
  };

  const tableRows = buildTableRows(data);

  return (
    <div className="h-full flex flex-col p-6 space-y-6 overflow-y-auto bg-background">
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
        <div>
          <h2 className="text-headline-lg font-headline-lg font-bold text-on-surface">
            Cấu hình Phí Chiết Khấu
          </h2>
          <p className="text-body-sm text-on-surface-variant">
            Quản lý ngành hàng đa cấp.{" "}
            <strong>Rê chuột vào tên ngành hàng</strong> để xem các nút thao tác.
          </p>
        </div>
        <button
          onClick={() => handleOpenAdd(null)}
          className="flex items-center gap-2 min-h-11 bg-primary text-on-primary px-4 py-2 rounded-lg font-semibold shadow-sm hover:bg-primary-container transition-colors"
        >
          <span className="material-symbols-outlined">add</span> Thêm Ngành Hàng Gốc
        </button>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-error/30 bg-error-container px-4 py-2 text-body-sm text-on-error-container">
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchData}
            className="min-h-11 rounded-lg border border-on-error-container/40 px-3 font-semibold sm:min-h-9"
          >
            Thử lại
          </button>
        </div>
      )}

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
                      {tableRow.cells.map((cell) =>
                        renderNameCell(data[cell.index], {
                          rowSpan: cell.rowSpan,
                          colSpan: cell.colSpan,
                          key: cell.index,
                        }),
                      )}

                      <td className="px-2 py-2 border border-outline-variant/60 align-top text-center bg-green-50/20">
                        <EditableCell
                          value={leaf.pcks_phantram}
                          onSave={(val) => handleUpdateFee(leaf.ndv_ma, val)}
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

      <CrudDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={
          editingCategory
            ? "Sửa Danh Mục"
            : formData.ndv_cha
              ? "Thêm Ngành Hàng Cấp Con"
              : "Thêm Ngành Hàng Gốc/Cùng Cấp"
        }
        description={
          formData.ndv_cha
            ? `Thêm cấp con cho mã: ${formData.ndv_cha}`
            : "Tạo ngành hàng cấp cao nhất"
        }
        isEditing={!!editingCategory}
        onSubmit={handleSaveCategory}
        error={formError}
        submitting={submitting}
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="text-label-md font-label-md block mb-1.5">
              Mã Danh Mục
            </label>
            <input
              readOnly
              name="ndv_ma"
              value={formData.ndv_ma || "(Hệ thống tự động sinh)"}
              className="w-full bg-surface-container-high border border-outline-variant rounded-lg px-3 py-2 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="text-label-md font-label-md block mb-1.5">
              Tên Danh Mục <span className="text-error">*</span>
            </label>
            <input
              required
              name="ndv_ten"
              value={formData.ndv_ten}
              onChange={handleInputChange}
              maxLength={50}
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
              value={formData.ndv_cha || "Không có (Cấp gốc)"}
              className="w-full bg-surface-container-high border border-outline-variant rounded-lg px-3 py-2 cursor-not-allowed text-outline italic"
            />
          </div>
          <div>
            <label className="text-label-md font-label-md block mb-1.5">
              Mô tả
            </label>
            <textarea
              name="ndv_mota"
              value={formData.ndv_mota}
              onChange={handleInputChange}
              rows="3"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-3 focus:ring-2 focus:ring-primary"
              placeholder="Mô tả chi tiết..."
            ></textarea>
          </div>
        </div>
      </CrudDrawer>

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
