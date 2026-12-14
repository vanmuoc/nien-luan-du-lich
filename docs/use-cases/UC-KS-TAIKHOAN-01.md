# UC-KS-TAIKHOAN-01 — Hiện/ẩn mật khẩu ở mọi ô nhập mật khẩu

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-TAIKHOAN-01` |
| Actor | `public` (đăng nhập/đăng ký admin + khách sạn), `khachsan` (hồ sơ khách sạn) |
| API | Không có API mới — chỉ thay đổi giao diện |
| Màn hình | `/admin/login`, `/admin/register`, `/hotel/login`, `/hotel/register`, `/hotel/thong-tin-khach-san` |
| Quy tắc liên quan | `FE-CP-01`, `FE-FRM-01..05`, `FE-UI-01`, `FE-RSP-01..18`, `FE-AR-01..03`, `E2E-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Người dùng kiểm tra được mật khẩu mình vừa gõ (hoặc xác nhận mật khẩu) bằng nút con mắt, đồng thời vẫn giữ mặc định che ký tự để không lộ mật khẩu trên màn hình.

## §2. Tiền điều kiện

- Trang đăng nhập/đăng ký mở được bình thường; form hồ sơ khách sạn đang ở chế độ sửa (`isReadOnly = false`).
- Không cần quyền mới, không cần dữ liệu mới.

## §3. Hậu điều kiện

- Mọi ô mật khẩu đều có nút **hiện/ẩn** riêng, mặc định ẩn (`type="password"`).
- Bấm nút: đổi sang `type="text"` để xem, bấm lại trở về `type="password"`; biểu tượng đổi giữa `visibility` và `visibility_off`, `aria-pressed` phản ánh trạng thái.
- Giá trị đã gõ **không bị mất** khi bật/tắt hiện mật khẩu; các nút khác của form không bị submit nhầm (`type="button"`).
- Không đổi hợp đồng API, không log hay lưu mật khẩu ở đâu khác.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `value`, `onChange`, `name` | props | Có | Lấy từ state form của trang cha, không đổi |
| `autoComplete` | chuỗi | Không | Đăng nhập `current-password`; đăng ký/hồ sơ `new-password` |
| `icon` | chuỗi | Không | Chỉ trang đăng nhập truyền `lock` để giữ icon bên trái |

## §5. Dữ liệu ra

Không có response API. JSX của ô mật khẩu gồm `<input>` + `<button type="button">` trong một khối `relative`; input luôn có `pr-11` để nút không đè chữ.

## §6. Luồng chính

1. Mở một trong các màn hình ở §0: mọi ô mật khẩu hiện dấu chấm và nút con mắt bên phải.
2. Bấm nút con mắt: ô chuyển sang chữ thường, biểu tượng thành `visibility_off`, `aria-label` = "Ẩn mật khẩu".
3. Bấm lại: ô che ký tự, biểu tượng về `visibility`, `aria-label` = "Hiện mật khẩu".
4. Gõ tiếp hoặc submit: giá trị đi qua `onChange`/`handleChange` của trang cha như trước.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Ô mật khẩu để trống (đổi mật khẩu ở hồ sơ) | Nút vẫn hoạt động, không bắt buộc, submit giữ nguyên hành vi cũ |
| A2 | Form đang gửi (`loading`/`saving`) | Nút vẫn bấm được nhưng không ảnh hưởng request đang chạy |
| A3 | Bàn phím | `Tab` tới nút, `Enter`/`Space` đổi trạng thái; có `focus-visible:ring` |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| — | — | — | Không có lỗi API riêng; lỗi đăng nhập/đăng ký giữ nguyên như trước | — |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| FE Component | `frontend/src/components/common/PasswordInput.jsx` (mới) |
| FE Page | `frontend/src/pages/auth/admin/Login.jsx`, `auth/admin/Register.jsx`, `auth/hotel/Login.jsx`, `auth/hotel/Register.jsx`, `pages/hotel/HotelProfile.jsx` |

## §10. Tiêu chí nghiệm thu

- [ ] Given mở `/admin/login` và `/hotel/login`, Then ô mật khẩu có nút con mắt, bấm hiện/ẩn đúng, giá trị không mất.
- [ ] Given mở `/admin/register` và `/hotel/register`, Then cả **Mật khẩu** và **Xác nhận mật khẩu** đều có nút riêng, bật/tắt độc lập.
- [ ] Given mở hồ sơ khách sạn ở chế độ sửa, Then **Mật khẩu mới** và **Xác nhận mật khẩu mới** đều có nút riêng.
- [ ] Given bấm nút con mắt, Then form không submit và không mất dữ liệu đã nhập.
- [ ] Given màn hình 320px, Then nút không đè chữ, không cuộn ngang.
- [ ] Given trình đọc màn hình, Then nút có `aria-label` "Hiện mật khẩu"/"Ẩn mật khẩu" và `aria-pressed`.

## §11. Chênh lệch với code hiện tại

- Trước đây các ô mật khẩu là `<input type="password">` thuần, không xem lại được nội dung.
- Nay dùng chung `PasswordInput`, giữ nguyên class Tailwind của từng trang (chỉ thêm `pr-11`) để giao diện không đổi ngoài nút con mắt.

## §12. Câu hỏi mở

- Không còn câu hỏi chặn. Đã chốt 13/12/2026: áp dụng cho **tất cả** ô mật khẩu hiện có (2 đăng nhập, 2 đăng ký, 2 ô đổi mật khẩu ở hồ sơ).
- Cần chốt sau (không chặn): có thêm kiểm tra độ mạnh mật khẩu / hiển thị CapsLock không.
