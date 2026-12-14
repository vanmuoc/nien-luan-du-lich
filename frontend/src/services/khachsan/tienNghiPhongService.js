// src/services/khachsan/tienNghiPhongService.js
import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

/** Tiện nghi gắn với phòng của khách sạn đang đăng nhập (BE-AUTH-10). */
export const tienNghiPhongService = {
  getByPhong: (phongMa) =>
    axiosClient.get('/tien-nghi-phong', { params: { phongMa } }).then(unwrap),

  addImage: (formData) => axiosClient.post('/tien-nghi-phong', formData).then(unwrap),

  /** Thêm nhiều tiện nghi cùng lúc (ảnh đã upload qua `/phong/upload-image`). */
  addMany: (data) => axiosClient.post('/tien-nghi-phong/bulk', data).then(unwrap),

  /** Thêm nhiều tiện nghi cho nhiều phòng đã chọn — một transaction (UC-KS-PHONG-02). */
  bulkAddRooms: (data) =>
    axiosClient.post('/tien-nghi-phong/bulk-rooms', data).then(unwrap),

  /** Đếm số phòng đã có từng tiện nghi (nhãn "x/N phòng"). */
  getSummaryByRooms: (phongMas) =>
    axiosClient
      .get('/tien-nghi-phong/summary', { params: { phongMas: phongMas.join(',') } })
      .then(unwrap),

  removeTienNghi: (phongMa, tnMa) =>
    axiosClient.delete('/tien-nghi-phong', { params: { phongMa, tnMa } }),

  updateAmenityOrder: (data) =>
    axiosClient.put('/tien-nghi-phong/order-amenity', data).then(unwrap),

  updateImageOrder: (data) =>
    axiosClient.put('/tien-nghi-phong/order-image', data).then(unwrap),
};
