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

- Hai màn chỉ **đọc** dữ liệu đơn; ngoại lệ duy nhất là bước quét `quetDonQuaHan` chạy trước
  khi trả danh sách/chi tiết: dọn đơn tạm quá hạn giữ chỗ (`TT-05`) và ghi `TTD03 Hoàn thành`
  cho đơn đã qua ngày sử dụng (`DH-04`).
- Đơn của khách khác **không** đọc được (`404`).

## §4. Dữ liệu vào

`GET /api/auth/customer/orders`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `page` | int | không | ≥ 1, mặc định 1 |
| `pageSize` | int | không | 1..100, mặc định 20 |
| `ttd` | string | không | 1..10 ký tự `[A-Za-z0-9_]`; lọc theo trạng thái đơn (`TTD01`, `TTD02`, `TTD03`…). Sai định dạng ⇒ `422`; mã không tồn tại ⇒ danh sách rỗng (`DH-06`) |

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

Chi tiết: như §5 của UC-KH-DATPHONG-03, **thêm** cho màn khách (chốt 20/12/2026): mỗi dòng
phòng có `phong_ten` (tên hạng phòng bán được) và `cong_khai` (`true` = phòng còn công khai,
mở được `/phong/:phongMa`). Vẫn **không** có `phong_so`, phòng vật lý, giờ nhận/trả thực tế,
khách lưu trú (`CI-12`) và **không** có `giathue` (giá khách sạn nhận) — khách chỉ thấy `dongia`
mình trả (`DH-01`, `DH-02`).

```json
{
  "phong": [{
    "phong_ma": "P0000086",
    "phong_ten": "Biệt Thự 3 Phòng Ngủ Trực Diện Biển",
    "cong_khai": true,
    "kg_ma": "KG00000003",
    "kg_ten": "Qua đêm",
    "ngay": "2026-12-20",
    "so_luong": 1,
    "dongia": 135300,
    "thanh_tien": 135300
  }]
}
```

## §6. Luồng chính

1. Khách bấm **Đơn đặt phòng** ở sidebar dashboard.
2. Hook gọi `GET /api/auth/customer/orders?page&pageSize&ttd`, hiện bảng/thẻ: mã đơn, khách sạn, ngày nhận–trả, tổng tiền, trạng thái.
   Dãy chip **Tất cả / Đã đặt / Đã huỷ / Hoàn thành** lấy từ `GET /api/trang-thai-don/lookup`;
   chọn chip ⇒ gửi `ttd` và về trang 1 (`DH-06`).
3. Bấm một đơn → trang chi tiết: thông tin đơn, dòng phòng (**có tên hạng phòng + liên kết mở
   `/phong/:phongMa` ở tab mới khi `cong_khai = true`**; phòng đã ngừng nhận đặt thì hiện tên +
   ổ khoá), dòng dịch vụ, lịch sử trạng thái (`DH-01`, `DH-02`).
4. Đổi trang / đổi số dòng ghi vào query string (`?page=`), tải lại phía server.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Chưa có đơn | Trạng thái rỗng: "Bạn chưa có đơn đặt phòng nào" + nút về `/phong` |
| A2 | Đơn không thuộc khách đang đăng nhập | `404 NOT_FOUND` |
| A3 | Xoá dòng cuối của trang cuối | Hook lùi 1 trang (FE-PAG-06) |
| A4 | Bộ lọc trạng thái không có đơn nào | "Không có đơn phù hợp với bộ lọc." + chip **Tất cả** để quay lại |
| A5 | Phòng của đơn đã ngừng công khai | Chỉ hiện tên phòng + ổ khoá, **không** tạo link `/phong/:phongMa` (`DH-02`) |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/hết hạn token | "Vui lòng đăng nhập" |
| E2 | 404 | `NOT_FOUND` | Mã đơn không tồn tại hoặc của khách khác | "Không tìm thấy đơn" |
| E3 | 422 | `VALIDATION_ERROR` | `page`/`pageSize`/`ttd`/`:hdksMa` sai | "Dữ liệu không hợp lệ" |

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
- [ ] Chip lọc trạng thái lấy từ `lookup()` (có **Hoàn thành**), chọn chip gửi `?ttd=`, `total` khớp bộ lọc và quay về trang 1 (`DH-06`).
- [ ] Chi tiết đơn hiện **tên hạng phòng**; bấm tên mở `/phong/:phongMa` ở **tab mới** khi `cong_khai = true`; phòng đã ngừng công khai chỉ hiện tên + ổ khoá (`DH-01`, `DH-02`).
- [ ] Không lộ `phong_so`, phòng vật lý, giờ nhận/trả thực tế, khách lưu trú, `giathue`, phí sàn qua tab Network (`CI-12`).
- [ ] Bấm đơn mở chi tiết đúng đơn đó; đơn của khách khác trả 404.
- [ ] Không tràn ngang ở 320px, 768px, 1024px, 1440px, 1920px, 2560px.

## §11. Chênh lệch với code hiện tại

- Trang `/tai-khoan` cũ là 3 thẻ trong `CustomerLayout`; nay bọc trong `DashboardLayout` và tách 2 màn đơn hàng.
- Header/footer trang khách (`CustomerLayout`) không còn bọc `/tai-khoan*` — dashboard tự có sidebar + header.

## §12. Câu hỏi mở

- Không có.
