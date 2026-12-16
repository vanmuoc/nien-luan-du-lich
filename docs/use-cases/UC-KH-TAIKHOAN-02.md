# UC-KH-TAIKHOAN-02 — Trang tài khoản khách hàng

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-TAIKHOAN-02` |
| Actor | `khachhang` (khách hàng cuối, role `customer`) |
| API | `GET /api/auth/customer/profile`, `PUT /api/auth/customer/profile`, `PUT /api/auth/customer/password`, `PUT /api/auth/customer/address` |
| Màn hình | `/tai-khoan/ho-so` (nằm trong dashboard khách — UC-KH-TAIKHOAN-03) |
| Quy tắc liên quan | `BE-AUTH-01`, `BE-AUTH-02`, `BE-AUTH-09`, `BE-AUTH-10`, `BE-VL-05`, `BE-SV-04`, `BE-MD-01`, `BE-GEN-04`, `SEC-09`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07`, `DB-RO-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách hàng đang đăng nhập mở được trang tài khoản của mình để xem hồ sơ, **sửa số điện thoại**,
họ tên, giới tính, ngày sinh, khai báo địa chỉ (tỉnh/xã) và đổi mật khẩu — không cần liên hệ quản trị.

## §2. Tiền điều kiện

- Đã đăng nhập bằng tài khoản khách hàng (JWT `role = "customer"`, hạn 1 ngày — UC-KH-TAIKHOAN-01).
- Header `Authorization: Bearer <token>` được `axiosClient` gắn tự động.
- Bảng `khachhang` đã có `kh_email`, `kh_gioitinh`, `kh_ngaysinh`, `dc_ma` (cho phép NULL) — migration `006`, `007` đã chạy.
- Danh mục địa lý đọc công khai: `GET /api/tinh/lookup`, `GET /api/xa/lookup?th_ma=…`.

## §3. Hậu điều kiện

- `khachhang.kh_ten/kh_sdt/kh_gioitinh/kh_ngaysinh` cập nhật đúng dòng có `kh_ma` trong token.
- Đổi mật khẩu: `khachhang.kh_hashpass` là hash bcrypt mới; token cũ vẫn dùng được tới khi hết hạn.
- Lưu địa chỉ lần đầu: sinh 1 dòng `dia_chi` mới (mã `DC_` tuần tự) rồi gán `khachhang.dc_ma`;
  các lần sau sửa đúng dòng `dia_chi` đang dùng, không tạo thêm dòng.
- Header `CustomerLayout` hiện tên mới ngay (AuthContext `capNhatUser`), không cần tải lại trang.

## §4. Dữ liệu vào

`PUT /api/auth/customer/profile` (thay cả 4 trường):

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `KH_Ten` | string | có | trim, 1–50 ký tự (`kh_ten varchar(50) NOT NULL`) |
| `KH_SDT` | string \| null | không | `^[0-9+\-]{9,14}$` (CHECK `chk_kh_sdt`); rỗng ⇒ `NULL` |
| `KH_GioiTinh` | boolean \| null | không | `true` = Nam, `false` = Nữ, `null`/`""` = chưa cung cấp |
| `KH_NgaySinh` | `YYYY-MM-DD` \| null | không | đúng định dạng ngày; rỗng ⇒ `NULL` |

`PUT /api/auth/customer/password`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `currentPassword` | string | có | không rỗng, không trim |
| `newPassword` | string | có | ≥ 8 ký tự, ≤ 72 byte (bcrypt), không trim |

`PUT /api/auth/customer/address`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `XA_Ma` | string | có | ≤ 10 ký tự, phải tồn tại trong bảng `xa` (FK `dia_chi_xa_ma_fkey`) |
| `DC_MoTa` | string \| null | không | rỗng ⇒ `NULL` |
| `DC_GPS` | string \| null | không | rỗng ⇒ `NULL` |

Email **không** nhận từ client: là tài khoản đăng nhập và có unique index `uq_khachhang_kh_email`.

## §5. Dữ liệu ra

`GET /api/auth/customer/profile` — `200`:

```json
{
  "data": {
    "KH_Ma": "KH00000001",
    "KH_Ten": "Lưu Văn Mược",
    "KH_Email": "muoc@example.com",
    "KH_SDT": "0912345678",
    "KH_GioiTinh": true,
    "KH_NgaySinh": "2003-05-16",
    "diaChi": {
      "DC_Ma": "DC_688577",
      "DC_MoTa": "123 Đường Lê Lợi",
      "DC_GPS": null,
      "XA_Ma": "12091",
      "XA_Ten": "Phường Tân An",
      "TH_Ma": "92",
      "TH_Ten": "Cần Thơ"
    }
  }
}
```

- `diaChi = null` khi khách chưa khai báo địa chỉ.
- `KH_NgaySinh` luôn `YYYY-MM-DD` (không lệch múi giờ), không trả `kh_hashpass`.

`PUT /api/auth/customer/profile` — `200`, cùng cấu trúc trên + `"message": "Đã cập nhật thông tin cá nhân"`.

`PUT /api/auth/customer/password` — `200`:

```json
{ "data": null, "message": "Đổi mật khẩu thành công" }
```

`PUT /api/auth/customer/address` — `200`, `data` là object `diaChi` như trên + `"message": "Đã cập nhật địa chỉ"`.

## §6. Luồng chính

1. Khách bấm **“Xin chào, &lt;tên&gt;”** trên header (hoặc biểu tượng tài khoản ở màn hình nhỏ) → mở `/tai-khoan`, dashboard tự chuyển `/tai-khoan/don-hang`; chọn **Hồ sơ của tôi** để vào `/tai-khoan/ho-so`.
2. `ProtectedRoute` kiểm token + `role = customer`; sai quyền ⇒ `/` , chưa đăng nhập ⇒ `/login`.
3. Trang gọi `GET /api/auth/customer/profile`, hiện skeleton khi đang tải, khối lỗi + nút “Thử lại” nếu thất bại.
4. Khách sửa **Số điện thoại** (hoặc tên/giới tính/ngày sinh) → “Lưu thông tin” → `PUT .../profile` → thông báo “Đã lưu thông tin cá nhân.”, header đổi tên ngay.
5. Khách chọn Tỉnh → danh sách Xã tải theo tỉnh (`/xa/lookup`), chọn Xã + địa chỉ chi tiết → “Lưu địa chỉ” → `PUT .../address`.
6. Khách nhập mật khẩu hiện tại + mật khẩu mới + nhập lại → “Đổi mật khẩu” → `PUT .../password`; thành công thì xoá trắng 3 ô.
7. Mọi thao tác chỉ tác động đúng bản ghi suy ra từ token (`req.auth.id`), không nhận `KH_Ma` từ client.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Khách chưa có địa chỉ (`dc_ma = NULL`) | Tạo `dia_chi` mới với mã `DC_` tuần tự trong transaction, gán `khachhang.dc_ma` |
| A2 | Khách đã có địa chỉ | Sửa đúng dòng `dia_chi` đang dùng, không tạo dòng mới |
| A3 | Đổi Tỉnh | Ô Xã được xoá trắng và tải lại theo tỉnh mới |
| A4 | Khách đã đăng nhập mở `/login` | Chuyển `/phong` (UC-KH-TAIKHOAN-01) |
| A5 | Bỏ trống giới tính / ngày sinh / SĐT | Lưu `NULL` (cột cho phép NULL) |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/sai/hết hạn token | `Vui lòng đăng nhập` / `Phiên đăng nhập đã hết hạn` |
| E2 | 403 | `FORBIDDEN` | Token không phải role `customer` | `Bạn không có quyền thực hiện thao tác này` |
| E3 | 404 | `NOT_FOUND` | Token hợp lệ nhưng dòng `khachhang` đã bị xoá | `Không tìm thấy tài khoản` |
| E4 | 422 | `VALIDATION_ERROR` | `KH_Ten` rỗng/quá 50 ký tự; `KH_SDT` sai định dạng | `Bắt buộc nhập`, `Không được vượt quá 50 ký tự`, `Số điện thoại phải gồm 9-14 chữ số, có thể có + hoặc -` |
| E5 | 422 | `VALIDATION_ERROR` | `KH_NgaySinh` sai định dạng / `KH_GioiTinh` không phải đúng-sai | `Ngày không hợp lệ (YYYY-MM-DD)`, `Giá trị đúng/sai không hợp lệ` |
| E6 | 422 | `VALIDATION_ERROR` | Mật khẩu hiện tại sai | field `currentPassword`, `Mật khẩu hiện tại không đúng` |
| E7 | 422 | `VALIDATION_ERROR` | Mật khẩu mới < 8 ký tự hoặc > 72 byte | `Mật khẩu mới tối thiểu 8 ký tự` |
| E8 | 422 | `VALIDATION_ERROR` | Thiếu `XA_Ma` hoặc mã xã không tồn tại | field `XA_Ma`, `Bắt buộc chọn xã/phường` / `Xã/phường không tồn tại` |
| E9 | 401 | — | Token hết hạn khi đang mở trang | `axiosClient` xoá token/user và chuyển `/login` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachhang/authRoutes.js` (gắn `/api/auth`) — `GET/PUT /customer/profile`, `PUT /customer/password`, `PUT /customer/address`, tất cả `verifyToken + requireRole('customer')` |
| Controller | `backend/src/controllers/khachhang/accountController.js` — `getProfile`, `updateProfile`, `changePassword`, `updateAddress` |
| Service | `backend/src/services/khachhang/accountService.js` — `getProfile`, `updateProfile`, `changePassword`, `updateAddress` (bcrypt, transaction sinh `DC_`) |
| Model | `backend/src/models/khachhang/khachHangModel.js` — `findById`, `findProfileById`, `updateProfile`, `updatePassword`, `updateAddressId`; `backend/src/models/san/DiaChiModel.js` — `insertWithId`, `update`; `backend/src/models/san/xaModel.js` — `getById` |
| Validator | `backend/src/validators/khachhang/accountValidator.js` (+ `.test.js`) — `validateCustomerProfileUpdate`, `validateCustomerPasswordUpdate`, `validateCustomerAddress` |
| Shared | `backend/src/shared/utils/dateOnly.js` (`formatDateOnly`), `backend/src/shared/utils/codeGenerator.js` (`nextCodeWithLock`), `backend/src/shared/errors/AppError.js` |
| Frontend | `frontend/src/pages/khachhang/HoSo.jsx` (trước là `TaiKhoan.jsx`), `frontend/src/pages/khachhang/Dashboard.jsx` (dashboard bọc — UC-KH-TAIKHOAN-03), `frontend/src/hooks/useKhachHangProfile.js`, `frontend/src/services/khachhang/accountService.js`, `frontend/src/hooks/useTinhOptions.js`, `frontend/src/hooks/useXaOptions.js`, `frontend/src/components/common/PasswordInput.jsx`, `frontend/src/layouts/CustomerLayout.jsx` (link “Xin chào, …” + icon mobile), `frontend/src/routes/AppRoutes.jsx`, `frontend/src/routes/ProtectedRoute.jsx` (customer → `/login`), `frontend/src/contexts/AuthContext.jsx` (`capNhatUser`), `frontend/src/config/axiosClient.js` (401 từ `/auth/customer/*` → `/login`) |

