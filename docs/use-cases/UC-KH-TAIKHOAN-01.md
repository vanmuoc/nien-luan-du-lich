# UC-KH-TAIKHOAN-01 — Đăng nhập / tạo tài khoản khách hàng

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-TAIKHOAN-01` |
| Actor | `khachhang` (khách hàng cuối) |
| API | `POST /api/auth/customer/register`, `POST /api/auth/customer/login` |
| Màn hình | `/register`, `/login` |
| Quy tắc liên quan | `BE-AUTH-01`, `BE-AUTH-02`, `BE-AUTH-03`, `BE-AUTH-08`, `SEC-09`, `BE-VL-05`, `BE-SV-04`, `BE-GEN-04`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07`, `DB-RO-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách hàng tạo được tài khoản bằng email và đăng nhập để hệ thống nhận diện đúng người dùng
(JWT role `customer`), làm nền cho các bước xem phòng/đặt phòng về sau.

## §2. Tiền điều kiện

- Đã chạy migration `006_khachhang_email.sql` (cột `kh_email` + unique index theo `LOWER(kh_email)`)
  và `007_khachhang_dc_ma_nullable.sql` (`dc_ma` cho phép NULL).
- Khi đăng nhập: tồn tại dòng `khachhang` có `kh_email` trùng (không phân biệt hoa/thường).
- Khi đăng ký: email chưa tồn tại trong `khachhang`.

## §3. Hậu điều kiện

- Đăng ký: thêm 1 dòng `khachhang` với `kh_ma` dạng `KH########`, `kh_hashpass` là bcrypt cost 10,
  `dc_ma = NULL`, `kh_sdt` có thể NULL. Không tự đăng nhập, không trả token.
- Đăng nhập: phát JWT `{ id: kh_ma, role: 'customer' }`, hạn 1 ngày; giao diện lưu `token` + `user`
  vào `localStorage` như luồng khách sạn.

## §4. Dữ liệu vào

`POST /api/auth/customer/register` — body JSON:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `KH_Ten` | chuỗi | Có | trim, 1–50 ký tự (khớp `varchar(50)`) |
| `KH_Email` | chuỗi | Có | trim + lowercase, ≤ 100 ký tự, đúng định dạng email (`EMAIL_RE` trong `validators/common.js`) |
| `KH_SDT` | chuỗi | Không | trim; nếu có phải khớp `^[0-9+\-]{9,14}$` (CHECK `chk_kh_sdt`), ≤ 14 ký tự |
| `password` | chuỗi | Có | ≥ 8 ký tự, ≤ 72 byte (giới hạn bcrypt, tránh bị cắt ngầm) |

`POST /api/auth/customer/login` — body JSON:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `KH_Email` | chuỗi | Có | trim + lowercase, ≤ 100 ký tự |
| `password` | chuỗi | Có | không rỗng (không áp mức ≥ 8 khi đăng nhập, để tài khoản cũ vẫn vào được) |

## §5. Dữ liệu ra

Đăng ký — `201`:

```json
{
  "data": { "KH_Ma": "KH00000001", "KH_Ten": "Nguyễn Văn A", "KH_Email": "a@example.com", "KH_SDT": "0912345678" },
  "message": "Đăng ký tài khoản thành công"
}
```

Đăng nhập — `200`:

```json
{
  "data": {
    "token": "<jwt>",
    "user": { "KH_Ma": "KH00000001", "KH_Ten": "Nguyễn Văn A", "KH_Email": "a@example.com", "KH_SDT": "0912345678", "role": "customer" }
  }
}
```

Không trả `kh_hashpass`, `dc_ma`, `kh_ngaysinh` ở cả 2 endpoint.

## §6. Luồng chính

1. Khách mở `/register`, nhập Tên, Email, SĐT (tùy chọn), Mật khẩu, Nhập lại mật khẩu.
2. Giao diện kiểm 2 ô mật khẩu khớp nhau rồi gọi `POST /api/auth/customer/register`.
3. Validator trim/lowercase email, kiểm độ dài và định dạng; trả dữ liệu đã chuẩn hoá.
4. Service hash mật khẩu (bcrypt, 10 vòng), mở transaction, sinh `kh_ma` bằng
   `nextCodeWithLock(client, 'KH', 'khachhang', 'kh_ma', 8)` rồi `INSERT` (`dc_ma = NULL`).
