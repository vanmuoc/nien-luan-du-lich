const express = require('express');
const router = express.Router();
const Controller = require('../../controllers/khachsan/khachSanController');

router.get('/all', Controller.getAllForAdmin);

module.exports = router;