## §10. Tiêu chí nghiệm thu

- [ ] Given token `customer`, When `GET /api/auth/customer/profile`, Then `200`, có `KH_Ma/KH_Ten/KH_Email/KH_SDT/KH_GioiTinh/KH_NgaySinh/diaChi`, **không** có `kh_hashpass`.
- [ ] Given không gửi token (hoặc token `hotel`), Then `401` (hoặc `403`) — không đọc được hồ sơ người khác.
- [ ] Given `PUT .../profile` với SĐT `0912345678`, Then `200`, DB `khachhang.kh_sdt` đổi; tên mới hiện trên header ngay.
- [ ] Given SĐT `abc`, Then `422` field `KH_SDT`; Given tên rỗng, Then `422` field `KH_Ten`.
- [ ] Given ngày sinh `2003-05-16`, Then lưu `date` đúng, đọc lại đúng `2003-05-16` (không lệch 1 ngày).
- [ ] Given mật khẩu hiện tại sai, Then `422` field `currentPassword`; đúng thì đăng nhập bằng mật khẩu mới được, mật khẩu cũ bị từ chối.
- [ ] Given khách chưa có `dc_ma`, When lưu địa chỉ, Then sinh 1 dòng `dia_chi` (`DC_` 9 ký tự) và gán `khachhang.dc_ma`; lưu lần 2 không sinh dòng mới.
- [ ] Given `XA_Ma` không tồn tại, Then `422` field `XA_Ma` (không trả lỗi FK thô của PostgreSQL).
- [ ] Given chưa đăng nhập mở `/tai-khoan/ho-so`, Then chuyển `/login`; Given role khác, Then chuyển `/`.
- [ ] Given màn hình 320 / 375 / 768 / 1024 / 1920 / 2560 / 3440px, Then form 1 cột (mobile) → nhiều cột, không cuộn ngang, nút hiện trạng thái “Đang lưu…”.
- [ ] Given mạng lỗi, Then trang có skeleton, khối lỗi + “Thử lại”, thông báo riêng cho từng thẻ.
- [ ] Không đổi khoá chính, không thêm thư viện, không đổi `.env`; `npm test`, eslint file đã sửa, `npm run build` đều qua.

