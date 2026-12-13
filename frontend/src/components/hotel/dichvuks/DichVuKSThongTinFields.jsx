// src/components/hotel/dichvuks/DichVuKSThongTinFields.jsx
import { inputClass, Field } from "./dichVuKSFormShared";

/** Nhóm ô thông tin chung: mã, tên, danh mục, ngành, loại dịch vụ. */
const DichVuKSThongTinFields = ({ form, onChange, options, editingId }) => {
  const set = (name) => (event) => onChange(name, event.target.value);

  return (
    <>
      {editingId && (
        <Field id="field-dvks_ma" label="Mã dịch vụ">
          <input
            id="field-dvks_ma"
            name="dvks_ma"
            className={`${inputClass} bg-surface-container-low font-mono text-outline`}
            value={editingId}
            disabled
          />
        </Field>
      )}

      <Field id="field-dvks_ten" label="Tên dịch vụ" required>
        <input
          id="field-dvks_ten"
          name="dvks_ten"
          className={inputClass}
          maxLength={50}
          placeholder="VD: Buffet sáng, Giặt ủi..."
          value={form.dvks_ten}
          onChange={set("dvks_ten")}
        />
      </Field>

      <Field id="field-dmdvks_ma" label="Danh mục dịch vụ" required>
        <select
          id="field-dmdvks_ma"
          name="dmdvks_ma"
          className={inputClass}
          value={form.dmdvks_ma}
          onChange={set("dmdvks_ma")}
        >
          <option value="">-- Chọn danh mục --</option>
          {options.danhMuc.map((item) => (
            <option key={item.dmdvks_ma} value={item.dmdvks_ma}>
              {item.dmdvks_ten}
            </option>
          ))}
        </select>
        {options.danhMuc.length === 0 && (
          <p className="text-label-sm text-error">
            Chưa có danh mục. Tạo danh mục ở cột bên trái trước khi thêm dịch vụ.
          </p>
        )}
      </Field>

      <Field
        id="field-ndv_ma"
        label="Ngành dịch vụ"
        required
        help="Chỉ chọn được ngành lá của sàn."
      >
        <select
          id="field-ndv_ma"
          name="ndv_ma"
          className={inputClass}
          value={form.ndv_ma}
          onChange={set("ndv_ma")}
        >
          <option value="">-- Chọn ngành --</option>
          {options.nganh.map((item) => (
            <option key={item.ndv_ma} value={item.ndv_ma}>
              {item.ndv_ten}
            </option>
          ))}
        </select>
      </Field>

      <Field id="field-ldvdl_ma" label="Loại dịch vụ">
        <select
          id="field-ldvdl_ma"
          name="ldvdl_ma"
          className={inputClass}
          value={form.ldvdl_ma}
          onChange={set("ldvdl_ma")}
        >
          <option value="">-- Không chọn --</option>
          {options.loai.map((item) => (
            <option key={item.ldvks_ma} value={item.ldvks_ma}>
              {item.ldvks_ten}
            </option>
          ))}
        </select>
      </Field>
    </>
  );
};

export default DichVuKSThongTinFields;
