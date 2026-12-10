import { useState } from "react";
import CrudToolbar from "../../components/common/Crud/CrudToolbar";
import CrudDataTable from "../../components/common/Crud/CrudDataTable";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import Pagination from "../../components/common/Pagination";
import TinhXaFormDrawer from "../../components/san/TinhXaFormDrawer";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useTinhList } from "../../hooks/useTinhList";
import { useXaList } from "../../hooks/useXaList";
import { useConfirm } from "../../contexts/ConfirmContext";
import { toApiError } from "../../config/http";

const EMPTY_TOAST = { show: false, message: "", type: "success" };
const EMPTY_DRAWER = { open: false, type: "TINH", editing: false, data: {}, error: "", submitting: false };

const columnsTinh = [
  {
    key: "th_ma",
    label: "Mã Tỉnh",
    width: "w-28",
    render: (item) => <span className="font-mono font-semibold text-primary">{item.th_ma}</span>,
  },
  {
    key: "th_ten",
    label: "Tên Tỉnh",
    render: (item) => <span className="font-bold text-[15px] text-on-surface">{item.th_ten}</span>,
  },
  {
    key: "th_gps",
    label: "Tọa độ GPS",
    render: (item) =>
      item.th_gps || <span className="italic text-outline text-sm">Trống</span>,
  },
];

const columnsXa = [
  {
    key: "xa_ma",
    label: "Mã Xã",
    width: "w-28",
    render: (item) => <span className="font-mono font-semibold text-primary">{item.xa_ma}</span>,
  },
  {
    key: "xa_ten",
    label: "Tên Xã",
    render: (item) => <span className="font-semibold text-on-surface">{item.xa_ten}</span>,
  },
  {
    key: "xa_gps",
    label: "Tọa độ GPS",
    render: (item) =>
      item.xa_gps || <span className="italic text-outline text-sm">Trống</span>,
  },
];

