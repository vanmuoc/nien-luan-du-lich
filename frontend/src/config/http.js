// src/config/http.js
// Hợp đồng dữ liệu FE ↔ BE (§6.6).

/** Bóc vỏ `{ data, message }` → payload sạch (FE-DATA-01, FE-SV-03). */
export const unwrap = (response) => response?.data?.data ?? response?.data;

/**
 * Bóc vỏ danh sách phân trang `{ data, meta }` (FE-PAG-03).
 * Luôn trả mảng + meta hợp lệ để page không phải kiểm tra null.
 */
export const unwrapPage = (response) => {
  const body = response?.data ?? {};
  const meta = body.meta ?? {};
  return {
    data: Array.isArray(body.data) ? body.data : [],
    meta: {
      page: meta.page ?? 1,
      pageSize: meta.pageSize ?? 20,
      total: meta.total ?? 0,
      totalPages: meta.totalPages ?? 0,
    },
  };
};

/** Lỗi dùng chung cho page/hook (FE-DATA-03). */
export const toApiError = (error) => ({
  status: error?.response?.status ?? 0,
  code: error?.response?.data?.code ?? 'NETWORK_ERROR',
  message: error?.response?.data?.message ?? 'Không kết nối được máy chủ',
  errors: error?.response?.data?.errors ?? [],
});
