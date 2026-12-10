const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs'); // Thêm fs để kiểm tra thư mục
const TrangThaiLichTrinhController = require('../../controllers/san/trangLichTrinhController');
const { verifyToken, requireRole } = require('../../middlewares/auth');

// 1. TỰ ĐỘNG TẠO THƯ MỤC NẾU CHƯA TỒN TẠI
// __dirname là thư mục hiện tại (src/routes). Lùi 2 cấp để về backend/
const uploadDir = path.join(__dirname, '../../public/uploads/icons');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
    console.log(`Đã tự động tạo thư mục: ${uploadDir}`);
}

// 2. CẤU HÌNH NƠI LƯU VÀ TÊN FILE
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir); // Dùng đường dẫn tuyệt đối vừa tạo
  },
  filename: function (req, file, cb) {
    // Tạo tên file duy nhất: icon-timestamp-random.png
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname).toLowerCase(); // Lấy đuôi file
    cb(null, 'icon-' + uniqueSuffix + ext);
  }
});

// 3. CẤU HÌNH MULTER (Giới hạn dung lượng và định dạng)
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // Giới hạn 2MB
  fileFilter: function (req, file, cb) {
    // Chỉ cho phép các file ảnh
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
// Middleware upload.single('icon') phải nằm trước Controller
router.get('/', TrangThaiLichTrinhController.getAll);
router.post('/', verifyToken, requireRole('admin'), upload.single('icon'), TrangThaiLichTrinhController.create);
router.put('/:id', verifyToken, requireRole('admin'), upload.single('icon'), TrangThaiLichTrinhController.update);
router.delete('/:id', verifyToken, requireRole('admin'), TrangThaiLichTrinhController.delete);

module.exports = router;