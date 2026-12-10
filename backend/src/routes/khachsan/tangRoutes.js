const express = require('express');
const router = express.Router();
const Controller = require('../../controllers/khachsan/tangController');

router.get('/', Controller.getAll);
router.post('/', Controller.create);
router.post('/bulk', Controller.createBulk); // THÊM ROUTE NÀY (Đặt trước /:id để không bị nhầm)
router.put('/:id/order', Controller.updateOrder); // ✅ Thêm route này

router.put('/:id', Controller.update);
router.delete('/:id', Controller.delete);

module.exports = router;