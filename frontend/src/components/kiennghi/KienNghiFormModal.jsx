// src/components/kiennghi/KienNghiFormModal.jsx
import { useState } from 'react';
import CrudDrawer from '../common/Crud/CrudDrawer';
import AttachmentMultiInput from '../thongbao/AttachmentMultiInput';

const EMPTY_FORM = { tieude: '', noidung: '' };
const IMAGE_MAX = 5 * 1024 * 1024;
const DOCUMENT_MAX = 10 * 1024 * 1024;

/**
 * Form gửi mới / sửa kiến nghị (dùng chung hai actor).
 *
 * @param {boolean} props.isOpen
 * @param {()=>void} props.onClose
 * @param {(payload:{tieude:string,noidung:string,images:File[],documents:File[]})=>void} props.onSubmit
 * @param {{kn_tieude?:string, noidung?:string}|null} [props.initial]
 * @param {boolean} [props.submitting]
 * @param {string} [props.error]
 * @param {'create'|'edit'} [props.mode]
 */
const KienNghiFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  initial = null,
  submitting = false,
  error = '',
  mode = 'create',
}) => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [images, setImages] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [localError, setLocalError] = useState('');
  const [wasOpen, setWasOpen] = useState(false);

  // Mở form ⇒ nạp lại dữ liệu ban đầu (điều chỉnh state khi props đổi,
  // không dùng effect để tránh render lặp).
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setForm({
        tieude: initial?.kn_tieude || '',
        noidung: initial?.noidung || '',
      });
      setImages([]);
      setDocuments([]);
      setLocalError('');
    }
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (event) => {
    event?.preventDefault?.();
    const tieude = form.tieude.trim();
    const noidung = form.noidung.trim();

    if (tieude.length < 5 || tieude.length > 200) {
      setLocalError('Tiêu đề phải có từ 5 đến 200 ký tự.');
      return;
    }
    if (noidung.length < 10 || noidung.length > 5000) {
      setLocalError('Nội dung phải có từ 10 đến 5000 ký tự.');
      return;
    }

    setLocalError('');
    onSubmit({ tieude, noidung, images, documents });
  };

  const isEdit = mode === 'edit';

  return (
    <CrudDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Sửa kiến nghị' : 'Gửi kiến nghị'}
      description={
        isEdit
          ? 'Chỉ sửa được khi quản trị sàn chưa phản hồi; chọn tệp mới sẽ thay toàn bộ tệp cũ.'
          : 'Quản trị sàn nhận được kiến nghị kèm ảnh và tệp đính kèm.'
      }
      onSubmit={handleSubmit}
      error={localError || error}
      submitting={submitting}
      submitLabel={isEdit ? 'Lưu thay đổi' : 'Gửi kiến nghị'}
    >
      <div className="w-full min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-1">
          <label htmlFor="kn_tieude" className="text-label-md font-label-md text-on-surface">
            Tiêu đề <span className="text-error">*</span>
          </label>
          <span className="text-label-sm text-outline">{form.tieude.length}/200</span>
        </div>
        <input
          id="kn_tieude"
          name="tieude"
          type="text"
          value={form.tieude}
          onChange={handleChange}
          maxLength={200}
          placeholder="Ví dụ: Đề nghị cập nhật ảnh phòng Superior"
          className="min-h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md focus:outline-none focus:ring-2 focus:ring-primary-container"
        />
      </div>

      <div className="w-full min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-1">
          <label htmlFor="kn_noidung" className="text-label-md font-label-md text-on-surface">
            Nội dung <span className="text-error">*</span>
          </label>
          <span className="text-label-sm text-outline">{form.noidung.length}/5000</span>
        </div>
        <textarea
          id="kn_noidung"
          name="noidung"
          rows={6}
          value={form.noidung}
          onChange={handleChange}
          maxLength={5000}
          placeholder="Mô tả chi tiết vấn đề hoặc đề xuất..."
          className="w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md focus:outline-none focus:ring-2 focus:ring-primary-container"
        />
      </div>

      <AttachmentMultiInput
        label="Hình ảnh"
        hint="JPG, PNG hoặc WEBP; tối đa 5 ảnh, mỗi ảnh không quá 5MB."
        accept="image/jpeg,image/png,image/webp"
        files={images}
        onChange={setImages}
        max={5}
        maxSize={IMAGE_MAX}
      />

      <AttachmentMultiInput
        label="Tệp đính kèm"
        hint="PDF, DOCX hoặc XLSX; tối đa 5 tệp, mỗi tệp không quá 10MB."
        accept=".pdf,.docx,.xlsx"
        files={documents}
        onChange={setDocuments}
        max={5}
        maxSize={DOCUMENT_MAX}
        allowedExt={/^\.(pdf|docx|xlsx)$/i}
      />
    </CrudDrawer>
  );
};

export default KienNghiFormModal;
