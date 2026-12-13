// src/components/hotel/dichvuks/DichVuKSGiaPanel.jsx
import { useState } from "react";
import { toApiError } from "../../../config/http";
import {
  dangerActionClass,
  errorBoxClass,
  inputClass,
  subButtonClass,
} from "./dichVuKSFormShared";

const formatMoney = (value) => `${Number(value || 0).toLocaleString("vi-VN")} đ`;

const formatTime = (value) => (value ? String(value).replace("T", " ").slice(0, 16) : "Bây giờ");

/** Bảng giá theo thời điểm của dịch vụ đã lưu (mốc mới nhất trước). */
const DichVuKSGiaPanel = ({ prices, loading, error, onAdd, onRemove, onRetry }) => {
  const [gia, setGia] = useState("");
  const [thoidiem, setThoidiem] = useState("");
  const [busyId, setBusyId] = useState("");
  const [localError, setLocalError] = useState("");

  const handleAdd = async () => {
    if (gia === "" || Number(gia) < 0) {
      setLocalError("Vui lòng nhập giá không âm.");
      return;
    }
    setLocalError("");
    setBusyId("add");
    try {
      await onAdd({ gdv_gia: Number(gia), gdv_thoidiem: thoidiem || "" });
      setGia("");
      setThoidiem("");
    } catch (err) {
      setLocalError(toApiError(err).message);
    } finally {
      setBusyId("");
    }
  };

  const handleRemove = async (price) => {
    setBusyId(price.gdv_ma);
    setLocalError("");
    try {
      await onRemove(price);
    } catch (err) {
      setLocalError(toApiError(err).message);
    } finally {
      setBusyId("");
    }
  };

  return (
    <section className="space-y-3 rounded-xl border border-outline-variant/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-label-md font-label-md font-semibold text-on-surface">
          Bảng giá ({prices.length})
        </h3>
        {onRetry && (
          <button type="button" className={subButtonClass} onClick={onRetry}>
            Tải lại
          </button>
        )}
      </div>

      {(error || localError) && (
        <p className={errorBoxClass}>{localError || error}</p>
      )}

      {loading ? (
        <p className="py-2 text-center text-label-sm text-outline">Đang tải giá...</p>
      ) : prices.length === 0 ? (
        <p className="py-2 text-label-sm text-outline">Chưa có mốc giá nào.</p>
      ) : (
        <ul className="divide-y divide-outline-variant/40">
          {prices.map((price) => (
            <li key={price.gdv_ma} className="flex items-center justify-between gap-2 py-2">
              <span className="min-w-0">
                <span className="block font-semibold text-on-surface">
                  {formatMoney(price.gdv_gia)}
                </span>
                <span className="block text-label-sm text-outline">
                  {formatTime(price.gdv_thoidiem)}
                </span>
              </span>
              <button
                type="button"
                className={dangerActionClass}
                disabled={busyId === price.gdv_ma}
                onClick={() => handleRemove(price)}
              >
                Xóa
              </button>
            </li>
          ))}
        </ul>
      )}

      <div
        className="grid grid-cols-1 gap-2 border-t border-outline-variant/60 pt-3 sm:grid-cols-2"
      >
        <input
          type="number"
          min="0"
          step="1000"
          className={inputClass}
          placeholder="Giá (đồng)"
          value={gia}
          onChange={(event) => setGia(event.target.value)}
        />
        <input
          type="datetime-local"
          className={inputClass}
          value={thoidiem}
          onChange={(event) => setThoidiem(event.target.value)}
        />
        <button
          type="button"
          className={`${subButtonClass} sm:col-span-2`}
          disabled={busyId === "add"}
          onClick={handleAdd}
        >
          {busyId === "add" ? "Đang lưu..." : "Thêm mốc giá"}
        </button>
      </div>
    </section>
  );
};

export default DichVuKSGiaPanel;
