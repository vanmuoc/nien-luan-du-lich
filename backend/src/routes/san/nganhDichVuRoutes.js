const express = require('express');
const router = express.Router();
const Controller = require('../../controllers/san/nganhDichVuController');

router.get('/leaf', Controller.getLeafNodes);

module.exports = router;