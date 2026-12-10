const express = require('express');
const router = express.Router();
const phiChiecKhauController = require('../../controllers/san/phiChiecKhauController');
const { verifyToken, requireRole } = require('../../middlewares/auth');
// Dòng 5: Phải gọi đúng tên hàm là getTableData
router.get('/', verifyToken, requireRole('admin'), phiChiecKhauController.getTableData); 

router.post('/', verifyToken, requireRole('admin'), phiChiecKhauController.updateFee);
router.post('/category', verifyToken, requireRole('admin'), phiChiecKhauController.createCategory);
router.put('/category/:id', verifyToken, requireRole('admin'), phiChiecKhauController.updateCategory);
router.delete('/category/:id', verifyToken, requireRole('admin'), phiChiecKhauController.deleteCategory);

module.exports = router;
