const express = require('express');
const cors = require('cors');
const path = require('path'); 
const sanAuthRoutes = require('./src/routes/san/authRoutes');
const trangThaiDonRoutes = require('./src/routes/san/trangThaiDonRoutes');
const trangThaiLichTrinhRoutes = require('./src/routes/san/trangThaiLichTrinhRoutes')
const tinhRoutes = require('./src/routes/san/tinhRoutes')
const xaRoutes = require('./src/routes/san/xaRoutes')
const maGiamGiaSanRoutes = require('./src/routes/san/maGiamGiaSanRoutes');
const nganHangRoutes = require('./src/routes/san/nganHangRoutes');
const phiChiecKhauRoutes = require('./src/routes/san/phiChiecKhauRoutes');
const tienNghiRoutes = require('./src/routes/san/tienNghiRoutes'); 
const loaiPhongRoutes = require('./src/routes/san/loaiPhongRoutes'); 
const khachSanAuthRoutes = require('./src/routes/khachsan/authRoutes');
const trangThaiPhongRoutes = require('./src/routes/san/trangThaiPhongRoutes');
const loaiDichVuKSRoutes = require('./src/routes/san/loaiDichVuKSRoutes');
const danhMucDichVuKSRoutes = require('./src/routes/khachsan/danhMucDichVuKSRoutes');
const maGiamGiaKhachSanRoutes = require('./src/routes/khachsan/maGiamGiaKhachSanRoutes');

const trangThaiSanhRoutes = require('./src/routes/san/trangThaiSanhRoutes');
const danhMucPhongRoutes = require('./src/routes/khachsan/danhMucPhongRoutes');
const khuRoutes = require('./src/routes/khachsan/khuRoutes');
const tangRoutes = require('./src/routes/khachsan/tangRoutes');
const nganhDichVuRoutes = require('./src/routes/san/nganhDichVuRoutes');
const phongRoutes = require('./src/routes/khachsan/phongRoutes');
const duyetPhongRoutes = require('./src/routes/san/duyetPhongRoutes');
const khungGioRoutes = require('./src/routes/san/khungGioRoutes');
const giaPhongRoutes = require('./src/routes/khachsan/giaPhongRoutes');

const tienNghiPhongRoutes = require('./src/routes/khachsan/tienNghiPhongRoutes');
const khachSanRoutes = require('./src/routes/khachsan/khachSanRoutes');



require('dotenv').config();

const app = express();

// Cho phép truy cập file tĩnh trong thư mục public
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// Middleware
app.use(cors()); // Cho phép Frontend gọi API (Cross-Origin)
app.use(express.json()); // Đọc dữ liệu JSON từ body request

// Routes
app.use('/api/auth', sanAuthRoutes); 
app.use('/api/auth', khachSanAuthRoutes)
app.use('/api/tien-nghi', tienNghiRoutes);

app.use('/api/trang-thai-don', trangThaiDonRoutes);
app.use('/api/trang-thai-lich-trinh', trangThaiLichTrinhRoutes);
app.use('/api/tinh', tinhRoutes);
app.use('/api/xa', xaRoutes);
app.use('/api/ngan-hang', nganHangRoutes);
app.use('/api/ma-giam-gia-san', maGiamGiaSanRoutes);
app.use('/api/phi-chiec-khau', phiChiecKhauRoutes);
app.use('/api/loai-phong', loaiPhongRoutes);
app.use('/api/trang-thai-phong', trangThaiPhongRoutes);
app.use('/api/trang-thai-sanh', trangThaiSanhRoutes);
app.use('/api/loai-dich-vu-ks', loaiDichVuKSRoutes);
app.use('/api/danh-muc-phong', danhMucPhongRoutes);
app.use('/api/danh-muc-dich-vu-ks', danhMucDichVuKSRoutes);
app.use('/api/ma-giam-gia-khachsan', maGiamGiaKhachSanRoutes);
app.use('/api/khu', khuRoutes);
app.use('/api/tang', tangRoutes);
app.use('/api/tien-nghi-phong', tienNghiPhongRoutes);
app.use('/api/khung-gio', khungGioRoutes);
app.use('/api/gia-phong', giaPhongRoutes);
app.use('/api/khachsan', khachSanRoutes); // ✅ Thêm dòng này

app.use('/api/duyet-phong', duyetPhongRoutes);

// Dưới các app.use khác, thêm 2 route này:
app.use('/api/nganh-dich-vu', nganhDichVuRoutes);
app.use('/api/phong', phongRoutes);
// Khởi chạy server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server Backend đang chạy ở cổng ${PORT}`);
    console.log(`API URL: http://localhost:${PORT}/api/auth`);
});