# UC-KS-KHUNGGIO-01 — Quản lý khung giờ thuê, cảnh báo khung giờ chồng lấn

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-KHUNGGIO-01` |
| Actor | `khachsan` |
| API | `GET /api/khung-gio`, `GET /api/khung-gio/page`, `POST /api/khung-gio`, `PUT /api/khung-gio/:id`, `DELETE /api/khung-gio/:id` |
| Màn hình | `/hotel/khung-gio` — menu **Khung giờ thuê** |
| Quy tắc liên quan | `BE-SV-04`, `BE-VAL-01`, `BE-MD-01`, `BE-RES-01`, `FE-CP-01`, `FE-RSP-01..18`, `E2E-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn tự khai báo các khung giờ cho thuê phòng (theo ngày, qua đêm…) và **không lưu được
khung giờ chồng lên khung giờ đã có**, để mỗi khoảng giờ chỉ có một giá.

## §2. Tiền điều kiện

- Đăng nhập tài khoản khách sạn (`verifyToken` + `requireRole('hotel')`), có `ks_ma` từ token.
- Khung giờ luôn thuộc đúng khách sạn đang đăng nhập; không đọc/ghi chéo khách sạn khác.

## §3. Hậu điều kiện

- `phong_khung_gio` có thêm dòng mới (`kg_ma` sinh tự động `KG` + 8 chữ số) hoặc dòng đang sửa đổi
  `kg_ten`/`kg_checkin`/`kg_checkout`.
- Không có hai khung giờ nào của cùng khách sạn chồng nhau (kể cả phần qua đêm) — bảo đảm mỗi khoảng
  giờ chỉ một dòng giá.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `kg_ten` | chuỗi | Có | 1–50 ký tự, cắt khoảng trắng hai đầu |
| `kg_checkin` | giờ | Có | `HH:MM` hoặc `HH:MM:SS`, 00:00–23:59 |
| `kg_checkout` | giờ | Có | như trên; **nhỏ hơn** `kg_checkin` ⇒ khung qua đêm |
| `ks_ma` | chuỗi | — | Lấy từ token, không nhận từ body |

## §5. Dữ liệu ra

```json
{ "data": { "kg_ma": "KG00000004", "kg_ten": "Buổi sáng", "kg_checkin": "08:00:00", "kg_checkout": "12:00:00", "ks_ma": "KS00000002" }, "message": "..." }
```

Danh sách `GET /api/khung-gio` sắp `kg_checkin ASC, kg_ma ASC` để bảng giá công khai và bảng giá
phòng hiện cột theo thứ tự tăng dần.

## §6. Luồng chính

1. Mở `/hotel/khung-gio` → `GET /api/khung-gio/page?page&pageSize&q` (phân trang server), bảng hiện
   mã, tên, giờ check-in, giờ check-out.
2. Bấm **Thêm khung giờ** (hoặc **Sửa**) → drawer có 3 ô; dưới ô giờ có ghi chú: nhỏ hơn giờ trả phòng
   là khung qua đêm, và không được chồng khung giờ đang có.
3. Nhập tên + giờ → **Lưu** → `POST /api/khung-gio` (hoặc `PUT /api/khung-gio/:id`).
4. Validator kiểm định dạng (`422` nếu thiếu/sai giờ).
5. Service đọc toàn bộ khung giờ của khách sạn, dò chồng lấn bằng `timKhungGioChongNhau`:
   khung qua đêm tách thành `[vào, 24:00)` + `[00:00, ra)`, so theo khoảng nửa mở.
