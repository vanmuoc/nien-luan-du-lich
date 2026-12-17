import CrudDrawer from "../common/Crud/CrudDrawer";

const inputClass =
  "w-full min-h-11 px-3 py-2 border border-outline-variant rounded-lg bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container";

/** Form thêm/sửa Tỉnh hoặc Xã — chỉ nhận props, không gọi API (FE-CP-01). */
const TinhXaFormDrawer = ({
  isOpen,
  onClose,
  type,
  isEditing,
  formData = {},
  tinhName = "",
  onChange,
  onSubmit,
  error = "",
  submitting = false,
}) => {
  const isTinh = type === "TINH";
  const title = isTinh ? (isEditing ? "Sửa Tỉnh" : "Thêm Tỉnh") : isEditing ? "Sửa Xã" : "Thêm Xã";
  const description = isEditing
    ? `Đang sửa mã: ${isTinh ? formData.TH_Ma : formData.XA_Ma}`
    : "Nhập thông tin bên dưới";

  return (
    <CrudDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      description={description}
      onSubmit={onSubmit}
      isEditing={isEditing}
      error={error}
      submitting={submitting}
      size={isTinh ? "md" : "xl"}
    >
      {isTinh ? (
        <>
          {isEditing && (
            <div className="space-y-1.5">
              <label className="block font-bold" htmlFor="tinh-ma">
                Mã Tỉnh
              </label>
              <input id="tinh-ma" className={`${inputClass} bg-gray-100`} value={formData.TH_Ma || ""} disabled />
            </div>
          )}
          <div className="space-y-1.5">
            <label className="block font-bold" htmlFor="tinh-ten">
              Tên Tỉnh *
            </label>
            <input
              id="tinh-ten"
              className={inputClass}
              name="TH_Ten"
              required
              value={formData.TH_Ten || ""}
              onChange={onChange}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block font-bold" htmlFor="tinh-gps">
              GPS
            </label>
            <input
              id="tinh-gps"
              className={inputClass}
              name="TH_GPS"
              value={formData.TH_GPS || ""}
              onChange={onChange}
            />
          </div>
        </>
      ) : (
        <>
          {isEditing && (
            <div className="space-y-1.5">
              <label className="block font-bold" htmlFor="xa-ma">
                Mã Xã
              </label>
              <input id="xa-ma" className={`${inputClass} bg-gray-100`} value={formData.XA_Ma || ""} disabled />
            </div>
          )}
          <div className="space-y-1.5">
            <label className="block font-bold" htmlFor="xa-tinh">
              Thuộc Tỉnh
            </label>
            <input id="xa-tinh" className={`${inputClass} bg-gray-100`} value={tinhName} disabled />
          </div>
          <div className="space-y-1.5">
            <label className="block font-bold" htmlFor="xa-ten">
              Tên Xã *
            </label>
            <input
              id="xa-ten"
              className={inputClass}
              name="XA_Ten"
              required
              value={formData.XA_Ten || ""}
              onChange={onChange}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block font-bold" htmlFor="xa-gps">
              GPS
            </label>
            <input
              id="xa-gps"
              className={inputClass}
              name="Xa_GPS"
              value={formData.Xa_GPS || ""}
              onChange={onChange}
            />
          </div>
        </>
      )}
    </CrudDrawer>
  );
};

export default TinhXaFormDrawer;
