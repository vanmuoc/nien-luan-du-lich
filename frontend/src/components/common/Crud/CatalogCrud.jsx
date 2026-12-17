import { useEffect, useRef, useState } from "react";
import CrudToolbar from "./CrudToolbar";
import CrudDataTable from "./CrudDataTable";
import CrudDrawer from "./CrudDrawer";
import ToastNotification from "./ToastNotification";
import Pagination from "../Pagination";
import ImageUpload from "../ImageUpload";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { useCatalogList } from "../../../hooks/useCatalogList";
import { useConfirm } from "../../../contexts/ConfirmContext";
import { toApiError } from "../../../config/http";

const EMPTY_TOAST = { show: false, message: "", type: "success" };

const inputClass =
  "w-full min-h-11 px-3.5 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container transition-all";

/**
 * Trang CRUD cho một danh mục tra cứu (§8.3).
 * Component chỉ nhận props và gọi hook — không gọi axios trực tiếp (FE-AR-01..03).
 *
 * @param {object} props
 * @param {string} props.title
 * @param {string} props.subtitle
 * @param {string} props.entityLabel tên đối tượng để hiện trong thông báo
 * @param {{getPage:Function,create:Function,update:Function,remove:Function}} props.service
 * @param {Array<{key:string,label:string,render?:Function,align?:string,width?:string}>} props.columns
 * @param {Array<object>} props.fields cấu hình ô nhập của drawer
 * @param {string} props.keyField
 * @param {string} props.nameField
 * @param {Record<string,string>} props.emptyForm
 * @param {{currentKey:string,bodyKey:string,label:string,hint?:string}} [props.imageField]
 * @param {Record<string,string>} [props.filters] tham số lọc thêm gửi lên API
 * @param {import("react").ReactNode} [props.filterPanel] khối lọc hiển thị dưới thanh công cụ
 */
