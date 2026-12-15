// src/components/hotel/dichvuks/DichVuKSHinhAnhPanel.jsx
import { useEffect, useRef, useState } from "react";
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

// BE-UP-02: cùng giới hạn với backend để báo lỗi sớm ở client.
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

/**
 * Quản lý ảnh của dịch vụ đã lưu (nhiều ảnh, một ảnh chính).
 *
 * - Chọn được **nhiều tệp một lần** rồi bấm một nút: ảnh tải lên lần lượt (API nhận 1 tệp/
 *   request), có đếm tiến độ `2/5`; ảnh đầu tiên của dịch vụ chưa có ảnh tự thành ảnh chính.
 * - Mọi khung xem trước dùng `object-contain` trong khung 4:3 cố định để thấy **đúng tỉ lệ**
 *   ảnh, không bị cắt mép (FE-RSP).
 * - Component chỉ nhận props, không gọi API trực tiếp (FE-AR-01..03).
 */
const DichVuKSHinhAnhPanel = ({
  images,
  name = "",
  loading,
  error,
  onAdd,
  onSetMain,
  onRemove,
  onRetry,
}) => {
  const [choThem, setChoThem] = useState([]);
  const [mota, setMota] = useState("");
  const [busyId, setBusyId] = useState("");
  const [tienDo, setTienDo] = useState({ done: 0, total: 0 });
  const [localError, setLocalError] = useState("");
  const choThemRef = useRef(choThem);

  useEffect(() => {
    choThemRef.current = choThem;
  }, [choThem]);

  // Thu hồi URL xem trước khi rời drawer để không rò rỉ bộ nhớ.
  useEffect(
    () => () => choThemRef.current.forEach((item) => URL.revokeObjectURL(item.url)),
    []
  );

  const chonTep = (event) => {
    const files = Array.from(event.target.files || []);
    // Cho phép chọn lại đúng tệp vừa bỏ.
    event.target.value = "";
    if (!files.length) return;

    const hopLe = files.filter(
      (file) => ALLOWED.includes(file.type) && file.size <= MAX_BYTES
    );
    const boQua = files.length - hopLe.length;
    const items = hopLe.map((file) => ({
      key: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      file,
      url: URL.createObjectURL(file),
    }));

    setChoThem((cu) => [...cu, ...items]);
    setLocalError(
      boQua ? `Bỏ qua ${boQua} tệp: chỉ nhận JPG/PNG/WEBP tối đa 5MB.` : ""
    );
  };

  const boTep = (key) => {
    setChoThem((cu) => {
      const target = cu.find((item) => item.key === key);
      if (target) URL.revokeObjectURL(target.url);
      return cu.filter((item) => item.key !== key);
    });
  };

  const handleAdd = async () => {
    if (!choThem.length) {
      setLocalError("Vui lòng chọn ảnh trước khi thêm.");
      return;
    }
    setLocalError("");
    setBusyId("add");
    const tong = choThem.length;
    setTienDo({ done: 0, total: tong });

    const loi = [];
    for (let index = 0; index < tong; index += 1) {
      const body = new FormData();
      body.append("hinhAnhFile", choThem[index].file);
      body.append("dvksha_mota", mota);
      body.append("dvksha_sothutu", String(images.length + index));
      // Ảnh chính duy nhất: chỉ tải lên khi dịch vụ chưa có ảnh nào.
      body.append(
        "dvksha_anhchinh",
        images.length === 0 && index === 0 ? "true" : "false"
      );
      try {
        await onAdd(body);
      } catch (err) {
        loi.push(toApiError(err).message);
      }
      setTienDo({ done: index + 1, total: tong });
    }

    choThem.forEach((item) => URL.revokeObjectURL(item.url));
    setChoThem([]);
    setMota("");
    setTienDo({ done: 0, total: 0 });
    setBusyId("");
    if (loi.length) {
      setLocalError(`${loi.length}/${tong} ảnh lỗi: ${loi[0]}`);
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

  const dangTai = busyId === "add";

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
              <div className="relative aspect-[4/3] w-full bg-surface-container-low">
                <ImageThumb
                  src={image.dvksha_link}
                  name={image.dvksha_mota || name}
                  alt={image.dvksha_mota || "Ảnh dịch vụ"}
                  className="h-full w-full"
                  imgClassName="object-contain"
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
                  disabled={busyId === image.dvksha_ma || dangTai}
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
        <label className="block space-y-1.5">
          <span className="block text-label-md font-label-md text-on-surface">
            Thêm ảnh (chọn được nhiều tệp)
          </span>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className={fileInputClass}
            onChange={chonTep}
          />
          <span className="block text-label-sm text-outline">
            JPG, PNG hoặc WEBP, tối đa 5MB mỗi ảnh. Ảnh đầu tiên của dịch vụ chưa có ảnh sẽ là
            ảnh chính.
          </span>
        </label>

        {choThem.length > 0 && (
          <div className="space-y-2">
            <p className="text-label-sm font-medium text-on-surface">
              Sẽ thêm {choThem.length} ảnh
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {choThem.map((item) => (
                <figure
                  key={item.key}
                  className="overflow-hidden rounded-lg border border-outline-variant/60"
                >
                  <div className="aspect-[4/3] w-full bg-surface-container-low">
                    <img
                      src={item.url}
                      alt={item.file.name}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <figcaption className="flex items-center justify-between gap-1 p-1">
                    <span
                      className="min-w-0 truncate px-1 text-label-sm text-outline"
                      title={item.file.name}
                    >
                      {item.file.name}
                    </span>
                    <button
                      type="button"
                      className={dangerActionClass}
                      disabled={dangTai}
                      onClick={() => boTep(item.key)}
                    >
                      Bỏ
                    </button>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}

        <input
          className={inputClass}
          placeholder="Mô tả chung cho các ảnh sắp thêm (không bắt buộc)"
          value={mota}
          onChange={(event) => setMota(event.target.value)}
        />

        <button
          type="button"
          className={`${subButtonClass} w-full`}
          disabled={dangTai || choThem.length === 0}
          onClick={handleAdd}
        >
          {dangTai
            ? `Đang tải ${tienDo.done}/${tienDo.total} ảnh...`
            : choThem.length
              ? `Thêm ${choThem.length} ảnh`
              : "Thêm ảnh"}
        </button>
      </div>
    </section>
  );
};

export default DichVuKSHinhAnhPanel;
