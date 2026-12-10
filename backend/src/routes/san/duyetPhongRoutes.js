const express = require('express');
const router = express.Router();
const Controller = require('../../controllers/san/duyetPhongController');

router.get('/', Controller.getAll);
router.put('/:id/status', Controller.updateStatus);

module.exports = router;