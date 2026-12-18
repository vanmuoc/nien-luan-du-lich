// src/components/letan/FormKhach.jsx
import {
  DIACHI_TOI_DA,
  DS_GIOI_TINH,
  DS_LOAI_GIAY_TO,
  GIAYTO_TOI_DA,
  HOTEN_TOI_DA,
  QUOCTICH_TOI_DA,
} from '../../utils/leTan';

/**
 * Biểu mẫu **một khách lưu trú** của suất (UC-KS-CHECKIN-01 §6.4, CI-21).
 *
 * - Chỉ nhận props, không gọi API, không giữ state (FE-CP-01); trang/hook cha giữ dữ liệu.
 * - Dùng chung cho hộp thoại **nhận phòng** (`HopThoaiCheckin`) và hộp thoại **sửa khách**
 *   của đơn đang ở (`HopThoaiSuaKhach`) để hai nơi không lệch trường/ràng buộc.
 * - `loi` là lỗi **định dạng** theo trường do trang/hook truyền vào (`CI-27`); component
 *   chỉ hiện viền đỏ + câu báo dưới ô, không tự kiểm, không tự sửa dữ liệu.
 * - Lưới 2 cột trên mobile, 3 cột từ `sm`; mọi ô co giãn, không đặt trần px (FE-RSP-01..18).
 *
 * @param {{
 *   khach: object,
 *   index: number,
 *   onChange: (field: string, value: string) => void,
 *   onXoa?: () => void,
 *   coTheXoa?: boolean,
 *   idPrefix: string,
 *   disabled?: boolean,
 *   loi?: Record<string, string>,
 * }} props
 */

const NHAN = 'mb-1 block text-xs font-medium text-on-surface-variant';
const O_NHAP =
  'min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-60 sm:min-h-9';
const O_NHAP_LOI =
  'min-h-11 w-full min-w-0 rounded-lg border border-error bg-error-container/20 px-3 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-error disabled:opacity-60 sm:min-h-9';
const LOI_O = 'mt-1 block text-[11px] font-medium text-error';

const FormKhach = ({
  khach = {},
  index = 0,
  onChange,
  onXoa,
  coTheXoa = false,
  idPrefix,
  disabled = false,
  loi = {},
}) => {
  const id = (field) => `${idPrefix}-khach-${index}-${field}`;
  const lopO = (field) => (loi[field] ? O_NHAP_LOI : O_NHAP);

  return (
    <div className="rounded-lg border border-outline-variant/60 bg-surface-container-low/60 p-2.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-on-surface">Khách {index + 1}</p>
        {coTheXoa && (
          <button
            type="button"
            onClick={onXoa}
            disabled={disabled}
            aria-label={`Xoá khách ${index + 1}`}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-error/40 px-2 text-[11px] font-semibold text-error hover:bg-error-container disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[16px]">person_remove</span>
            Xoá
          </button>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <div className="min-w-0 sm:col-span-2 lg:col-span-1">
          <label htmlFor={id('hoten')} className={NHAN}>
            Họ tên *
          </label>
          <input
            id={id('hoten')}
            type="text"
            value={khach.hoTen ?? ''}
            onChange={(event) => onChange?.('hoTen', event.target.value)}
            maxLength={HOTEN_TOI_DA}
            disabled={disabled}
            placeholder="Nguyễn Văn A"
            className={O_NHAP}
          />
        </div>

        <div className="min-w-0">
          <label htmlFor={id('loaigiayto')} className={NHAN}>
            Loại giấy tờ *
          </label>
          <select
            id={id('loaigiayto')}
            value={khach.loaiGiayTo ?? 'CCCD'}
            onChange={(event) => onChange?.('loaiGiayTo', event.target.value)}
            disabled={disabled}
            className={O_NHAP}
          >
            {DS_LOAI_GIAY_TO.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor={id('sogiayto')} className={NHAN}>
            Số giấy tờ *
          </label>
          <input
            id={id('sogiayto')}
            type="text"
            value={khach.soGiayTo ?? ''}
            onChange={(event) => onChange?.('soGiayTo', event.target.value)}
            maxLength={GIAYTO_TOI_DA}
            disabled={disabled}
            placeholder="079123456789"
            aria-invalid={loi.soGiayTo ? 'true' : undefined}
            aria-describedby={loi.soGiayTo ? id('sogiayto-loi') : undefined}
            className={lopO('soGiayTo')}
          />
          {loi.soGiayTo && (
            <span id={id('sogiayto-loi')} className={LOI_O}>
              {loi.soGiayTo}
            </span>
          )}
        </div>

        <div className="min-w-0">
          <label htmlFor={id('ngaysinh')} className={NHAN}>
            Ngày sinh *
          </label>
          <input
            id={id('ngaysinh')}
            type="date"
            value={khach.ngaySinh ?? ''}
            onChange={(event) => onChange?.('ngaySinh', event.target.value)}
            disabled={disabled}
            aria-invalid={loi.ngaySinh ? 'true' : undefined}
            aria-describedby={loi.ngaySinh ? id('ngaysinh-loi') : undefined}
            className={lopO('ngaySinh')}
          />
          {loi.ngaySinh && (
            <span id={id('ngaysinh-loi')} className={LOI_O}>
              {loi.ngaySinh}
            </span>
          )}
        </div>

        <div className="min-w-0">
          <label htmlFor={id('gioitinh')} className={NHAN}>
            Giới tính *
          </label>
          <select
            id={id('gioitinh')}
            value={khach.gioiTinh ?? 'NAM'}
            onChange={(event) => onChange?.('gioiTinh', event.target.value)}
            disabled={disabled}
            className={O_NHAP}
          >
            {DS_GIOI_TINH.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor={id('quoctich')} className={NHAN}>
            Quốc tịch *
          </label>
          <input
            id={id('quoctich')}
            type="text"
            value={khach.quocTich ?? ''}
            onChange={(event) => onChange?.('quocTich', event.target.value)}
            maxLength={QUOCTICH_TOI_DA}
            disabled={disabled}
            className={O_NHAP}
          />
        </div>

        <div className="min-w-0 sm:col-span-2 lg:col-span-1">
          <label htmlFor={id('quequan')} className={NHAN}>
            Quê quán *
          </label>
          <input
            id={id('quequan')}
            type="text"
            value={khach.queQuan ?? ''}
            onChange={(event) => onChange?.('queQuan', event.target.value)}
            maxLength={DIACHI_TOI_DA}
            disabled={disabled}
            placeholder="Xã/phường, tỉnh/thành"
            className={O_NHAP}
          />
        </div>

        <div className="min-w-0 sm:col-span-2 lg:col-span-2">
          <label htmlFor={id('thuongtru')} className={NHAN}>
            Thường trú *
          </label>
          <input
            id={id('thuongtru')}
            type="text"
            value={khach.thuongTru ?? ''}
            onChange={(event) => onChange?.('thuongTru', event.target.value)}
            maxLength={DIACHI_TOI_DA}
            disabled={disabled}
            placeholder="Số nhà, đường, xã/phường, tỉnh/thành"
            className={O_NHAP}
          />
        </div>
      </div>
    </div>
  );
};

export default FormKhach;
