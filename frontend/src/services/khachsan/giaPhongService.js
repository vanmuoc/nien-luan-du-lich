// frontend/src/services/khachsan/giaPhongService.js
import axiosClient from '../../config/axiosClient';
import { unwrap } from '../../config/http';

export const giaPhongService = {
  getCauHinhGia: (phongMa) =>
    axiosClient.get('/gia-phong/cau-hinh', { params: { phongMa } }).then(unwrap),

  saveGiaMacDinh: (phongMa, dataArray, ngayBatDau) =>
    axiosClient.post('/gia-phong/mac-dinh', { phongMa, dataArray, ngayBatDau }).then(unwrap),

  saveDotGia: (phongMa, data) =>
    axiosClient.post('/gia-phong/dot-gia', { phongMa, data }).then(unwrap),

  deleteDotGia: (phongMa, tenDot) =>
    axiosClient.delete('/gia-phong/dot-gia', { params: { phongMa, tenDot } }).then(unwrap),
};
