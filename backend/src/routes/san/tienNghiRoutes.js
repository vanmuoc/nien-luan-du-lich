// backend/src/routes/san/tienNghiRoutes.js
const express = require('express');
const router = express.Router();
const Controller = require('../../controllers/san/tienNghiController');

// Routes Tiện Nghi
router.get('/', Controller.getAllTienNghi);
router.post('/', Controller.createTienNghi);
router.put('/:id', Controller.updateTienNghi);
router.delete('/:id', Controller.deleteTienNghi);

module.exports = router;