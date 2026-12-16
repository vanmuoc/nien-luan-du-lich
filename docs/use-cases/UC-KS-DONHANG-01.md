# UC-KS-DONHANG-01 — Khách sạn xem đơn đặt phòng

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-DONHANG-01` |
| Actor | `khachsan` (role `hotel`) |
| API | `GET /api/dat-phong-ks`, `GET /api/dat-phong-ks/:hdksMa` |
| Màn hình | `/hotel/dat-phong`, `/hotel/dat-phong/:hdksMa` |
| Quy tắc liên quan | `BE-AUTH-10`, `SEC-10`, `FE-PAG-01..14`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn đăng nhập xem danh sách đơn khách đặt (phân trang phía server, mới nhất trước) và mở chi tiết một đơn để biết phòng, khung giờ, ngày, dịch vụ kèm số suất, giá khách sạn nhận.

## §2. Tiền điều kiện

- JWT `role = "hotel"`; `ks_ma` **lấy từ token** (`getHotelId`), không nhận từ query/body (`SEC-10`).
- Có đơn trong `hoadonkhachsan` với `ks_ma` đó.

## §3. Hậu điều kiện

- Chỉ đọc, không ghi. Đơn của khách sạn khác trả `404`.

## §4. Dữ liệu vào

`GET /api/dat-phong-ks`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `page` | int | không | ≥ 1 |
| `pageSize` | int | không | 1..100 |
| `ttd` | string | không | Mã trong bảng `trangthaidon` (hiện chỉ `TTD01 = Đã đặt`); sai định dạng ⇒ 422 |
| `q` | string | không | ≤ 50 ký tự — tìm theo mã đơn, tên khách, SĐT |

`GET /api/dat-phong-ks/:hdksMa` — mã đơn 1..10 ký tự `[A-Za-z0-9_]`.

## §5. Dữ liệu ra

Cùng shape với UC-KH-TAIKHOAN-03 §5; mỗi dòng có thêm `hdks_email`. Chi tiết có thêm `hdks_ghichu` và `lichSuTrangThai`.

Riêng bản của khách sạn **trả đủ**: `phong[].phong_ten`, `phong[].phong_so` và
`phong[]/dichVu[].giathue` (giá khách sạn nhận) — API của khách đã ẩn ba trường này
(UC-KH-DATPHONG-03 §5).

## §6. Luồng chính

1. Khách sạn mở menu **Đơn đặt phòng** (`/hotel/dat-phong`).
2. Hook gọi `GET /api/dat-phong-ks?page&pageSize&ttd&q`, hiện bảng thẻ đơn: mã, khách + SĐT, ngày nhận–trả, tổng tiền, trạng thái.
3. Bấm một đơn → `/hotel/dat-phong/:hdksMa` hiện chi tiết dùng chung `components/datphong/ChiTietDon.jsx`.
4. Đổi trang/lọc ghi vào query string, tải lại phía server.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Chưa có đơn | Trạng thái rỗng "Khách sạn chưa có đơn đặt phòng nào" |
| A2 | Lọc trạng thái không có kết quả | Danh sách rỗng + dòng "Không có đơn phù hợp với bộ lọc." |
| A3 | Đơn của khách sạn khác | `404 NOT_FOUND` |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/hết hạn token | "Vui lòng đăng nhập" |
| E2 | 403 | `FORBIDDEN` | Không phải role `hotel` | "Bạn không có quyền thực hiện" |
| E3 | 404 | `NOT_FOUND` | Mã đơn không tồn tại/không thuộc khách sạn | "Không tìm thấy đơn" |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachsan/datPhongKSRoutes.js` — mount `/api/dat-phong-ks` |
| Controller | `backend/src/controllers/khachsan/datPhongKSController.js` |
| Service | `backend/src/services/khachsan/datPhongKSService.js` |
| Model | `backend/src/models/khachhang/datPhongModel.js` (dùng chung truy vấn danh sách/chi tiết) |
| Validator | `backend/src/validators/khachhang/datPhongValidator.js` |
| Frontend | `pages/hotel/DatPhong.jsx`, `pages/hotel/ChiTietDatPhong.jsx`, `services/khachsan/datPhongService.js`, `hooks/useChiTietDonDatPhong.js`, `components/datphong/ChiTietDon.jsx`, menu ở `pages/hotel/Dashboard.jsx` |

## §10. Tiêu chí nghiệm thu

- [ ] Menu khách sạn có **Đơn đặt phòng**; trang mở được, phân trang server.
- [ ] Lọc theo trạng thái và tìm theo mã đơn/tên khách/SĐT hoạt động; đổi lọc về trang 1.
- [ ] Chi tiết hiện đủ dòng phòng (ngày, khung giờ, số lượng, giá khách trả, giá khách sạn nhận) và dòng dịch vụ.
- [ ] Không tràn ngang 320px → 2560px.

## §11. Chênh lệch với code hiện tại

- Trước đây khách sạn **không có** màn đơn đặt phòng nào; `hoadonkhachsan` luôn 0 dòng.
- Chưa có thao tác đổi trạng thái (chốt: "Hoàn thành khi khách đánh giá" — làm sau).

## §12. Câu hỏi mở

- Không có.
