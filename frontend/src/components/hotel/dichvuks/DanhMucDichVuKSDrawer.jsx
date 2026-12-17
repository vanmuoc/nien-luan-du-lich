// src/components/hotel/dichvuks/DanhMucDichVuKSDrawer.jsx
import CrudDrawer from "../../common/Crud/CrudDrawer";
import ImageUpload from "../../common/ImageUpload";
import { Field, inputClass } from "./dichVuKSFormShared";

/**
 * Drawer thêm/sửa danh mục dịch vụ (tên, mô tả, 1 icon).
 * Chỉ nhận props — dữ liệu và lời gọi API do hook của trang giữ (FE-AR-01..03).
 */
const DanhMucDichVuKSDrawer = ({
  state,
  onChange,
  onFileSelect,
  onSubmit,
  onClose,
}) => (
  <CrudDrawer
    isOpen={state.open}
    onClose={onClose}
    title={state.item ? "Sửa danh mục dịch vụ" : "Thêm danh mục dịch vụ"}
    description={
      state.item
        ? `Mã ${state.item.dmdvks_ma} — không thể đổi mã`
        : "Mã danh mục được sinh tự động khi lưu"
    }
    isEditing={Boolean(state.item)}
    onSubmit={onSubmit}
    error={state.error}
    submitting={state.submitting}
    size="sm"
  >
    <Field id="field-dmdvks_ten" label="Tên danh mục" required>
      <input
        id="field-dmdvks_ten"
        name="dmdvks_ten"
        className={inputClass}
        maxLength={50}
        placeholder="VD: Dịch vụ ăn uống, Giặt ủi..."
        value={state.form.dmdvks_ten}
        onChange={(event) => onChange("dmdvks_ten", event.target.value)}
      />
    </Field>

    <Field id="field-dmdvks_mota" label="Mô tả" full>
      <textarea
        id="field-dmdvks_mota"
        name="dmdvks_mota"
        className={inputClass}
        rows={3}
        placeholder="Mô tả nhóm dịch vụ này..."
        value={state.form.dmdvks_mota}
        onChange={(event) => onChange("dmdvks_mota", event.target.value)}
      />
    </Field>

    <ImageUpload
      label="Icon danh mục"
      hint="PNG, JPG hoặc WEBP (tối đa 2MB)"
      currentImage={state.preview}
      onFileSelect={onFileSelect}
      name={state.form.dmdvks_ten}
    />
  </CrudDrawer>
);

export default DanhMucDichVuKSDrawer;