5. Trả `201`; giao diện chuyển sang `/login` kèm thông báo “Đăng ký thành công, mời đăng nhập” và chuyển tiếp `state.from` (trang khách đang xem, nếu có).
6. Khách nhập Email + Mật khẩu ở `/login`; service tìm theo `LOWER(kh_email)`, so `bcrypt.compare`.
7. Đúng ⇒ ký JWT hạn 1 ngày, trả `200`; giao diện lưu `token`/`user` và chuyển tới `state.from` (mặc định `/phong`).
8. Sai ⇒ `401` với **cùng một message** cho email không tồn tại và mật khẩu sai (`BE-AUTH-08`).

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Khách đã đăng nhập role `customer` mở `/login` hoặc `/register` | Chuyển thẳng `state.from` (mặc định `/phong`), không hiện form |
| A2 | Đăng ký xong nhưng chưa đăng nhập | Ở lại `/login` với thông báo thành công |
| A3 | Bỏ trống `KH_SDT` | Tạo tài khoản bình thường, `kh_sdt = NULL` |
| A4 | Email nhập hoa/thường lẫn lộn | Chuẩn hoá lowercase trước khi kiểm trùng và lưu |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | Thiếu `KH_Ten` | `Bắt buộc nhập họ tên` |
| E2 | 422 | `VALIDATION_ERROR` | Thiếu/sai `KH_Email` | `Bắt buộc nhập email` · `Email không đúng định dạng` |
| E3 | 422 | `VALIDATION_ERROR` | `KH_Email` > 100 ký tự | `Email tối đa 100 ký tự` |
| E4 | 422 | `VALIDATION_ERROR` | `KH_Ten` > 50 ký tự | `Họ tên tối đa 50 ký tự` |
| E5 | 422 | `VALIDATION_ERROR` | `KH_SDT` sai định dạng | `Số điện thoại phải gồm 9-14 chữ số, có thể có + hoặc -` |
| E6 | 422 | `VALIDATION_ERROR` | Mật khẩu < 8 ký tự (đăng ký) | `Mật khẩu tối thiểu 8 ký tự` |
| E7 | 409 | `DUPLICATE_RESOURCE` | Email đã có tài khoản (không phân biệt hoa/thường) | `Email này đã được đăng ký` |
| E8 | 401 | `UNAUTHORIZED` | Sai email hoặc sai mật khẩu | `Email hoặc mật khẩu không đúng!` |
| E9 | 429 | `RATE_LIMITED` | Sai 5 lần trong 15 phút (cùng IP + email) | `Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau N phút` |

