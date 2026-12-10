import axiosClient from "../../config/axiosClient";

const giaPhongService = {
  getCauHinhGia: (phongMa) =>
    axiosClient.get('/gia-phong/cau-hinh', { params: { phongMa } }),

  // ✅ FIX #1: Đổi sang POST body (khớp controller mới)
  saveGiaMacDinh: (phongMa, dataArray, ngayBatDau) =>
    axiosClient.post('/gia-phong/mac-dinh', { phongMa, dataArray, ngayBatDau }),

  saveDotGia: (phongMa, data) =>
    axiosClient.post('/gia-phong/dot-gia', { phongMa, data }),

  deleteDotGia: (phongMa, tenDot) =>
    axiosClient.delete('/gia-phong/dot-gia', { params: { phongMa, tenDot } }),

  getGiaPhongTheoNgay: (phongMa, startDate, endDate) =>
    axiosClient.get('/gia-phong', { params: { phongMa, startDate, endDate } }),
};

export default giaPhongService;