const CatalogCrud = ({
  title,
  subtitle,
  entityLabel,
  service,
  columns,
  fields,
  keyField,
  nameField,
  emptyForm,
  imageField = null,
  addButtonText = "Thêm mới",
  searchPlaceholder = "Tìm kiếm...",
  emptyText = "Chưa có dữ liệu.",
  layoutClass = "p-4 sm:p-6",
  filters = null,
  filterPanel = null,
}) => {
  const [search, setSearch] = useState("");
  const q = useDebouncedValue(search);
  const list = useCatalogList(service, { q, params: filters || undefined });
  const confirm = useConfirm();

  // Đổi bộ lọc ⇒ về trang 1, không để người dùng kẹt ở trang rỗng (FE-PAG-05).
  const filterKey = JSON.stringify(filters || {});
  const lastFilterKey = useRef(filterKey);
  const { page: listPage, setPage } = list;
  useEffect(() => {
    if (lastFilterKey.current === filterKey) return;
    lastFilterKey.current = filterKey;
    if (listPage !== 1) setPage(1);
  }, [filterKey, listPage, setPage]);

  const [drawer, setDrawer] = useState({
    open: false,
    editing: false,
    id: "",
    form: emptyForm,
    image: "",
    error: "",
    submitting: false,
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [toast, setToast] = useState(EMPTY_TOAST);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(EMPTY_TOAST), 3000);
  };

  const closeDrawer = () => {
    setSelectedFile(null);
    setDrawer((prev) => ({ ...prev, open: false }));
  };

  const openAdd = () => {
    setSelectedFile(null);
    setDrawer({
      open: true,
      editing: false,
      id: "",
      form: { ...emptyForm },
      image: "",
      error: "",
      submitting: false,
    });
  };

  const openEdit = (item) => {
    setSelectedFile(null);
    const form = {};
    fields.forEach((field) => {
      const raw = item[field.name] ?? "";
      // Ô giờ nhận HH:MM, DB trả HH:MM:SS
      form[field.name] =
        field.type === "time" && raw ? String(raw).slice(0, 5) : raw;
    });
    setDrawer({
      open: true,
      editing: true,
      id: item[keyField],
      form,
      image: imageField ? item[imageField.currentKey] || "" : "",
      error: "",
      submitting: false,
    });
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setDrawer((prev) => ({ ...prev, form: { ...prev.form, [name]: value } }));
  };

  const handleSubmit = async (event) => {
    event?.preventDefault?.();
    const { editing, id, form, image } = drawer;
    setDrawer((prev) => ({ ...prev, submitting: true, error: "" }));

    try {
      const payload = {};
      fields.forEach((field) => {
        payload[field.name] = form[field.name] ?? "";
      });

      let body = payload;
      if (imageField && (selectedFile || (editing && image))) {
        body = new FormData();
        Object.entries(payload).forEach(([key, value]) => body.append(key, value));
        if (selectedFile) {
          body.append(imageField.bodyKey, selectedFile);
        } else {
          // Giữ ảnh cũ khi sửa mà không chọn file mới
          body.append(imageField.currentKey, image);
        }
      }

      await list.save(editing ? id : null, body);
      showToast(editing ? `Đã cập nhật ${entityLabel}` : `Đã thêm ${entityLabel}`);
      closeDrawer();
    } catch (error) {
      const apiError = toApiError(error);
      // Gộp thông báo lỗi từng trường để người dùng biết sửa ô nào (§6.3)
      const details = (apiError.errors || [])
        .map((item) => item.message)
        .filter(Boolean)
        .join("; ");
      setDrawer((prev) => ({
        ...prev,
        submitting: false,
        error: details ? `${apiError.message}: ${details}` : apiError.message,
      }));
    }
  };

  const handleDelete = async (id, name) => {
    const confirmed = await confirm(`Xóa ${entityLabel} "${name}"?`, {
      title: `Xóa ${entityLabel}`,
      confirmText: "Xóa",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await list.remove(id);
      showToast(`Đã xóa ${entityLabel} "${name}"`);
    } catch (error) {
      showToast(toApiError(error).message, "error");
    }
  };

  const handleSearch = (value) => {
    setSearch(value);
    if (list.page !== 1) list.setPage(1);
  };

  return (
    <div className={`mx-auto w-full max-w-content ${layoutClass}`}>
      <CrudToolbar
        title={title}
        subtitle={subtitle}
        totalItems={list.total}
        onAdd={openAdd}
        addButtonText={addButtonText}
        searchPlaceholder={searchPlaceholder}
        searchValue={search}
        onSearchChange={handleSearch}
      />

      {filterPanel && <div className="mb-6">{filterPanel}</div>}

      <CrudDataTable
        columns={columns}
        data={list.items}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        emptyText={emptyText}
        onEdit={openEdit}
        onDelete={handleDelete}
        keyField={keyField}
        nameField={nameField}
      />

      <Pagination
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        totalPages={list.totalPages}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />

      <CrudDrawer
        isOpen={drawer.open}
        onClose={closeDrawer}
        title={drawer.editing ? `Sửa ${entityLabel}` : `Thêm ${entityLabel}`}
        description={
          drawer.editing
            ? `Mã ${drawer.id} — không thể đổi mã`
            : "Điền thông tin để tạo mới"
        }
        onSubmit={handleSubmit}
        isEditing={drawer.editing}
        error={drawer.error}
        submitting={drawer.submitting}
        size={fields.length <= 3 ? "sm" : "md"}
      >
        {drawer.editing && (
          <div className="space-y-1.5">
            <label className="block text-label-md font-label-md text-on-surface">
              Mã
            </label>
            <input
              className={`${inputClass} bg-surface-container-low font-mono text-outline`}
              type="text"
              value={drawer.id}
              disabled
            />
          </div>
        )}

        {fields.map((field) => (
          <div key={field.name} className="space-y-1.5">
            <label
              htmlFor={`field-${field.name}`}
              className="block text-label-md font-label-md text-on-surface"
            >
              {field.label}
              {field.required && <span className="ml-1 text-error">*</span>}
            </label>

            {field.type === "textarea" ? (
              <textarea
                id={`field-${field.name}`}
                name={field.name}
                className={inputClass}
                rows={field.rows || 3}
                maxLength={field.maxLength}
                placeholder={field.placeholder}
                value={drawer.form[field.name] ?? ""}
                onChange={handleChange}
              />
            ) : (
              <input
                id={`field-${field.name}`}
                name={field.name}
                className={inputClass}
                type={field.type === "time" ? "time" : "text"}
                autoComplete="off"
                required={field.required}
                maxLength={field.maxLength}
                placeholder={field.placeholder}
                value={drawer.form[field.name] ?? ""}
                onChange={handleChange}
              />
            )}

            {field.help && (
              <p className="text-label-sm text-outline">{field.help}</p>
            )}
          </div>
        ))}

        {imageField && (
          <ImageUpload
            label={imageField.label}
            hint={imageField.hint}
            currentImage={drawer.image}
            onFileSelect={setSelectedFile}
            name={nameField ? drawer.form?.[nameField] || "" : ""}
          />
        )}
      </CrudDrawer>

      <ToastNotification toast={toast} />
    </div>
  );
};

export default CatalogCrud;
