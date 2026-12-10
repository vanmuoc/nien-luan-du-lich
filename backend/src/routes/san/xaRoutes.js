// src/routes/san/xaRoutes.js
const express = require('express');
const XaController = require('../../controllers/san/xaController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
const { validate, validateQuery, validateParam } = require('../../middlewares/validate');
const {
  validateXaId,
  validateXaListQuery,
  validateXaLookupQuery,
  validateXaCreate,
  validateXaUpdate,
} = require('../../validators/san/xaValidator');

const router = express.Router();
const adminOnly = [verifyToken, requireRole('admin')];
const idParam = validateParam('id', validateXaId);

// Danh mục tra cứu: đọc công khai, ghi chỉ admin (BE-AUTH-01)
router.get('/', validateQuery(validateXaListQuery), XaController.getAll);
router.get('/lookup', validateQuery(validateXaLookupQuery), XaController.lookup);
router.get('/:id', idParam, XaController.getById);
router.post('/', ...adminOnly, validate(validateXaCreate), XaController.create);
router.put('/:id', ...adminOnly, idParam, validate(validateXaUpdate), XaController.update);
router.delete('/:id', ...adminOnly, idParam, XaController.delete);

module.exports = router;