Ghi chú: `E7` phải bắt cả lỗi unique `23505` từ DB (2 request đăng ký cùng email cùng lúc),
không chỉ dựa vào bước `SELECT` kiểm trước.

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachhang/authRoutes.js` (gắn `/api/auth`), `customer/register`, `customer/login` |
| Controller | `backend/src/controllers/khachhang/authController.js` — `register`, `login` |
| Service | `backend/src/services/khachhang/authService.js` — `registerKhachHang`, `loginKhachHang` |
| Model | `backend/src/models/khachhang/khachHangModel.js` — `findByEmail`, `insert` |
| Validator | `backend/src/validators/khachhang/authValidator.js` (+ `.test.js`) |
| Shared | `backend/src/shared/constants/roles.js` (thêm `CUSTOMER`), `backend/src/shared/utils/codeGenerator.js`, `backend/src/middlewares/loginRateLimit.js` (đọc thêm `KH_Email` khi ghép khoá) |
| Frontend | `frontend/src/pages/khachhang/Login.jsx`, `Register.jsx`, `frontend/src/services/khachhang/authService.js`, `frontend/src/contexts/AuthContext.jsx` (`loginKhachHang`, `registerKhachHang`), `frontend/src/routes/AuthRoutes.jsx`, `frontend/src/config/axiosClient.js` (401 → `/login` cho role `customer`), `frontend/src/pages/Home.jsx` (thẻ "Khách hàng" → `/login`) |

> Route chuẩn của khách hàng là `/login` và `/register` (khớp `axiosClient` và `CustomerLayout`).
> Các đường dẫn cũ `/customer/login`, `/customer/register`, `/customer` chỉ **chuyển hướng** về route chuẩn,
> để thẻ/bookmark cũ không rơi vào 404.

## §10. Tiêu chí nghiệm thu

- [ ] Given email hợp lệ chưa tồn tại, When đăng ký, Then `201`, DB có 1 dòng `khachhang` với `kh_ma` dạng `KH########`, `dc_ma = NULL`, `kh_sdt = NULL` nếu bỏ trống.
- [ ] Given email `A@Example.com` đã đăng ký, When đăng ký `a@example.com`, Then `409` `Email này đã được đăng ký`.
- [ ] Given mật khẩu 7 ký tự, When đăng ký, Then `422` `errors[0].field = "password"`.
- [ ] Given email sai định dạng (`abc`, `a@b`), When đăng ký, Then `422` với message của trường `KH_Email`.
- [ ] Given tài khoản vừa tạo, When đăng nhập đúng, Then `200`, token giải mã có `role = "customer"`, `user.KH_Ma` đúng.
- [ ] Given sai mật khẩu hoặc email không tồn tại, Then `401` cùng message `Email hoặc mật khẩu không đúng!` (không lộ email có tồn tại hay không).
- [ ] Given sai 5 lần, When thử lần 6, Then `429`, không kiểm tra mật khẩu nữa.
- [ ] Given đã đăng nhập role `customer`, When mở `/login`, Then chuyển `state.from` nếu có, mặc định `/phong`.
- [ ] Given trang chủ `/`, When bấm thẻ "Khách hàng", Then mở form `/login` (không 404); `/customer/login` cũng chuyển về `/login`.
- [ ] Given đã đăng nhập, When mở `/phong`, Then thanh trên hiện "Xin chào, …" (từ `md`) + nút "Đăng xuất", không còn lời mời "Đăng nhập" ở chân trang.
- [ ] Given màn hình 320 / 375 / 768 / 1024 / 1920 / 2560 / 3440px, Then form không tràn ngang, không cắt nhãn; nút hiện rõ trạng thái đang gửi.
- [ ] Không đổi khoá chính, không thêm thư viện; `npm test`, eslint file đã sửa, `npm run build` đều qua.

## §11. Chênh lệch với code hiện tại

- Migration `006_khachhang_email.sql` và `007_khachhang_dc_ma_nullable.sql` **đã chạy** trên DB `ThuongMaiDienTuDuLich`
  (kiểm bằng `SELECT`: `kh_email varchar(100) IS NULLABLE`, `dc_ma IS NULLABLE`, unique index `uq_khachhang_kh_email`).
- `shared/constants/roles.js` chỉ có `admin`, `hotel`; chưa có `customer` và chưa map bảng `khachhang`.
- Bảng `khachhang` chưa có `kh_email` (migration `006`), `dc_ma` đang NOT NULL (migration `007`).
- Chưa có lớp auth cho khách: không có `routes/controllers/services/models/validators/khachhang`.
- `loginRateLimit` chỉ ghép khoá từ `STMDTL_Email` và `KS_Email`; cần đọc thêm `KH_Email` để khoá theo đúng tài khoản khách.
- `axiosClient` khi gặp `401` chỉ điều hướng `/admin/login` hoặc `/hotel/login`; cần thêm nhánh role `customer` → `/login`.
- Frontend chưa có route `/login`, `/register` cho khách (chỉ có `/admin/*`, `/hotel/*`).

## §12. Câu hỏi mở

- Không còn câu hỏi chặn.
- Chốt 15/12/2026: tách 2 UC riêng (`UC-KH-TAIKHOAN-01`, `UC-KH-PHONG-01`); **chỉ đăng nhập bằng email**,
  SĐT chỉ là thông tin (không bắt buộc, không dùng để đăng nhập); mật khẩu tối thiểu **8 ký tự**;
  **không** bắt buộc xác thực email; `dc_ma` cho phép NULL.
- Cần chốt sau (không chặn): quên mật khẩu (chưa làm), xác thực SĐT.
- Đổi mật khẩu trong trang tài khoản **đã chuyển sang `UC-KH-TAIKHOAN-02`** (cùng trang sửa SĐT/tên/địa chỉ).
