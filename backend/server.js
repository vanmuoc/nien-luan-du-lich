// backend/server.js
const express = require('express');
const cors = require('cors');
const path = require('path');

const { env } = require('./src/config/env');
const db = require('./src/config/db');
const { errorHandler, notFound } = require('./src/middlewares/errorHandler');

// ===== AUTH (public: login/register) =====
const sanAuthRoutes = require('./src/routes/san/authRoutes');
const khachSanAuthRoutes = require('./src/routes/khachsan/authRoutes');
const khachHangAuthRoutes = require('./src/routes/khachhang/authRoutes');

// ===== CÔNG KHAI (khách xem phòng — không cần token) =====
const congKhaiRoutes = require('./src/routes/khachhang/congKhaiRoutes');

// ===== WEBHOOK (SePay ký HMAC; PHẢI mount trước express.json để giữ body thô) =====
const webhookSepayRoutes = require('./src/routes/webhookSepayRoutes');

// ===== NHÓM SÀN (actor: admin) =====
const tinhRoutes = require('./src/routes/san/tinhRoutes');
const xaRoutes = require('./src/routes/san/xaRoutes');
const nganHangRoutes = require('./src/routes/san/nganHangRoutes');
const maGiamGiaSanRoutes = require('./src/routes/san/maGiamGiaSanRoutes');
const phiChiecKhauRoutes = require('./src/routes/san/phiChiecKhauRoutes');
const loaiPhongRoutes = require('./src/routes/san/loaiPhongRoutes');
const loaiDichVuKSRoutes = require('./src/routes/san/loaiDichVuKSRoutes');
const tienNghiRoutes = require('./src/routes/san/tienNghiRoutes');
const nganhDichVuRoutes = require('./src/routes/san/nganhDichVuRoutes');
const trangThaiDonRoutes = require('./src/routes/san/trangThaiDonRoutes');
const trangThaiLichTrinhRoutes = require('./src/routes/san/trangThaiLichTrinhRoutes');
const trangThaiPhongRoutes = require('./src/routes/san/trangThaiPhongRoutes');
const trangThaiSanhRoutes = require('./src/routes/san/trangThaiSanhRoutes');
const duyetPhongRoutes = require('./src/routes/san/duyetPhongRoutes');
const thongBaoAdminRoutes = require('./src/routes/san/thongBaoAdminRoutes');
const kienNghiAdminRoutes = require('./src/routes/san/kienNghiAdminRoutes');
const phiSanThuRoutes = require('./src/routes/san/phiSanThuRoutes');
const taiKhoanNhanTienSanRoutes = require('./src/routes/san/taiKhoanNhanTienSanRoutes');
const thongKeSanRoutes = require('./src/routes/san/thongKeSanRoutes');

// ===== NHÓM KHÁCH SẠN (actor: hotel) =====
const khuRoutes = require('./src/routes/khachsan/khuRoutes');
const tangRoutes = require('./src/routes/khachsan/tangRoutes');
const phongRoutes = require('./src/routes/khachsan/phongRoutes');
const giaPhongRoutes = require('./src/routes/khachsan/giaPhongRoutes');
const khungGioRoutes = require('./src/routes/san/khungGioRoutes');
const danhMucPhongRoutes = require('./src/routes/khachsan/danhMucPhongRoutes');
const danhMucDichVuKSRoutes = require('./src/routes/khachsan/danhMucDichVuKSRoutes');
const dichVuKSRoutes = require('./src/routes/khachsan/dichVuKSRoutes');
const tienNghiPhongRoutes = require('./src/routes/khachsan/tienNghiPhongRoutes');
const hinhAnhPhongRoutes = require('./src/routes/khachsan/hinhAnhPhongRoutes');
const hinhAnhKhachSanRoutes = require('./src/routes/khachsan/hinhAnhKhachSanRoutes');
const maGiamGiaKhachSanRoutes = require('./src/routes/khachsan/maGiamGiaKhachSanRoutes');
const khachSanRoutes = require('./src/routes/khachsan/khachSanRoutes');
const thongBaoKSRoutes = require('./src/routes/khachsan/thongBaoKSRoutes');
const kienNghiKSRoutes = require('./src/routes/khachsan/kienNghiKSRoutes');
const datPhongKSRoutes = require('./src/routes/khachsan/datPhongKSRoutes');
const taiKhoanNhanTienRoutes = require('./src/routes/khachsan/taiKhoanNhanTienRoutes');
const phiSanKhachSanRoutes = require('./src/routes/khachsan/phiSanKhachSanRoutes');
const danhGiaKSRoutes = require('./src/routes/khachsan/danhGiaKSRoutes');
const thongKeKSRoutes = require('./src/routes/khachsan/thongKeKSRoutes');
const tonPhongKSRoutes = require('./src/routes/khachsan/tonPhongKSRoutes');
const tonDichVuKSRoutes = require('./src/routes/khachsan/tonDichVuKSRoutes');
const leTanRoutes = require('./src/routes/khachsan/leTanRoutes');
const chuyenTienTreKSRoutes = require('./src/routes/khachsan/chuyenTienTreKSRoutes');

const app = express();

app.disable('x-powered-by'); // SEC-02

