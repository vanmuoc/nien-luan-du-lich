import axiosClient from "../../config/axiosClient";

const phiChiecKhauService = {
  getTableData: (stmdtl_ma) => axiosClient.get(`/phi-chiec-khau?stmdtl_ma=${stmdtl_ma}`),
  updateFee: (data) => axiosClient.post(`/phi-chiec-khau`, data),
  
  createCategory: (data) => axiosClient.post(`/phi-chiec-khau/category`, data),
  updateCategory: (id, data) => axiosClient.put(`/phi-chiec-khau/category/${id}`, data),
  deleteCategory: (id) => axiosClient.delete(`/phi-chiec-khau/category/${id}`),
};
export default phiChiecKhauService;