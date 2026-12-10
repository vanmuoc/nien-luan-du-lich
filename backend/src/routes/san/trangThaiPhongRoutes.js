const express = require('express');
const router = express.Router();
const TrangThaiPhongController = require('../../controllers/san/trangThaiPhongController');

router.get('/', TrangThaiPhongController.getAll);
router.post('/', TrangThaiPhongController.create);
router.put('/:id', TrangThaiPhongController.update);
router.delete('/:id', TrangThaiPhongController.delete);

module.exports = router;