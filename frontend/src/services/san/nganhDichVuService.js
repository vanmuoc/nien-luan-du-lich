import axiosClient from "../../config/axiosClient";

const nganhDichVuService = {
  getLeafNodes: () => axiosClient.get('/nganh-dich-vu/leaf'),
};

export default nganhDichVuService;