import axiosClient from "../../config/axiosClient";

const khachSanService = {
  getAllForAdmin: () => axiosClient.get('/khachsan/all'),
};

export default khachSanService;