const express = require('express');
const router = express.Router();
const Controller = require('../../controllers/san/loaiPhongController');

// Routes Tiện Nghi
router.get('/', Controller.getAllLoaiPhong);
router.post('/', Controller.createLoaiPhong);
router.put('/:id', Controller.updateLoaiPhong);
router.delete('/:id', Controller.deleteLoaiPhong);

module.exports = router;