// Ảnh tĩnh đã upload
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// CORS: dùng allowlist khi có CORS_ORIGIN, dev thì mở (SEC-01)
if (env.corsOrigins.length) {
  app.use(cors({ origin: env.corsOrigins }));
} else {
  console.warn('[CẢNH BÁO] Chưa cấu hình CORS_ORIGIN — đang cho phép mọi origin (chỉ dùng khi dev)');
  app.use(cors());
}

// Webhook SePay: nhận **body thô** để kiểm HMAC trên đúng byte đã ký ⇒ đặt trước
// `express.json`, nếu không body bị parse lại và chữ ký không còn khớp.
app.use('/api/webhook', webhookSepayRoutes);

app.use(express.json({ limit: '1mb' })); // BE-SRV-02
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Health check (BE-SRV-04, API-10)
const healthHandler = (req, res) => res.status(200).json({ status: 'ok' });
app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

// ===== ROUTES: AUTH =====
app.use('/api/auth', sanAuthRoutes);
app.use('/api/auth', khachSanAuthRoutes);
app.use('/api/auth', khachHangAuthRoutes);

// ===== ROUTES: CÔNG KHAI (khách xem phòng, không cần đăng nhập) =====
app.use('/api/cong-khai', congKhaiRoutes);

// ===== ROUTES: SÀN =====
app.use('/api/tinh', tinhRoutes);
app.use('/api/xa', xaRoutes);
app.use('/api/ngan-hang', nganHangRoutes);
app.use('/api/ma-giam-gia-san', maGiamGiaSanRoutes);
app.use('/api/phi-chiec-khau', phiChiecKhauRoutes);
app.use('/api/loai-phong', loaiPhongRoutes);
app.use('/api/loai-dich-vu-ks', loaiDichVuKSRoutes);
app.use('/api/tien-nghi', tienNghiRoutes);
app.use('/api/nganh-dich-vu', nganhDichVuRoutes);
app.use('/api/trang-thai-don', trangThaiDonRoutes);
app.use('/api/trang-thai-lich-trinh', trangThaiLichTrinhRoutes);
app.use('/api/trang-thai-phong', trangThaiPhongRoutes);
app.use('/api/trang-thai-sanh', trangThaiSanhRoutes);
app.use('/api/duyet-phong', duyetPhongRoutes);
app.use('/api/thong-bao-admin', thongBaoAdminRoutes);
app.use('/api/kien-nghi-admin', kienNghiAdminRoutes);
app.use('/api/phi-san', phiSanThuRoutes);
app.use('/api/tai-khoan-nhan-tien-san', taiKhoanNhanTienSanRoutes);
app.use('/api/thong-ke-san', thongKeSanRoutes);

// ===== ROUTES: KHÁCH SẠN =====
app.use('/api/khu', khuRoutes);
app.use('/api/tang', tangRoutes);
app.use('/api/phong', phongRoutes);
app.use('/api/gia-phong', giaPhongRoutes);
app.use('/api/khung-gio', khungGioRoutes);
app.use('/api/danh-muc-phong', danhMucPhongRoutes);
app.use('/api/danh-muc-dich-vu-ks', danhMucDichVuKSRoutes);
app.use('/api/dich-vu-ks', dichVuKSRoutes);
app.use('/api/tien-nghi-phong', tienNghiPhongRoutes);
app.use('/api/hinh-anh-phong', hinhAnhPhongRoutes);
app.use('/api/hinh-anh-khach-san', hinhAnhKhachSanRoutes);
app.use('/api/ma-giam-gia-khachsan', maGiamGiaKhachSanRoutes);
app.use('/api/khachsan', khachSanRoutes);
app.use('/api/thong-bao-ks', thongBaoKSRoutes);
app.use('/api/kien-nghi-ks', kienNghiKSRoutes);
app.use('/api/dat-phong-ks', datPhongKSRoutes);
app.use('/api/tai-khoan-nhan-tien', taiKhoanNhanTienRoutes);
app.use('/api/phi-san-ks', phiSanKhachSanRoutes);
// Tab **Chuyển tiền trễ** (`TT-09`): đọc sổ `lan_thanh_toan`, mount riêng để không bị
// `/api/dat-phong-ks/:hdksMa` bắt mất đường dẫn.
app.use('/api/chuyen-tien-tre-ks', chuyenTienTreKSRoutes);
app.use('/api/danh-gia-ks', danhGiaKSRoutes);
app.use('/api/thong-ke-ks', thongKeKSRoutes);
app.use('/api/ton-phong-ks', tonPhongKSRoutes);
app.use('/api/ton-dich-vu-ks', tonDichVuKSRoutes);
app.use('/api/le-tan', leTanRoutes);

// 404 + xử lý lỗi tập trung (đặt SAU tất cả route)
app.use(notFound);
app.use(errorHandler);

const server = app.listen(env.port, () => {
  console.log(`Backend đang chạy ở cổng ${env.port}`);
});

/** Đóng server + pool gọn gàng (BE-SRV-06). */
async function shutdown(signal) {
  console.log(`${signal}: đang đóng server...`);
  server.close(async () => {
    try {
      await db.pool.end();
    } finally {
      process.exit(0);
    }
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

module.exports = app;
