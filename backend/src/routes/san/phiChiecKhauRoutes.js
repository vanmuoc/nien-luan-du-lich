const express = require('express');
const router = express.Router();
const phiChiecKhauController = require('../../controllers/san/phiChiecKhauController');
console.log("=== KIỂM TRA CONTROLLER ===", phiChiecKhauController);
// Dòng 5: Phải gọi đúng tên hàm là getTableData
router.get('/', phiChiecKhauController.getTableData); 

router.post('/', phiChiecKhauController.updateFee);
router.post('/category', phiChiecKhauController.createCategory);
router.put('/category/:id', phiChiecKhauController.updateCategory);
router.delete('/category/:id', phiChiecKhauController.deleteCategory);

module.exports = router;