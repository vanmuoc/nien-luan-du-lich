const express = require('express');
const router = express.Router();
const Controller = require('../../controllers/khachsan/giaPhongController');

router.get('/cau-hinh', Controller.getCauHinhGia);
router.post('/mac-dinh', Controller.saveGiaMacDinh);
router.post('/dot-gia', Controller.saveDotGia);
router.delete('/dot-gia', Controller.deleteDotGia);

module.exports = router;