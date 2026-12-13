// src/components/hotel/dichvuks/DichVuKSForm.jsx
import { inputClass, Field } from "./dichVuKSFormShared";
import DichVuKSKhuPicker from "./DichVuKSKhuPicker";
import DichVuKSThongTinFields from "./DichVuKSThongTinFields";

/**
 * Form thuộc tính dịch vụ (không gọi API — FE-AR-01..03).
 * 4 cột thống kê không hiển thị vì hệ thống tự cập nhật.
 */
const DichVuKSForm = ({ form, onChange, options, editingId }) => {
  const set = (name) => (event) => onChange(name, event.target.value);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <DichVuKSThongTinFields
        form={form}
        options={options}
        editingId={editingId}
        onChange={onChange}
      />

      <Field id="field-dvks_khunggiobatdauphucvu" label="Giờ bắt đầu phục vụ">
        <input
          id="field-dvks_khunggiobatdauphucvu"
          name="dvks_khunggiobatdauphucvu"
          type="time"
          className={inputClass}
          value={form.dvks_khunggiobatdauphucvu}
          onChange={set("dvks_khunggiobatdauphucvu")}
        />
      </Field>

      <Field
        id="field-dvks_khunggiothoiphucvu"
        label="Giờ kết thúc phục vụ"
        help="Bỏ trống được; nếu nhập cả hai thì giờ kết thúc phải sau giờ bắt đầu."
      >
        <input
          id="field-dvks_khunggiothoiphucvu"
          name="dvks_khunggiothoiphucvu"
          type="time"
          className={inputClass}
          value={form.dvks_khunggiothoiphucvu}
          onChange={set("dvks_khunggiothoiphucvu")}
        />
      </Field>

      <Field
        id="field-dvks_soluotphucphutoidatrongngay"
        label="Số lượt phục vụ tối đa / ngày"
        help="Số nguyên không âm, mặc định 0 (không giới hạn)."
      >
        <input
          id="field-dvks_soluotphucphutoidatrongngay"
          name="dvks_soluotphucphutoidatrongngay"
          type="number"
          min="0"
          step="1"
          className={inputClass}
          value={form.dvks_soluotphucphutoidatrongngay}
          onChange={set("dvks_soluotphucphutoidatrongngay")}
        />
      </Field>

      <Field id="field-dvks_mota" label="Mô tả" full>
        <textarea
          id="field-dvks_mota"
          name="dvks_mota"
          className={inputClass}
          rows={3}
          placeholder="Mô tả chi tiết dịch vụ..."
          value={form.dvks_mota}
          onChange={set("dvks_mota")}
        />
      </Field>

      <DichVuKSKhuPicker
        khuList={options.khu}
        selected={form.khuMa}
        onChange={(next) => onChange("khuMa", next)}
      />
    </div>
  );
};

export default DichVuKSForm;
