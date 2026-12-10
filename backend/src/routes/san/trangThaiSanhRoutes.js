const express = require('express');
const router = express.Router();
const TrangThaiSanhController = require('../../controllers/san/trangThaiSanhController');

router.get('/', TrangThaiSanhController.getAll);
router.post('/', TrangThaiSanhController.create);
router.put('/:id', TrangThaiSanhController.update);
router.delete('/:id', TrangThaiSanhController.delete);

module.exports = router;