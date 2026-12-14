// src/utils/kienNghi.js
/** Nhãn + màu trạng thái kiến nghị dùng chung cho hai actor. */
export const KIEN_NGHI_STATUS = [
  { value: 'TTKN01', label: 'Chờ xử lý' },
  { value: 'TTKN02', label: 'Đang xử lý' },
  { value: 'TTKN03', label: 'Đã trả lời' },
  { value: 'TTKN04', label: 'Đã đóng' },
];

/** Lọc danh sách: tất cả + 4 trạng thái. */
export const KIEN_NGHI_FILTERS = [
  { value: 'all', label: 'Tất cả' },
  ...KIEN_NGHI_STATUS,
];

export const trangThaiLabel = (ma) =>
  KIEN_NGHI_STATUS.find((item) => item.value === ma)?.label || 'Không xác định';

/** Màu nền nhạt theo trạng thái (dùng token của theme). */
export const trangThaiClass = (ma) => {
  if (ma === 'TTKN02') return 'bg-primary-container/20 text-primary';
  if (ma === 'TTKN03') return 'bg-tertiary-fixed/60 text-tertiary-container';
  if (ma === 'TTKN04') return 'bg-outline-variant/40 text-outline';
  return 'bg-surface-container text-on-surface-variant';
};

/** Ngày giờ hiển thị kiểu Việt Nam. */
export const formatDateTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/** Nhãn người gửi trong hội thoại. */
export const nguoiGuiLabel = (message, role) => {
  if (message.kntd_nguoigui === role) return 'Bạn';
  if (message.kntd_nguoigui === 'admin') return message.nguoi_gui_ten || 'Quản trị sàn';
  return message.nguoi_gui_ten || 'Khách sạn';
};
