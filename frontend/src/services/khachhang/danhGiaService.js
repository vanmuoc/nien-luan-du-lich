// src/services/khachhang/danhGiaService.js
import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

/**
 * Bóc vỏ danh sách nhận xét công khai: `{ data, meta }` + điểm trung bình nằm trong `meta`
 * (FE-PAG-03). Trả thêm `tomTat` để page không phải đọc chuỗi `meta` thô.
 */
const docPhanTrang = (response) => {
  const body = response?.data ?? {};
  const meta = body.meta ?? {};
  return {
    data: Array.isArray(body.data) ? body.data : [],
    meta: {
      page: meta.page ?? 1,
      pageSize: meta.pageSize ?? 10,
      total: meta.total ?? 0,
      totalPages: meta.totalPages ?? 0,
    },
    tomTat: {
      diem_trung_binh: meta.diem_trung_binh ?? null,
      diem_dichvu: meta.diem_dichvu ?? null,
      diem_vesinh: meta.diem_vesinh ?? null,
      diem_phucvu: meta.diem_phucvu ?? null,
      so_danh_gia: meta.so_danh_gia ?? 0,
      so_danh_gia_phong: meta.so_danh_gia_phong ?? 0,
      so_danh_gia_dichvu: meta.so_danh_gia_dichvu ?? 0,
      so_danh_gia_vesinh: meta.so_danh_gia_vesinh ?? 0,
      so_danh_gia_phucvu: meta.so_danh_gia_phucvu ?? 0,
    },
  };
};

/**
 * Multipart gửi ảnh của **một** nhận xét đã có (DG-13): field `images` + `mota` dạng JSON
 * mảng theo đúng thứ tự tệp. Không đặt `Content-Type` để axios tự thêm boundary.
 */
const guiAnh = (url, files, mota = []) => {
  const body = new FormData();
  files.forEach((file) => body.append('images', file));
  if (mota.length) body.append('mota', JSON.stringify(mota));
  return axiosClient.post(url, body).then(unwrap);
};

const donCuaToi = (hdksMa) =>
  `/auth/customer/orders/${encodeURIComponent(hdksMa)}/danh-gia`;

/**
 * Đánh giá phòng, dịch vụ, vệ sinh, phục vụ (UC-KH-DANHGIA-01, UC-KH-DANHGIA-02).
 * Mọi hàm trả payload đã bóc vỏ (FE-SV-02); lỗi để `toApiError` xử lý ở hook/page.
 */
export const danhGiaService = {
  /** Trạng thái đánh giá của một đơn của tôi (gồm cả nhận xét đã gửi + ảnh). */
  getCuaDon: (hdksMa) => axiosClient.get(donCuaToi(hdksMa)).then(unwrap),

  /** Gửi nhận xét phòng/dịch vụ: `{ phong: [...], dichVu: [...] }`. */
  gui: (hdksMa, payload) => axiosClient.post(donCuaToi(hdksMa), payload).then(unwrap),

  /** Gửi **một** tiêu chí khách sạn: `{ loai: 'VESINH'|'PHUCVU', sao, noi_dung }`. */
  guiTieuChi: (hdksMa, payload) =>
    axiosClient.post(`${donCuaToi(hdksMa)}/tieu-chi`, payload).then(unwrap),

  /** Gắn ảnh vào nhận xét phòng đã gửi. */
  guiAnhPhong: (hdksMa, phongMa, files, mota) =>
    guiAnh(`${donCuaToi(hdksMa)}/phong/${encodeURIComponent(phongMa)}/hinh-anh`, files, mota),

  /** Gắn ảnh vào nhận xét dịch vụ đã gửi. */
  guiAnhDichVu: (hdksMa, dvksMa, files, mota) =>
    guiAnh(`${donCuaToi(hdksMa)}/dichvu/${encodeURIComponent(dvksMa)}/hinh-anh`, files, mota),

  /** Gắn ảnh vào nhận xét vệ sinh/phục vụ đã gửi (`loai` = `vesinh`/`phucvu`). */
  guiAnhTieuChi: (hdksMa, loai, files, mota) =>
    guiAnh(`${donCuaToi(hdksMa)}/tieu-chi/${encodeURIComponent(String(loai).toLowerCase())}/hinh-anh`, files, mota),

  /** Nhận xét công khai của một phòng (phân trang server). */
  getPhongCongKhai: (phongMa, params) =>
    axiosClient
      .get(`/cong-khai/phong/${encodeURIComponent(phongMa)}/danh-gia`, { params })
      .then(docPhanTrang),

  /** Nhận xét công khai của một khách sạn — 4 loại (phân trang server). */
  getKhachSanCongKhai: (ksMa, params) =>
    axiosClient
      .get(`/cong-khai/khachsan/${encodeURIComponent(ksMa)}/danh-gia`, { params })
      .then(docPhanTrang),
};