## §11. Chênh lệch với code hiện tại

- **Không cần migration**: mọi cột dùng ở đây đã có trong `khachhang` (`kh_ten`, `kh_sdt`, `kh_gioitinh`, `kh_ngaysinh`, `dc_ma`) và `dia_chi`.
- `ProtectedRoute` trước đây chỉ biết `/admin/login` và `/hotel/login`; đã thêm nhánh `customer → /login` (bắt buộc để bảo vệ `/tai-khoan`).
- Trang hồ sơ đổi tên `TaiKhoan.jsx` → `HoSo.jsx` và chuyển từ `/tai-khoan` (bọc `CustomerLayout`) sang `/tai-khoan/ho-so`
  trong dashboard khách (UC-KH-TAIKHOAN-03); nội dung 3 thẻ giữ nguyên.
- `DiaChiModel.create` (luồng khách sạn) sinh mã ngẫu nhiên `DC_ + 6 số`; luồng khách hàng dùng `insertWithId` +
  `nextCodeWithLock` để mã tuần tự, không trùng khoá chính. `create` giữ nguyên, không refactor luồng khách sạn.
- Ý nghĩa `kh_gioitinh`: DB là `boolean` và chưa nơi nào dùng, quy ước ở đây **`true` = Nam, `false` = Nữ** (xem §12).
- Email không cho sửa (là tài khoản đăng nhập + unique index); muốn đổi email phải làm luồng xác thực riêng.
- `axiosClient` trước đây mặc định 401 → `/admin/login`. Đã sửa: request tới `/auth/customer/*` luôn về `/login`,
  vì StrictMode gọi 2 request song song nên request thứ hai thấy `user` đã bị request đầu xoá và rơi về `/admin/login`.
- Chưa có ảnh đại diện, chưa xoá tài khoản. Lịch sử đặt phòng nay ở UC-KH-TAIKHOAN-03 (`/tai-khoan/don-hang`).

## §12. Câu hỏi mở

- Quy ước `kh_gioitinh`: `true` = Nam, `false` = Nữ — cần xác nhận nếu sau này có nhập liệu khác (CDM chỉ ghi kiểu boolean).
- Cần chốt sau (chưa làm): đổi email cần xác thực, xoá tài khoản, đăng xuất mọi thiết bị khi đổi mật khẩu.
