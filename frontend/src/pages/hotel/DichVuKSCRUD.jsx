// frontend/src/pages/hotel/DichVuKSCRUD.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import CrudDrawer from "../../components/common/Crud/CrudDrawer";
import ToastNotification from "../../components/common/Crud/ToastNotification";
import Pagination from "../../components/common/Pagination";
import DichVuKSForm from "../../components/hotel/dichvuks/DichVuKSForm";
import DichVuKSFilters from "../../components/hotel/dichvuks/DichVuKSFilters";
import DichVuKSHinhAnhPanel from "../../components/hotel/dichvuks/DichVuKSHinhAnhPanel";
import DichVuKSGiaPanel from "../../components/hotel/dichvuks/DichVuKSGiaPanel";
import DichVuKSAnhTamPicker from "../../components/hotel/dichvuks/DichVuKSAnhTamPicker";
import DanhMucDichVuKSList, {
  CHUA_PHAN_LOAI,
} from "../../components/hotel/dichvuks/DanhMucDichVuKSList";
import DanhMucDichVuKSDrawer from "../../components/hotel/dichvuks/DanhMucDichVuKSDrawer";
import DichVuKSCard from "../../components/hotel/dichvuks/DichVuKSCard";
import { errorBoxClass, inputClass } from "../../components/hotel/dichvuks/dichVuKSFormShared";
import { dichVuKSService } from "../../services/khachsan/dichVuKSService";
import { danhMucDichVuKSService } from "../../services/khachsan/danhMucDichVuKSService";
import { usePagedList } from "../../hooks/usePagedList";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useDichVuKSOptions } from "../../hooks/useDichVuKSOptions";
import { useDichVuKSDrawer } from "../../hooks/useDichVuKSDrawer";
import { useDichVuKSHinhAnh } from "../../hooks/useDichVuKSHinhAnh";
import { useDichVuKSGia } from "../../hooks/useDichVuKSGia";
import { useTonDichVuKS } from "../../hooks/useTonDichVuKS";
import { useDichVuKSAnhTam } from "../../hooks/useDichVuKSAnhTam";
import { useDichVuKSChuaPhanLoai } from "../../hooks/useDichVuKSChuaPhanLoai";
import { useDanhMucDichVuKSDrawer } from "../../hooks/useDanhMucDichVuKSDrawer";
import { useConfirm } from "../../contexts/ConfirmContext";
import { toApiError } from "../../config/http";

const EMPTY_TOAST = { show: false, message: "", type: "success" };

/**
 * Trang gộp "Quản lý dịch vụ" (UC-KS-DICHVUKS-01).
 * Cột trái: danh mục dịch vụ; cột phải: lưới dịch vụ của danh mục đang chọn.
 */
