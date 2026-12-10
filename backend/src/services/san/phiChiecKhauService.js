// src/services/san/phiChiecKhauService.js
const PhiChiecKhauModel = require('../../models/san/phiChiecKhauModel');
const NganhDichVuModel = require('../../models/san/nganhDichVuModel');
const { AppError } = require('../../shared/errors/AppError');

/** Chặn giá trị vô lý mà DB không có CHECK. */
function assertPercent(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > 100) {
    throw AppError.validation([
      { field: 'pcks_phantram', message: 'Phần trăm chiết khấu phải trong khoảng 0–100' },
    ]);
  }
  return Number(number.toFixed(2));
}

const PhiChiecKhauService = {
  /** Bảng cây ngành hàng kèm phí gần nhất của sàn đang đăng nhập. */
  getTable: async (stmdtlMa) => NganhDichVuModel.getTreeBySan(stmdtlMa),

  setFee: async (stmdtlMa, ndvMa, phantram) => {
    const category = await NganhDichVuModel.getById(ndvMa);
    if (!category) throw AppError.notFound('Không tìm thấy ngành dịch vụ');

    const value = assertPercent(phantram);
    return PhiChiecKhauModel.insertFee({ ndv_ma: ndvMa, stmdtl_ma: stmdtlMa, pcks_phantram: value });
  },

  getLatestFee: async (ndvMa, stmdtlMa) => PhiChiecKhauModel.getLatestFee(ndvMa, stmdtlMa),
};

module.exports = PhiChiecKhauService;
