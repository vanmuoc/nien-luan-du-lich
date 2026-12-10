const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs'); 
const NganHangController = require('../../controllers/san/nganHangController');
const { verifyToken, requireRole } = require('../../middlewares/auth'); // <-- Đổi thành Controller Ngân Hàng

// 1. TỰ ĐỘNG TẠO THƯ MỤC LƯU LOGO NẾU CHƯA TỒN TẠI
// Lùi 2 cấp từ src/routes về backend/ để vào thư mục public
const uploadDir = path.join(__dirname, '../../public/uploads/logos'); 
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
    console.log(`Đã tự động tạo thư mục: ${uploadDir}`);
}

// 2. CẤU HÌNH NƠI LƯU VÀ TÊN FILE
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir); 
  },
  filename: function (req, file, cb) {
    // Tạo tên file duy nhất: logo-timestamp-random.png
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname).toLowerCase(); 
    cb(null, 'logo-' + uniqueSuffix + ext); // <-- Đổi tiền tố thành logo-
  }
});

// 3. CẤU HÌNH MULTER (Giới hạn dung lượng và định dạng)
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // Giới hạn 2MB
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png|gif|webp/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error("Chỉ cho phép upload file ảnh (jpeg, jpg, png, gif, webp)!"));
  }
});

// 4. ĐỊNH NGHĨA ROUTES
// LƯU Ý: upload.single('logo') phải khớp với tên key Frontend gửi lên
router.get('/', NganHangController.getAll);
router.post('/', verifyToken, requireRole('admin'), upload.single('logo'), NganHangController.create);
router.put('/:id', verifyToken, requireRole('admin'), upload.single('logo'), NganHangController.update);
router.delete('/:id', verifyToken, requireRole('admin'), NganHangController.delete);

module.exports = router;