const TinhXaCRUD = () => {
  const confirm = useConfirm();
  const [selectedTinh, setSelectedTinh] = useState(null);
  const [tinhSearch, setTinhSearch] = useState("");
  const [xaSearch, setXaSearch] = useState("");
  const tinhQ = useDebouncedValue(tinhSearch);
  const xaQ = useDebouncedValue(xaSearch);

  const tinhList = useTinhList({ q: tinhQ });
  const xaList = useXaList(selectedTinh?.th_ma, { q: xaQ });

  const [drawer, setDrawer] = useState(EMPTY_DRAWER);
  const [toast, setToast] = useState(EMPTY_TOAST);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(EMPTY_TOAST), 3000);
  };

  const openDrawer = (type, editing, data) =>
    setDrawer({ open: true, type, editing, data, error: "", submitting: false });

  const openAddTinh = () => openDrawer("TINH", false, { TH_Ma: "", TH_Ten: "", TH_GPS: "" });

  const openEditTinh = (item) =>
    openDrawer("TINH", true, { TH_Ma: item.th_ma, TH_Ten: item.th_ten, TH_GPS: item.th_gps || "" });

  const openAddXa = () => {
    if (!selectedTinh) {
      showToast("Vui lòng chọn một Tỉnh trước khi thêm Xã", "error");
      return;
    }
    openDrawer("XA", false, {
      XA_Ma: "",
      XA_Ten: "",
      Xa_GPS: "",
      TH_Ma: selectedTinh.th_ma,
    });
  };

  const openEditXa = (item) =>
    openDrawer("XA", true, {
      XA_Ma: item.xa_ma,
      XA_Ten: item.xa_ten,
      Xa_GPS: item.xa_gps || "",
      TH_Ma: item.th_ma,
    });

  const handleChange = (event) =>
    setDrawer((prev) => ({
      ...prev,
      data: { ...prev.data, [event.target.name]: event.target.value },
    }));

  const handleSubmit = async () => {
    const { type, editing, data } = drawer;
    setDrawer((prev) => ({ ...prev, submitting: true, error: "" }));

    try {
      if (type === "TINH") {
        await tinhList.save(editing ? data.TH_Ma : null, data);
        if (editing && selectedTinh?.th_ma === data.TH_Ma) {
          setSelectedTinh((prev) => ({ ...prev, th_ten: data.TH_Ten }));
        }
        showToast("Đã lưu Tỉnh thành công!");
      } else {
        await xaList.save(editing ? data.XA_Ma : null, data);
        showToast("Đã lưu Xã thành công!");
      }
      setDrawer(EMPTY_DRAWER);
    } catch (error) {
      setDrawer((prev) => ({ ...prev, submitting: false, error: toApiError(error).message }));
    }
  };

  const handleDeleteTinh = async (id, ten) => {
    if (
      !(await confirm(
        `Xóa Tỉnh "${ten}"? (Không thể xóa nếu đang có Xã trực thuộc)`,
        { title: "Xóa Tỉnh", confirmText: "Xóa" }
      ))
    )
      return;
    try {
      await tinhList.remove(id);
      if (selectedTinh?.th_ma === id) setSelectedTinh(null);
      showToast(`Đã xóa Tỉnh "${ten}"`);
    } catch (error) {
      showToast(toApiError(error).message, "error");
    }
  };

  const handleDeleteXa = async (id, ten) => {
    if (!(await confirm(`Xóa Xã "${ten}"?`, { title: "Xóa Xã", confirmText: "Xóa" })))
      return;
    try {
      await xaList.remove(id);
      showToast(`Đã xóa Xã "${ten}"`);
    } catch (error) {
      showToast(toApiError(error).message, "error");
    }
  };

  const handleTinhSearch = (value) => {
    setTinhSearch(value);
    if (tinhList.page !== 1) tinhList.setPage(1);
  };

  const handleXaSearch = (value) => {
    setXaSearch(value);
    if (xaList.page !== 1) xaList.setPage(1);
  };

  const selectTinh = (item) => {
    xaList.setPage(1);
    setXaSearch("");
    setSelectedTinh(item);
  };

  return (
    <div className="w-full">
      <div className="flex flex-col gap-8 lg:flex-row 3xl:justify-center">
        {/* ================= CỘT TRÁI: QUẢN LÝ TỈNH ================= */}
        <div className="w-full min-w-0 flex-1 lg:max-w-3xl">
          <CrudToolbar
            title="Quản lý Tỉnh / Thành phố"
            subtitle="Chọn một Tỉnh để xem danh sách Xã."
            totalItems={tinhList.total}
            onAdd={openAddTinh}
            addButtonText="+ Thêm Tỉnh mới"
            searchPlaceholder="Tìm kiếm Tỉnh..."
            searchValue={tinhSearch}
            onSearchChange={handleTinhSearch}
          />
          <CrudDataTable
            columns={columnsTinh}
            data={tinhList.items}
            loading={tinhList.loading}
            error={tinhList.error}
            onRetry={tinhList.reload}
            emptyText="Chưa có dữ liệu Tỉnh."
            onEdit={openEditTinh}
            onDelete={handleDeleteTinh}
            keyField="th_ma"
            nameField="th_ten"
            selectedRowId={selectedTinh?.th_ma}
            onRowClick={selectTinh}
          />
          <Pagination
            page={tinhList.page}
            pageSize={tinhList.pageSize}
            total={tinhList.total}
            totalPages={tinhList.totalPages}
            onPageChange={tinhList.setPage}
            onPageSizeChange={tinhList.setPageSize}
          />
        </div>

        {/* ================= CỘT PHẢI: QUẢN LÝ XÃ ================= */}
        <div className="w-full min-w-0 flex-1 lg:border-l-2 lg:border-dashed lg:border-outline-variant lg:pl-8">
          {selectedTinh ? (
            <div className="animate-fade-in-up">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-container/20 bg-primary-container/10 p-4">
                <h2 className="flex items-center gap-2 text-headline-md font-bold text-primary">
                  <span className="material-symbols-outlined text-[24px]">location_on</span>
                  <span className="min-w-0 break-words">Xã thuộc: {selectedTinh.th_ten}</span>
                </h2>
                <button
                  onClick={() => setSelectedTinh(null)}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-500 shadow-sm transition-colors hover:bg-gray-100"
                  title="Đóng danh sách Xã"
                  aria-label="Đóng danh sách Xã"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>

              <CrudToolbar
                title=""
                subtitle=""
                totalItems={xaList.total}
                onAdd={openAddXa}
                addButtonText={`+ Thêm Xã vào ${selectedTinh.th_ten}`}
                searchPlaceholder="Tìm kiếm Xã..."
                searchValue={xaSearch}
                onSearchChange={handleXaSearch}
              />
              <CrudDataTable
                columns={columnsXa}
                data={xaList.items}
                loading={xaList.loading}
                error={xaList.error}
                onRetry={xaList.reload}
                emptyText="Tỉnh này chưa có Xã nào."
                onEdit={openEditXa}
                onDelete={handleDeleteXa}
                keyField="xa_ma"
                nameField="xa_ten"
              />
              <Pagination
                page={xaList.page}
                pageSize={xaList.pageSize}
                total={xaList.total}
                totalPages={xaList.totalPages}
                onPageChange={xaList.setPage}
                onPageSizeChange={xaList.setPageSize}
              />
            </div>
          ) : (
            <div className="flex h-full min-h-[400px] flex-col items-center justify-center rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest p-8 text-outline">
              <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-surface-container">
                <span className="material-symbols-outlined text-[40px] text-outline-variant">map</span>
              </div>
              <h3 className="mb-2 text-lg font-semibold text-on-surface">
                Chưa chọn Tỉnh / Thành phố
              </h3>
              <p className="max-w-xs text-center">
                Vui lòng chọn một Tỉnh ở bảng bên trái để xem danh sách các Xã trực thuộc.
              </p>
            </div>
          )}
        </div>
      </div>

      <TinhXaFormDrawer
        isOpen={drawer.open}
        onClose={() => setDrawer(EMPTY_DRAWER)}
        type={drawer.type}
        isEditing={drawer.editing}
        formData={drawer.data}
        tinhName={selectedTinh?.th_ten || ""}
        onChange={handleChange}
        onSubmit={handleSubmit}
        error={drawer.error}
        submitting={drawer.submitting}
      />

      <ToastNotification toast={toast} />
    </div>
  );
};

export default TinhXaCRUD;
