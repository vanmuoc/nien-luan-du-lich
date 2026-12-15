// src/components/hotel/dichvuks/DichVuKSForm.jsx
import { inputClass, Field } from "./dichVuKSFormShared";
import DichVuKSKhuPicker from "./DichVuKSKhuPicker";
import DichVuKSThongTinFields from "./DichVuKSThongTinFields";
import TonDichVuKSBlock from "./TonDichVuKSBlock";

/**
 * Form thuộc tính dịch vụ (không gọi API — FE-AR-01..03).
 * 4 cột thống kê không hiển thị vì hệ thống tự cập nhật.
 * `ton`: `{ ton, loading, error, reload }` do trang truyền xuống (chỉ đọc, UC-KH-DATPHONG-02).
 */
const DichVuKSForm = ({ form, onChange, options, editingId, ton = null }) => {
  const set = (name) => (event) => onChange(name, event.target.value);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <DichVuKSThongTinFields
        form={form}
        options={options}
        editingId={editingId}
        onChange={onChange}
      />

      <Field id="field-dvks_khunggiobatdauphucvu" label="Giờ bắt đầu phục vụ" required>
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
        required
        help="Phải sau giờ bắt đầu (không hỗ trợ qua đêm)."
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

      {!editingId && (
        <Field
          id="field-gdv_gia"
          label="Giá dịch vụ (đồng)"
          required
          help="Mốc giá đầu tiên; sau khi lưu có thể thêm mốc giá mới ở panel Bảng giá."
        >
          <input
            id="field-gdv_gia"
            name="gdv_gia"
            type="number"
            min="0"
            step="1000"
            className={inputClass}
            placeholder="VD: 150000"
            value={form.gdv_gia}
            onChange={set("gdv_gia")}
          />
        </Field>
      )}

      <Field
        id="field-dvks_soluotphucphutoidatrongngay"
        label="Số lượt phục vụ tối đa / ngày"
        required
        help="Số nguyên từ 1 trở lên — đây là trần tồn mỗi ngày của dịch vụ."
      >
        <input
          id="field-dvks_soluotphucphutoidatrongngay"
          name="dvks_soluotphucphutoidatrongngay"
          type="number"
          min="1"
          step="1"
          className={inputClass}
          value={form.dvks_soluotphucphutoidatrongngay}
          onChange={set("dvks_soluotphucphutoidatrongngay")}
        />
      </Field>

      {editingId && ton && (
        <TonDichVuKSBlock
          ton={ton.ton}
          loading={ton.loading}
          error={ton.error}
          onRetry={ton.reload}
        />
      )}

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
