// src/components/hotel/dichvuks/DichVuKSHinhAnhPanel.jsx
import { useState } from "react";
import ImageThumb from "../../common/ImageThumb";
import { toApiError } from "../../../config/http";
import {
  dangerActionClass,
  errorBoxClass,
  fileInputClass,
  inputClass,
  mainBadgeClass,
  subButtonClass,
  textActionClass,
} from "./dichVuKSFormShared";

/** Quản lý ảnh của dịch vụ đã lưu (ảnh chính duy nhất). */
const DichVuKSHinhAnhPanel = ({ images, name = "", loading, error, onAdd, onSetMain, onRemove, onRetry }) => {
  const [file, setFile] = useState(null);
  const [mota, setMota] = useState("");
  const [busyId, setBusyId] = useState("");
  const [localError, setLocalError] = useState("");

  const handleAdd = async () => {
    if (!file) {
      setLocalError("Vui lòng chọn ảnh trước khi thêm.");
      return;
    }
    setLocalError("");
    setBusyId("add");
    try {
      const body = new FormData();
      body.append("hinhAnhFile", file);
      body.append("dvksha_mota", mota);
      body.append("dvksha_sothutu", String(images.length));
      body.append("dvksha_anhchinh", images.length === 0 ? "true" : "false");
      await onAdd(body);
      setFile(null);
      setMota("");
    } catch (err) {
      setLocalError(toApiError(err).message);
    } finally {
      setBusyId("");
    }
  };

  const run = async (id, action) => {
    setBusyId(id);
    setLocalError("");
    try {
      await action();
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
          Hình ảnh ({images.length})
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

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {loading ? (
          <p className="col-span-full py-4 text-center text-label-sm text-outline">
            Đang tải ảnh...
          </p>
        ) : images.length === 0 ? (
          <p className="col-span-full py-2 text-label-sm text-outline">Chưa có ảnh nào.</p>
        ) : (
          images.map((image) => (
            <div
              key={image.dvksha_ma}
              className="overflow-hidden rounded-lg border border-outline-variant/60"
            >
              <div className="relative h-24 w-full bg-surface-container-low">
                <ImageThumb
                  src={image.dvksha_link}
                  name={image.dvksha_mota || name}
                  alt={image.dvksha_mota || "Ảnh dịch vụ"}
                  className="h-full w-full"
                  imgClassName="object-cover"
                  textClassName="text-lg"
                />
                {image.dvksha_anhchinh && <span className={mainBadgeClass}>Chính</span>}
              </div>
              <div className="flex items-center justify-between gap-1 p-1">
                <button
                  type="button"
                  className={textActionClass}
                  disabled={image.dvksha_anhchinh || busyId === image.dvksha_ma}
                  onClick={() => run(image.dvksha_ma, () => onSetMain(image))}
                >
                  Đặt chính
                </button>
                <button
                  type="button"
                  className={dangerActionClass}
                  disabled={busyId === image.dvksha_ma}
                  onClick={() => run(image.dvksha_ma, () => onRemove(image))}
                >
                  Xóa
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="space-y-2 border-t border-outline-variant/60 pt-3">
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className={fileInputClass}
          onChange={(event) => setFile(event.target.files?.[0] || null)}
        />
        <input
          className={inputClass}
          placeholder="Mô tả ảnh (không bắt buộc)"
          value={mota}
          onChange={(event) => setMota(event.target.value)}
        />
        <button
          type="button"
          className={`${subButtonClass} w-full`}
          disabled={busyId === "add"}
          onClick={handleAdd}
        >
          {busyId === "add" ? "Đang tải ảnh..." : "Thêm ảnh"}
        </button>
      </div>
    </section>
  );
};

export default DichVuKSHinhAnhPanel;
