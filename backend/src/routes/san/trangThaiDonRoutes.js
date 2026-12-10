const express = require('express');
const router = express.Router();
const TrangThaiDonController = require('../../controllers/san/trangThaiDonController');

router.get('/', TrangThaiDonController.getAll);
router.post('/', TrangThaiDonController.create);
router.put('/:id', TrangThaiDonController.update);
router.delete('/:id', TrangThaiDonController.delete);

module.exports = router;