const DichVuKSCRUD = () => {
  const confirm = useConfirm();
  const [toast, setToast] = useState(EMPTY_TOAST);
  const toastTimer = useRef(null);

  const showToast = (message, type = "success") => {
    clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => setToast(EMPTY_TOAST), 3000);
  };

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const [search, setSearch] = useState("");
  const q = useDebouncedValue(search);
  const [filterKhu, setFilterKhu] = useState("");
  const [selected, setSelected] = useState(null);

  const isChuaPhanLoai = selected?.dmdvks_ma === CHUA_PHAN_LOAI;
  const selectedMa = selected?.dmdvks_ma || "";

  /* ===== Danh mục (cột trái) ===== */
  const dmList = usePagedList(danhMucDichVuKSService.getPage, {
    paramKey: "dmdvksPage",
    pageSizeKey: "dmdvksPageSize",
    removeItem: danhMucDichVuKSService.remove,
  });
  const chuaPhanLoai = useDichVuKSChuaPhanLoai();

  // Chọn danh mục đầu tiên khi trang vừa tải xong (chưa chọn gì).
  // `skipSelectMa` tránh chọn lại danh mục vừa xóa khi danh sách chưa tải lại.
  const skipSelectMa = useRef("");
  useEffect(() => {
    if (selected || dmList.loading) return;
    const first = dmList.items.find((row) => row.dmdvks_ma !== skipSelectMa.current);
    if (first) {
      skipSelectMa.current = "";
      setSelected(first);
    }
  }, [dmList.items, dmList.loading, selected]);

  /* ===== Dịch vụ (cột phải) ===== */
  const dvksParams = useMemo(() => {
    if (!selected) return {};
    if (isChuaPhanLoai) return { chuaPhanLoai: 1 };
    return { dmdvksMa: selected.dmdvks_ma, khuMa: filterKhu };
  }, [selected, isChuaPhanLoai, filterKhu]);

  const dvksList = usePagedList(dichVuKSService.getPage, {
    paramKey: "dvksPage",
    pageSizeKey: "dvksPageSize",
    enabled: Boolean(selected),
    params: dvksParams,
    q,
    removeItem: dichVuKSService.remove,
  });
  const { page: dvksPage, setPage: setDvksPage } = dvksList;

  // Đổi danh mục/tìm kiếm/lọc khu ⇒ về trang 1 (FE-PAG-05)
  const filterKey = JSON.stringify({ ma: selectedMa, q, khu: filterKhu });
  useEffect(() => {
    if (dvksPage !== 1) setDvksPage(1);
  }, [filterKey, dvksPage, setDvksPage]);

  const { options, error: optionsError, reload: reloadOptions } = useDichVuKSOptions();

  /* ===== Drawer dịch vụ ===== */
  const pending = useDichVuKSAnhTam();
  const drawer = useDichVuKSDrawer({
    onSaved: ({ isEdit, name }) => {
      showToast(isEdit ? `Đã cập nhật dịch vụ "${name}"` : `Đã thêm dịch vụ "${name}"`);
      dvksList.reload();
      dmList.reload();
      chuaPhanLoai.reload();
    },
  });
  const { state: drawerState, setField, submit } = drawer;

  const editingMa = drawerState.item?.dvks_ma || "";
  const detailOpen = drawerState.open && Boolean(editingMa);
  const images = useDichVuKSHinhAnh(editingMa, detailOpen);
  const prices = useDichVuKSGia(editingMa, detailOpen);
  const ton = useTonDichVuKS(editingMa, 7, detailOpen);

  /* ===== Drawer danh mục ===== */
  const categoryDrawer = useDanhMucDichVuKSDrawer({
    onSaved: ({ isEdit, item }) => {
      showToast(
        isEdit
          ? `Đã cập nhật danh mục "${item.dmdvks_ten}"`
          : `Đã thêm danh mục "${item.dmdvks_ten}"`
      );
      if (isEdit && selectedMa === item.dmdvks_ma) setSelected(item);
      dmList.reload();
      chuaPhanLoai.reload();
      reloadOptions();
    },
  });

  /* ===== Thao tác ===== */
  /** Hỏi xác nhận rồi chạy một thao tác xóa ảnh/giá (dùng chung). */
  const confirmRemove = async (message, title, action, successText) => {
    const ok = await confirm(message, { title, confirmText: "Xóa", danger: true });
    if (!ok) return;
    try {
      await action();
      showToast(successText);
    } catch (error) {
      showToast(toApiError(error).message, "error");
    }
  };

  const handleAddService = () => {
    pending.clear();
    drawer.openAdd(isChuaPhanLoai ? "" : selectedMa);
  };

  const handleSubmitService = async (event) => {
    event?.preventDefault?.();
    const isEdit = Boolean(drawerState.item);
    const saved = await submit(event);
    if (!saved || isEdit || pending.items.length === 0) return;

    const total = pending.items.length;
    const { uploaded, failed } = await pending.uploadTo(saved.dvks_ma);
    if (failed.length) {
      showToast(`Đã thêm dịch vụ nhưng ${failed.length}/${total} ảnh lỗi: ${failed[0]}`, "error");
    } else if (uploaded > 0) {
      showToast(`Đã thêm dịch vụ và ${uploaded} ảnh`);
    }
    dvksList.reload();
  };

  const handleCloseService = () => {
    drawer.close();
    pending.clear();
  };

  const handleDeleteService = async (item) => {
    const ok = await confirm(`Xóa dịch vụ "${item.dvks_ten}"?`, {
      title: "Xóa dịch vụ",
      confirmText: "Xóa",
      danger: true,
    });
    if (!ok) return;
    try {
      await dvksList.remove(item.dvks_ma);
      dmList.reload();
      chuaPhanLoai.reload();
      showToast(`Đã xóa dịch vụ "${item.dvks_ten}"`);
    } catch (error) {
      showToast(toApiError(error).message, "error");
    }
  };

  const handleDeleteCategory = async (row) => {
    const count = row.so_dich_vu || 0;
    const message =
      count > 0
        ? `Xóa danh mục "${row.dmdvks_ten}"? ${count} dịch vụ bên trong sẽ chuyển sang "Chưa phân loại" (không bị xóa).`
        : `Xóa danh mục "${row.dmdvks_ten}"?`;
    const ok = await confirm(message, {
      title: "Xóa danh mục dịch vụ",
      confirmText: "Xóa",
      danger: true,
    });
    if (!ok) return;

    try {
      await dmList.remove(row.dmdvks_ma);
      if (selectedMa === row.dmdvks_ma) {
        skipSelectMa.current = row.dmdvks_ma;
        setSelected(null);
      }
      chuaPhanLoai.reload();
      showToast(`Đã xóa danh mục "${row.dmdvks_ten}"`);
    } catch (error) {
      showToast(toApiError(error).message, "error");
    }
  };

  /* ===== Render ===== */
  return (
    <div className="flex min-h-[calc(100dvh-80px)] flex-col gap-4 bg-slate-50 p-4 md:flex-row md:gap-6 md:p-6 lg:h-[calc(100dvh-80px)] lg:overflow-hidden">
      <DanhMucDichVuKSList
        items={dmList.items}
        total={dmList.total}
        loading={dmList.loading}
        error={dmList.error}
        selectedMa={selectedMa}
        chuaPhanLoaiCount={chuaPhanLoai.total}
        onSelect={setSelected}
        onAdd={categoryDrawer.openAdd}
        onEdit={categoryDrawer.openEdit}
        onDelete={handleDeleteCategory}
        onRetry={dmList.reload}
      >
        <Pagination
          page={dmList.page}
          pageSize={dmList.pageSize}
          total={dmList.total}
          totalPages={dmList.totalPages}
          onPageChange={dmList.setPage}
          onPageSizeChange={dmList.setPageSize}
          disabled={dmList.loading}
          className="!mt-0"
          compact
        />
      </DanhMucDichVuKSList>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {!selected ? (
          <div className="flex h-full min-h-[320px] flex-col items-center justify-center p-6 text-center text-slate-400">
            <span className="material-symbols-outlined mb-4 text-[64px] text-slate-200">
              category
            </span>
            <h3 className="mb-1 text-lg font-semibold text-slate-600">Chưa chọn danh mục</h3>
            <p className="mb-4 text-sm">
              {dmList.total === 0
                ? "Chưa có danh mục nào. Tạo danh mục đầu tiên để bắt đầu."
                : "Vui lòng chọn một danh mục bên trái để xem dịch vụ."}
            </p>
            {dmList.total === 0 && (
              <button
                type="button"
                onClick={categoryDrawer.openAdd}
                className="flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-600"
              >
                <span className="material-symbols-outlined text-[20px]">add</span>
                Thêm danh mục
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-4 sm:p-6">
              <div className="min-w-0">
                <div className="mb-1 flex flex-wrap items-center gap-3">
                  <h2 className="text-2xl font-bold text-slate-800">{selected.dmdvks_ten}</h2>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-600">
                    {dvksList.total} dịch vụ
                  </span>
                </div>
                <p className="text-sm text-slate-500">
                  {selected.dmdvks_mota ||
                    (isChuaPhanLoai
                      ? "Các dịch vụ có danh mục đã bị xóa."
                      : "Chưa có mô tả cho danh mục này.")}
                </p>
              </div>
              {!isChuaPhanLoai && (
                <button
                  type="button"
                  onClick={handleAddService}
                  className="flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-600"
                >
                  <span className="material-symbols-outlined text-[20px]">add</span>
                  Thêm dịch vụ
                </button>
              )}
            </div>

            <div className="border-b border-slate-100 p-4 sm:px-6">
              <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_14rem]">
                <div className="space-y-1">
                  <label htmlFor="search-dvks" className="text-label-sm text-outline">
                    Tìm kiếm
                  </label>
                  <input
                    id="search-dvks"
                    type="search"
                    className={inputClass}
                    placeholder="Tìm theo mã hoặc tên dịch vụ..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>
                {!isChuaPhanLoai && (
                  <DichVuKSFilters
                    khuList={options.khu}
                    khuMa={filterKhu}
                    onChange={(_name, value) => setFilterKhu(value)}
                  />
                )}
              </div>
              {optionsError && (
                <p className={`${errorBoxClass} mt-2 flex flex-wrap items-center gap-3`}>
                  {optionsError}
                  <button type="button" className="underline" onClick={reloadOptions}>
                    Thử lại
                  </button>
                </p>
              )}
            </div>

            <div className="flex-1 overflow-y-auto bg-slate-50/50 p-4 sm:p-6">
              {dvksList.error && (
                <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600" role="alert">
                  {dvksList.error}
                  <button type="button" className="ml-2 underline" onClick={dvksList.reload}>
                    Thử lại
                  </button>
                </p>
              )}

              {dvksList.loading && dvksList.items.length === 0 ? (
                <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-500">
                  <span className="material-symbols-outlined animate-spin text-[20px]">
                    progress_activity
                  </span>
                  Đang tải danh sách dịch vụ...
                </div>
              ) : dvksList.items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                    <span className="material-symbols-outlined text-[32px]">room_service</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-700">
                    {q || filterKhu
                      ? "Không tìm thấy dịch vụ phù hợp"
                      : isChuaPhanLoai
                        ? "Không còn dịch vụ chưa phân loại"
                        : "Danh mục này chưa có dịch vụ nào"}
                  </h3>
                  <p className="mb-4 mt-1 text-sm text-slate-500">
                    {isChuaPhanLoai
                      ? "Dịch vụ chưa phân loại xuất hiện khi danh mục của nó bị xóa."
                      : "Bấm nút \"Thêm dịch vụ\" ở góc trên để bắt đầu."}
                  </p>
                  {!isChuaPhanLoai && !q && !filterKhu && (
                    <button
                      type="button"
                      onClick={handleAddService}
                      className="flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-600"
                    >
                      <span className="material-symbols-outlined text-[20px]">add</span>
                      Thêm dịch vụ
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4">
                    {dvksList.items.map((item) => (
                      <DichVuKSCard
                        key={item.dvks_ma}
                        item={item}
                        onOpen={drawer.openEdit}
                        onEdit={drawer.openEdit}
                        onDelete={handleDeleteService}
                      />
                    ))}
                  </div>

                  <Pagination
                    page={dvksList.page}
                    pageSize={dvksList.pageSize}
                    total={dvksList.total}
                    totalPages={dvksList.totalPages}
                    onPageChange={dvksList.setPage}
                    onPageSizeChange={dvksList.setPageSize}
                    disabled={dvksList.loading}
                  />
                </>
              )}
            </div>
          </>
        )}
      </div>

      {/* Drawer thêm/sửa dịch vụ (form + ảnh + giá) */}
      <CrudDrawer
        isOpen={drawerState.open}
        onClose={handleCloseService}
        title={drawerState.item ? "Sửa dịch vụ" : "Thêm dịch vụ"}
        description={
          drawerState.item
            ? `Mã ${drawerState.item.dvks_ma} — không thể đổi mã`
            : "Mã dịch vụ được sinh tự động khi lưu"
        }
        onSubmit={handleSubmitService}
        isEditing={Boolean(drawerState.item)}
        error={drawerState.error}
        submitting={drawerState.submitting}
        wide
      >
        <DichVuKSForm
          form={drawerState.form}
          options={options}
          editingId={editingMa}
          onChange={setField}
          ton={ton}
        />

        {!drawerState.item && (
          <DichVuKSAnhTamPicker
            items={pending.items}
            error={pending.error}
            onAddFiles={pending.addFiles}
            onRemove={pending.removeItem}
          />
        )}

        {detailOpen && (
          <div className="space-y-4">
            <DichVuKSHinhAnhPanel
              images={images.images}
              name={drawerState.item?.dvks_ten || ""}
              loading={images.loading}
              error={images.error}
              onAdd={images.add}
              onSetMain={images.setMain}
              onRemove={(image) =>
                confirmRemove(
                  "Xóa ảnh này khỏi dịch vụ?",
                  "Xóa ảnh",
                  () => images.remove(image),
                  "Đã xóa ảnh"
                )
              }
              onRetry={images.reload}
            />
            <DichVuKSGiaPanel
              prices={prices.prices}
              loading={prices.loading}
              error={prices.error}
              onAdd={prices.add}
              onRemove={(price) =>
                confirmRemove(
                  "Xóa mốc giá này?",
                  "Xóa mốc giá",
                  () => prices.remove(price),
                  "Đã xóa mốc giá"
                )
              }
              onRetry={prices.reload}
            />
          </div>
        )}
      </CrudDrawer>

      {/* Drawer thêm/sửa danh mục dịch vụ */}
      <DanhMucDichVuKSDrawer
        state={categoryDrawer.state}
        onChange={categoryDrawer.setField}
        onFileSelect={categoryDrawer.setFile}
        onSubmit={categoryDrawer.submit}
        onClose={categoryDrawer.close}
      />

      <ToastNotification toast={toast} />
    </div>
  );
};

export default DichVuKSCRUD;
