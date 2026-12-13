// src/components/hotel/dichvuks/DichVuKSKhuPicker.jsx
import { Link } from "react-router-dom";
import { cardOptionClass, Field } from "./dichVuKSFormShared";

/** Chọn nhiều khu phục vụ (quan hệ n-n KHU – DICHVUKS). */
const DichVuKSKhuPicker = ({ khuList, selected, onChange }) => {
  const toggle = (ma) => {
    const next = selected.includes(ma)
      ? selected.filter((item) => item !== ma)
      : [...selected, ma];
    onChange(next);
  };

  return (
    <Field id="field-khuMa" label="Khu phục vụ" required full>
      {khuList.length === 0 ? (
        <p className="text-label-sm text-error">
          Chưa có khu.{" "}
          <Link className="underline" to="/hotel/khu-tang">
            Tạo khu trước
          </Link>
          .
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {khuList.map((item) => (
            <label key={item.khu_ma} className={cardOptionClass}>
              <input
                type="checkbox"
                name="khuMa"
                value={item.khu_ma}
                className="h-4 w-4 shrink-0 accent-primary"
                checked={selected.includes(item.khu_ma)}
                onChange={() => toggle(item.khu_ma)}
              />
              <span className="min-w-0">
                <span className="block truncate text-body-sm text-on-surface">
                  {item.khu_ten}
                </span>
                <span className="block font-mono text-label-sm text-outline">
                  {item.khu_ma}
                </span>
              </span>
            </label>
          ))}
        </div>
      )}
    </Field>
  );
};

export default DichVuKSKhuPicker;
