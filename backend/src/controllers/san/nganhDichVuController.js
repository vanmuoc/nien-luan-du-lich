// src/controllers/san/nganhDichVuController.js
const NganhDichVuService = require('../../services/san/nganhDichVuService');
const { ok, created, noContent } = require('../../shared/http/respond');

const NganhDichVuController = {
  getTree: async (req, res, next) => {
    try {
      return ok(res, await NganhDichVuService.getTree(req.auth.id));
    } catch (error) {
      return next(error);
    }
  },

  lookup: async (req, res, next) => {
    try {
      return ok(res, await NganhDichVuService.getLookup());
    } catch (error) {
      return next(error);
    }
  },

  getLeafNodes: async (req, res, next) => {
    try {
      return ok(res, await NganhDichVuService.getLeafNodes());
    } catch (error) {
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      return ok(res, await NganhDichVuService.getById(req.params.id));
    } catch (error) {
      return next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      return created(res, await NganhDichVuService.create(req.body), 'Thêm ngành dịch vụ thành công');
    } catch (error) {
      return next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      return ok(res, await NganhDichVuService.update(req.params.id, req.body), 'Cập nhật ngành dịch vụ thành công');
    } catch (error) {
      return next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await NganhDichVuService.delete(req.params.id);
      return noContent(res);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = NganhDichVuController;