6. Không chồng ⇒ sinh `kg_ma`, ghi dòng (một transaction), trả dòng vừa lưu.
7. Giao diện đóng drawer, toast **Đã thêm khung giờ** / **Đã cập nhật khung giờ**, tải lại danh sách.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Sửa khung giờ, giữ nguyên giờ cũ | Bỏ qua chính nó khi dò (`boQuaKgMa = id`) nên **không** báo chồng; lưu bình thường |
| A2 | Hai khung giờ **chạm mép** (10:00 kết thúc, 10:00 bắt đầu) | Hợp lệ, lưu được (khoảng nửa mở) |
| A3 | Khung giờ mới nằm trọn trong khoảng trống (VD 14:00–16:00 khi có 08:30–10:30 và 11:00–13:30) | Lưu được |
| A4 | Xoá khung giờ chưa dùng trong bảng giá | Xoá được, danh sách tải lại |
| A5 | Khách sạn chưa có khung giờ nào | Danh sách rỗng có hướng dẫn thêm; mọi khung giờ hợp lệ đều lưu được |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | Thiếu tên/giờ, giờ sai dạng `HH:MM`, tên quá 50 ký tự | `Dữ liệu không hợp lệ` + lỗi từng ô |
| E2 | 409 | `CONFLICT` | Khung giờ mới chồng lên khung giờ đang có (kể cả phần qua đêm) | `Khung giờ bị chồng lấn: Khung giờ 09:00–10:00 chồng lên khung giờ "Ca sáng" (08:30–10:30). Chọn giờ khác hoặc sửa khung giờ đang có.` |
| E3 | 404 | `NOT_FOUND` | Sửa/xoá `kg_ma` không thuộc khách sạn đang đăng nhập | `Không tìm thấy khung giờ` |
| E4 | 409 | `FK_CONSTRAINT` | Xoá khung giờ đang được bảng giá dùng | `Không thể xóa khung giờ vì đang được dùng trong bảng giá` |
| E5 | 401 / 403 | `UNAUTHORIZED` / `FORBIDDEN` | Thiếu token hoặc không phải role `hotel` | — |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/san/khungGioRoutes.js` (`/api/khung-gio`) |
| Controller | `backend/src/controllers/san/khungGioController.js` |
| Service | `backend/src/services/san/khungGioService.js` — `create`, `update`, `assertKhongChongNhau`, `baoChongNhau` |
| Model | `backend/src/models/san/khungGioModel.js` — `getByKs`, `insert`, `update`, `findOwned` |
| Shared | `backend/src/shared/utils/khungGioChongNhau.js` (`chongNhau`, `timKhungGioChongNhau`, `gioNgan`) + `.test.js` |
| Validator | `backend/src/validators/san/khungGioValidator.js` — `validateKhungGioBody` |
| Frontend | `frontend/src/pages/hotel/KhungGioCRUD.jsx` (ghi chú dưới ô giờ), `frontend/src/components/common/Crud/CatalogCrud.jsx` (hiện lỗi server trong drawer), `frontend/src/services/san/khungGioService.js` |

## §10. Tiêu chí nghiệm thu

- [x] Given khách sạn có `08:30–10:30`, When thêm khung giờ `09:00–10:00`, Then `409` `CONFLICT`,
  message nêu đúng khung giờ bị đè (`"Ca sáng" (08:30–10:30)`), **không ghi dòng mới**.
- [x] Given khách sạn có khung qua đêm `18:00–06:00`, When thêm `05:00–07:00`, Then `409` (chồng phần
  05:00–06:00); When thêm `06:00–08:00`, Then lưu được (chạm mép).
- [x] Given khách sạn có `08:00–12:00`, When thêm `12:00–14:00`, Then lưu được.
- [x] Given khung giờ `08:00–08:00` (cả ngày 24 giờ), When thêm bất kỳ khung giờ trong ngày, Then `409`.
- [x] Given đang sửa chính khung giờ đó và giữ nguyên giờ, Then **không** báo chồng với bản cũ.
- [x] Given nhập giờ sai dạng (`8h30`) hoặc bỏ trống, Then `422` kèm lỗi đúng ô, không gọi service.
- [x] Given giao diện, When lưu bị chồng, Then drawer **không đóng**, hiện nguyên câu cảnh báo để sửa; form tự
  cuộn về đầu nên cảnh báo **không bị che** dù trước đó người dùng đã cuộn xuống cuối form
  (`CrudDrawer` — `role="alert"` + `scrollTo`).
- [x] Given dò chồng, Then chỉ đọc `phong_khung_gio` của đúng `ks_ma`, không ảnh hưởng khách sạn khác.

## §11. Chênh lệch với code hiện tại

- Trước thay đổi này **không có kiểm tra chồng lấn**: khách sạn lưu được `08:00–12:00` và `09:00–11:00`,
  bảng giá công khai sẽ có 2 cột giờ trùng khoảng, một ngày có thể khớp 2 dòng giá.
- Kiểm tra chỉ chạy khi **thêm/sửa**; dữ liệu cũ (nếu đã có khung giờ chồng) không bị quét lại và không
  bị chặn khi chỉ đổi tên.
- Chưa chặn tranh chấp đồng thời (2 request cùng lúc đều thấy danh sách cũ); không có ràng buộc DB cho
  khoảng giờ chồng nhau. Chấp nhận được vì khung giờ do một tài khoản khách sạn quản lý.
- Bảng giá công khai (`UC-KH-PHONG-01`) không đổi: vẫn sắp cột tăng dần theo giờ nhận phòng.

## §12. Câu hỏi mở

- Không còn câu hỏi chặn.
- Chốt 15/12/2026: khung giờ chồng lấn **chặn lưu** (`409`) và **nêu rõ khung giờ đang bị đè**, không chỉ
  cảnh báo suông; khung qua đêm tính theo phần giao nhau sau khi tách qua nửa đêm; chạm mép (10:00 kết
  thúc = 10:00 bắt đầu) vẫn hợp lệ; `checkin = checkout` hiểu là 24 giờ nên chồng với mọi khung.
