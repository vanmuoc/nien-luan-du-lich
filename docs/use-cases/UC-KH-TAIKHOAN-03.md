# UC-KH-TAIKHOAN-03 — Dashboard khách hàng: hồ sơ + đơn đặt phòng của tôi

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-TAIKHOAN-03` |
| Actor | `khachhang` (role `customer`) |
| API | `GET /api/auth/customer/orders`, `GET /api/auth/customer/orders/:hdksMa` (+ 4 API hồ sơ của UC-KH-TAIKHOAN-02) |
| Màn hình | `/tai-khoan` (dashboard, tự mở `/tai-khoan/don-hang`), `/tai-khoan/ho-so`, `/tai-khoan/don-hang`, `/tai-khoan/don-hang/:hdksMa` |
| Quy tắc liên quan | `BE-AUTH-01`, `BE-AUTH-10`, `FE-PAG-01..14`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách đăng nhập mở `/tai-khoan` thấy **dashboard** (sidebar như khách sạn/sàn) gồm: hồ sơ, địa chỉ, đổi mật khẩu và **Đơn đặt phòng** — danh sách phân trang phía server + trang chi tiết từng đơn.

## §2. Tiền điều kiện

- JWT `role = "customer"`; `req.auth.id = kh_ma`.
- Đã có đơn trong `hoadonkhachsan` (UC-KH-DATPHONG-03) — chưa có thì danh sách rỗng.

## §3. Hậu điều kiện

- Không ghi dữ liệu: hai màn này **chỉ đọc**.
- Đơn của khách khác **không** đọc được (`404`).

## §4. Dữ liệu vào

`GET /api/auth/customer/orders`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `page` | int | không | ≥ 1, mặc định 1 |
| `pageSize` | int | không | 1..100, mặc định 20 |

`GET /api/auth/customer/orders/:hdksMa` — `:hdksMa` 1..10 ký tự `[A-Za-z0-9_]`.

## §5. Dữ liệu ra

Danh sách:

```json
{
  "data": [{
    "hdks_ma": "HD00000001",
    "hdks_thoidiemlaphd": "2026-12-16T09:12:00.000Z",
    "ks_ma": "KS00000002",
    "ks_ten": "Khách Sạn Châu Á",
    "hdks_tenkhach": "Nguyễn Văn A",
    "hdks_sdt": "0912345678",
    "tong_tien_phong": 1598000,
    "tong_tien_dichvu": 200000,
    "tong_tien_thanhtoan": 1798000,
    "ttd_ma": "TTD01",
    "ttd_ten": "Đã đặt",
    "so_phong": 2,
    "ngay_nhan": "2026-12-20",
    "ngay_tra": "2026-12-22"
  }],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

Chi tiết: như §5 của UC-KH-DATPHONG-03 — **không** có `phong_ten`/`phong_so` và **không**
có `giathue` (giá khách sạn nhận); khách chỉ thấy `dongia` mình trả.

## §6. Luồng chính

1. Khách bấm **Đơn đặt phòng** ở sidebar dashboard.
2. Hook gọi `GET /api/auth/customer/orders?page&pageSize`, hiện bảng/thẻ: mã đơn, khách sạn, ngày nhận–trả, tổng tiền, trạng thái.
3. Bấm một đơn → trang chi tiết: thông tin đơn, dòng phòng, dòng dịch vụ, lịch sử trạng thái.
4. Đổi trang / đổi số dòng ghi vào query string (`?page=`), tải lại phía server.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Chưa có đơn | Trạng thái rỗng: "Bạn chưa có đơn đặt phòng nào" + nút về `/phong` |
| A2 | Đơn không thuộc khách đang đăng nhập | `404 NOT_FOUND` |
| A3 | Xoá dòng cuối của trang cuối | Hook lùi 1 trang (FE-PAG-06) |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/hết hạn token | "Vui lòng đăng nhập" |
| E2 | 404 | `NOT_FOUND` | Mã đơn không tồn tại hoặc của khách khác | "Không tìm thấy đơn" |
| E3 | 422 | `VALIDATION_ERROR` | `page`/`pageSize`/`:hdksMa` sai | "Dữ liệu không hợp lệ" |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachhang/authRoutes.js` — `GET /customer/orders`, `GET /customer/orders/:hdksMa` |
| Controller | `backend/src/controllers/khachhang/datPhongController.js` — `getDanhSach`, `getChiTiet` |
| Service | `backend/src/services/khachhang/datPhongService.js` — `getDonCuaToi`, `getChiTietCuaKhach` |
| Model | `backend/src/models/khachhang/datPhongModel.js` |
| Validator | `backend/src/validators/khachhang/datPhongValidator.js` |
| Frontend | `pages/khachhang/Dashboard.jsx`, `pages/khachhang/HoSo.jsx`, `pages/khachhang/DonHang.jsx`, `pages/khachhang/ChiTietDonHang.jsx`, `components/datphong/ChiTietDon.jsx`, `hooks/useChiTietDonDatPhong.js` |

## §10. Tiêu chí nghiệm thu

- [ ] `/tai-khoan` mở dashboard có sidebar (Hồ sơ · Đơn đặt phòng) và nút đăng xuất; `/tai-khoan/ho-so` mở 3 thẻ hồ sơ (UC-KH-TAIKHOAN-02).
- [ ] Danh sách đơn phân trang server, đổi trang ghi `?page=`; rỗng/lỗi/đang tải đều có trạng thái riêng.
- [ ] Bấm đơn mở chi tiết đúng đơn đó; đơn của khách khác trả 404.
- [ ] Không tràn ngang ở 320px, 768px, 1024px, 1440px, 1920px, 2560px.

## §11. Chênh lệch với code hiện tại

- Trang `/tai-khoan` cũ là 3 thẻ trong `CustomerLayout`; nay bọc trong `DashboardLayout` và tách 2 màn đơn hàng.
- Header/footer trang khách (`CustomerLayout`) không còn bọc `/tai-khoan*` — dashboard tự có sidebar + header.

## §12. Câu hỏi mở

- Không có.
