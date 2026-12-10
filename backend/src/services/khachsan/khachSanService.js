const KhachSanModel = require('../../models/khachsan/khachSanModel');

const KhachSanService = {
  getAllForAdmin: async () => {
    return await KhachSanModel.getAllForAdmin();
  }
};

module.exports = KhachSanService;