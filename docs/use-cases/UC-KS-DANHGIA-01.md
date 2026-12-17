# UC-KS-DANHGIA-01 — Đánh giá sao của khách sạn do hệ thống tự tính (khóa nhập)

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-DANHGIA-01` |
| Actor | `khachsan` (hồ sơ khách sạn), `admin` (xem danh sách khách sạn) |
| API | `GET /api/auth/profile/:id`, `PUT /api/auth/profile/:id` (không nhận `ks_danhgia`) |
| Màn hình | `/hotel/thong-tin-khach-san`, `/admin/thong-tin-khach-san` |
| Quy tắc liên quan | `BE-SV-01..07`, `BE-VAL-01..06`, `DB-RO-01..07`, `FE-RSP-01..18`, `E2E-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn xem được điểm đánh giá sao của mình nhưng **không nhập/sửa được**; điểm do hệ thống tự tính từ nhận xét thật của khách (trung bình sao đánh giá **phòng** — `DG-04`).

## §2. Tiền điều kiện

- Đã đăng nhập: `khachsan` xem hồ sơ của mình, `admin` xem danh sách/chi tiết khách sạn.
- Cột `khachsan.ks_danhgia` tồn tại; giá trị mặc định `0` khi chưa có điểm thật.

## §3. Hậu điều kiện

- Ô **Đánh giá (Sao)** ở hồ sơ khách sạn là **chỉ đọc**: có icon ổ khóa + ghi chú “Hệ thống tự tính”, không có input, không gửi lên khi lưu hồ sơ.
- Danh sách khách sạn của admin hiển thị điểm kèm icon khóa và tooltip “Đánh giá do hệ thống tự tính, không chỉnh sửa được”.
- Gọi `PUT /api/auth/profile/:id` kèm `ks_danhgia`/`KS_DanhGia` ⇒ trường đó bị **bỏ qua**, không ghi vào DB; các trường hợp lệ khác vẫn cập nhật bình thường.
- Không thêm dữ liệu đánh giá giả: chưa có điểm thật thì hiển thị `0.00` (theo giá trị DB), không tự sinh số khác.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `KS_Ten` | chuỗi | Có | 1–50 ký tự sau trim |
| `KS_Email` | chuỗi | Có | đúng định dạng email |
| `KS_SDT` | chuỗi | Không | `^[0-9+\-]{9,14}$` nếu có |
| `password` | chuỗi | Không | không rỗng nếu được gửi |
| `ks_danhgia`, `KS_DanhGia` | số | Không | **bị bỏ qua** — hệ thống tự tính |

## §5. Dữ liệu ra

`GET /api/auth/profile/:id` trả `ks_danhgia` chỉ để hiển thị:

```json
{
  "data": {
    "ks_ma": "KS0000001",
    "ks_ten": "Khách sạn châu âu",
    "ks_danhgia": "0.00"
  },
  "message": "Lấy hồ sơ thành công"
}
```

`PUT /api/auth/profile/:id` với body có `ks_danhgia` trả hồ sơ **không đổi** điểm đánh giá.

## §6. Luồng chính

1. Khách sạn mở `/hotel/thong-tin-khach-san`: ô **Đánh giá (Sao)** hiện giá trị `ks_danhgia` (hoặc `0.00`), kèm icon khóa và ghi chú “Hệ thống tự tính”.
2. Khách sạn sửa tên/email/sđt/mật khẩu rồi bấm lưu: FE chỉ gửi các trường đó.
3. BE validate theo whitelist, cập nhật `khachsan.ks_ten`, `ks_email`, `ks_sdt`, `ks_hashpass`; **không** đụng `ks_danhgia`.
4. Admin mở `/admin/thong-tin-khach-san`: danh sách hiển thị điểm sao kèm icon khóa, không có thao tác sửa điểm.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Client tự gửi `ks_danhgia` trong body | Bỏ qua trường này, không lỗi, không ghi DB |
| A2 | `ks_danhgia` đang `NULL` | Hiển thị `0.00` nhưng không ghi lại DB |
| A3 | Admin xem chi tiết khách sạn | Dùng `HotelProfile isReadOnly` ⇒ cùng giao diện chỉ đọc |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | Thiếu `KS_Ten`, email sai, sđt sai | `Dữ liệu không hợp lệ` + `errors[]` |
| E2 | 401 | `UNAUTHORIZED` | Không có/sai token | `Chưa đăng nhập` |
| E3 | 403 | `FORBIDDEN` | Không phải role `hotel` | `Không có quyền truy cập` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachsan/authRoutes.js` (`PUT /profile/:id`) |
| Controller | `backend/src/controllers/khachsan/authController.js` (`updateProfile`) |
| Service | `backend/src/services/khachsan/authService.js` (`updateProfile`: payload whitelist) |
| Validator | `backend/src/validators/khachsan/authValidator.js` (`validateHotelProfileUpdate`) |
| Model | `backend/src/models/khachsan/khachSanModel.js` (`updateProfile`: chỉ SET tên/email/sđt/hash) |
| FE trang | `frontend/src/pages/hotel/HotelProfile.jsx` (ô đánh giá chỉ đọc + khóa) |
| FE admin | `frontend/src/pages/admin/AdminHotelManagement.jsx` (điểm sao kèm icon khóa) |
| Test | `backend/src/validators/khachsan/authValidator.test.js` |

## §10. Tiêu chí nghiệm thu

- [ ] Given hồ sơ khách sạn, Then ô **Đánh giá (Sao)** không có input, có icon khóa + “Hệ thống tự tính”.
- [ ] Given gửi `PUT /api/auth/profile/:id` kèm `ks_danhgia: 5`, Then response và DB giữ nguyên điểm cũ.
- [ ] Given `ks_danhgia` là `NULL`, Then UI hiện `0.00`, không ghi đè DB.
- [ ] Given admin xem danh sách, Then điểm sao có tooltip “hệ thống tự tính”, không có nút sửa điểm.
- [ ] Given 320 / 768 / 1024 / 1920 / 2560px, Then ô đánh giá không tràn, không cuộn ngang.
- [ ] `npm test` (backend) và `npm run build` (frontend) qua.

## §11. Chênh lệch với code hiện tại

- Trước đây ô đánh giá chỉ hiện số, không nói rõ vì sao không sửa được; nay thêm icon khóa + ghi chú.
- Trước đây validator đã whitelist nên `ks_danhgia` bị bỏ qua **âm thầm**, chưa có test; nay ghi rõ trong tài liệu và thêm test.
- **16/12/2026**: đã có nguồn tính điểm — `DG-04`: `ks_danhgia = ROUND(AVG(danhgiaphong.dgp_sao), 2)` của đánh giá **phòng** thuộc khách sạn, app tự `UPDATE` trong transaction khi khách gửi nhận xét (`UC-KH-DANHGIA-01`). Khách sạn vẫn không nhập được trường này.
- **16/12/2026 (đợt 2)**: `diem_vesinh`, `diem_phucvu`, `diem_dichvu` là điểm **tính lúc đọc**, **không** ghi vào `khachsan` và **không** trộn vào `ks_danhgia` (`DG-15`).
- Không đổi schema, không đổi route, không đổi format response.

## §12. Câu hỏi mở

- Điểm `ks_danhgia` chỉ tính từ **đánh giá phòng**; đánh giá dịch vụ hiển thị trung bình riêng ở `/hotel/danh-gia` (`DG-06`) — có cần gộp cả dịch vụ vào điểm khách sạn không?
- Dữ liệu seed cũ `KS00000002 = 4.50` chưa phải điểm thật; đã đề xuất SQL đưa về `0`, **chờ người dùng chạy**.
