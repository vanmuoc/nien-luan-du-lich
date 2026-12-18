# UC-KS-DONHANG-01 — Khách sạn xem đơn đặt phòng

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-DONHANG-01` |
| Actor | `khachsan` (role `hotel`) |
| API | `GET /api/dat-phong-ks`, `GET /api/dat-phong-ks/:hdksMa`, `POST /api/dat-phong-ks/:hdksMa/checkin`, `DELETE /api/dat-phong-ks/:hdksMa/checkin/:donVi` |
| Màn hình | `/hotel/dat-phong`, `/hotel/dat-phong/:hdksMa` |
| Quy tắc liên quan | `BE-AUTH-10`, `SEC-10`, `TT-03` (§7.21), `CI-01..CI-12` (§7.19), `FE-PAG-01..14`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn đăng nhập xem danh sách đơn khách đặt (phân trang phía server, mới nhất trước) và mở chi tiết một đơn để biết phòng, khung giờ, ngày, dịch vụ kèm số suất, giá khách sạn nhận.

## §2. Tiền điều kiện

- JWT `role = "hotel"`; `ks_ma` **lấy từ token** (`getHotelId`), không nhận từ query/body (`SEC-10`).
- Có đơn trong `hoadonkhachsan` với `ks_ma` đó **và đơn đã thật sự tồn tại**: `hdks_trangthai_tt = 'DA_THANH_TOAN'` (hoặc các trạng thái tiền khác ngoài `CHUA_THANH_TOAN`). Đơn tạm đang giữ chỗ **không** thuộc phạm vi màn này (`TT-03`).

## §3. Hậu điều kiện

- Chỉ đọc, không ghi. Đơn của khách sạn khác trả `404`.
- **Đơn tạm `CHUA_THANH_TOAN` không bao giờ xuất hiện** ở danh sách lẫn chi tiết: nó chỉ là phiên giữ phòng 2 phút, khách đóng hộp thoại là **xoá cứng** (`TT-03..TT-05`). Trong 2 phút đó khách sạn chỉ thấy ô `GIU_CHO` ở `/hotel/tra-cuu-phong`.
- Ngoại lệ: hai endpoint nhận phòng/huỷ nhận phòng (`CI-01..CI-12`) ghi table `checkin_hdks` của
  đúng khách sạn trong token; **không** đổi `hoadonkhachsan`, `chitiethd_*`, `phong_da_dat`,
  `phong_ton_ngay`.

## §4. Dữ liệu vào

`GET /api/dat-phong-ks`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `page` | int | không | ≥ 1 |
| `pageSize` | int | không | 1..100 |
| `ttd` | string | không | Mã trong bảng `trangthaidon` (hiện chỉ `TTD01 = Đã đặt`); sai định dạng ⇒ 422 |
| `q` | string | không | ≤ 50 ký tự — tìm theo mã đơn, tên khách, SĐT |

Đơn `hdks_trangthai_tt = 'CHUA_THANH_TOAN'` (đơn tạm giữ chỗ) **không** được trả về, kể cả khi
lọc `ttd=TTD01`; `total` của `meta` cũng không đếm chúng (`TT-03`).

`GET /api/dat-phong-ks/:hdksMa` — mã đơn 1..10 ký tự `[A-Za-z0-9_]`.

## §5. Dữ liệu ra

Cùng shape với UC-KH-TAIKHOAN-03 §5; mỗi dòng có thêm `hdks_email`. Chi tiết có thêm `hdks_ghichu` và `lichSuTrangThai`.

Riêng bản của khách sạn **trả đủ**: `phong[].phong_ten`, `phong[].phong_so` và
`phong[]/dichVu[].giathue` (giá khách sạn nhận) — API của khách đã ẩn ba trường này
(UC-KH-DATPHONG-03 §5).

Chi tiết của **khách sạn** còn có `phongVatLy[]` — mỗi **suất** (`pdd_donvi`) là một
phòng vật lý giữ nguyên cho mọi ngày/khung giờ của đơn, kèm `checkin` nếu khách đã tới
(`docs/use-cases/UC-KS-CHECKIN-01.md` §5.4). API của **khách** không có khoá này (`CI-12`).

### 5.1. Nhận phòng trong chi tiết đơn

`POST /api/dat-phong-ks/:hdksMa/checkin` body `{ suat: [{ donVi, soKhach }], ghiChu? }`
và `DELETE /api/dat-phong-ks/:hdksMa/checkin/:donVi` dùng đúng hợp đồng
`UC-KS-CHECKIN-01.md` §4.2–4.3 / §8. Khối giao diện nằm trong `ChiTietDon.jsx` (chỉ
`hienPhong = true`), gọi service `frontend/src/services/khachsan/checkinService.js`; không
thêm business rule vào component (`FE-CP-01`).

## §6. Luồng chính

1. Khách sạn mở menu **Đơn đặt phòng** (`/hotel/dat-phong`).
2. Hook gọi `GET /api/dat-phong-ks?page&pageSize&ttd&q`, hiện bảng thẻ đơn: mã, khách + SĐT, ngày nhận–trả, tổng tiền, trạng thái.
3. Bấm một đơn → `/hotel/dat-phong/:hdksMa` hiện chi tiết dùng chung `components/datphong/ChiTietDon.jsx`.
4. Khối **Phòng vật lý & nhận phòng** đọc `phongVatLy[]`: mỗi suất hiện phòng, khung giờ, trạng thái
   (“Đang ở · 2 khách · 07:02” / “Chờ nhận” / “Quá giờ chưa tới” / “Chưa thanh toán”); tick nhiều suất
   rồi **Nhận phòng** một lượt, hoặc **Huỷ nhận phòng** từng suất (`CI-10..CI-11`).
5. Đổi trang/lọc ghi vào query string, tải lại phía server.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Chưa có đơn | Trạng thái rỗng "Khách sạn chưa có đơn đặt phòng nào" |
| A2 | Lọc trạng thái không có kết quả | Danh sách rỗng + dòng "Không có đơn phù hợp với bộ lọc." |
| A3 | Đơn của khách sạn khác | `404 NOT_FOUND` |
| A4 | Đơn tạm đang giữ chỗ (khách đang mở QR) | Không có trong danh sách; mở thẳng URL chi tiết ⇒ `404`. Theo dõi qua ô `GIU_CHO` của `/hotel/tra-cuu-phong` (`TT-03`) |
| A5 | Khách chuyển tiền muộn (đơn tạm đã xoá) | Không có đơn nào để xem; khoản tiền nằm ở `/hotel/chuyen-tien-tre` (`UC-KS-CHUYENTIENTRE-01`) |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/hết hạn token | "Vui lòng đăng nhập" |
| E2 | 403 | `FORBIDDEN` | Không phải role `hotel` | "Bạn không có quyền thực hiện" |
| E3 | 404 | `NOT_FOUND` | Mã đơn không tồn tại/không thuộc khách sạn | "Không tìm thấy đơn" |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachsan/datPhongKSRoutes.js` — mount `/api/dat-phong-ks` (+ `POST/DELETE …/checkin`, `UC-KS-CHECKIN-01`) |
| Controller | `backend/src/controllers/khachsan/datPhongKSController.js`, `checkinKSController.js` |
| Service | `backend/src/services/khachsan/datPhongKSService.js`, `checkinKSService.js` |
| Model | `backend/src/models/khachhang/datPhongModel.js` (dùng chung truy vấn danh sách/chi tiết + `getChiTietDayDu` đọc `checkin_hdks`), `checkinKSModel.js` |
| Validator | `backend/src/validators/khachhang/datPhongValidator.js`, `khachsan/checkinKSValidator.js` |
| Frontend | `pages/hotel/DatPhong.jsx`, `pages/hotel/ChiTietDatPhong.jsx`, `services/khachsan/datPhongService.js` + `checkinService.js`, `hooks/useChiTietDonDatPhong.js`, `components/datphong/ChiTietDon.jsx`, menu ở `pages/hotel/Dashboard.jsx` |

## §10. Tiêu chí nghiệm thu

- [ ] Menu khách sạn có **Đơn đặt phòng**; trang mở được, phân trang server.
- [ ] Đơn tạm `CHUA_THANH_TOAN` **không** xuất hiện ở danh sách lẫn chi tiết; `meta.total` không đếm nó.
- [ ] Lọc theo trạng thái và tìm theo mã đơn/tên khách/SĐT hoạt động; đổi lọc về trang 1.
- [ ] Chi tiết hiện đủ dòng phòng (ngày, khung giờ, số lượng, giá khách trả, giá khách sạn nhận) và dòng dịch vụ.
- [ ] Chi tiết đơn của khách sạn có `phongVatLy[]` (mỗi suất một phòng vật lý + `checkin`), nhận phòng/huỷ nhận phòng được ngay trong khối này; API khách **không** có khoá đó.
- [ ] Không tràn ngang 320px → 2560px.

## §11. Chênh lệch với code hiện tại

- Trước đây khách sạn **không có** màn đơn đặt phòng nào; `hoadonkhachsan` luôn 0 dòng.
- Chưa có thao tác đổi trạng thái (chốt: "Hoàn thành khi khách đánh giá" — làm sau).
- Nhận phòng (18/12/2026) mới thêm `checkin_hdks`; không dùng `chitiettrangthai_hdks` để ghi
  “đã nhận phòng” vì bảng đó là lịch sử trạng thái **đơn**, không phải trạng thái **suất**.
- Chốt 18/12/2026 (`TT-03`): danh sách và chi tiết **loại** đơn `CHUA_THANH_TOAN` vì loại đơn đó
  chỉ là phiên giữ chỗ 2 phút và có thể bị xoá bất cứ lúc nào — hiện ra sẽ làm khách sạn tưởng có
  đơn thật. Tiền khách chuyển trễ xem ở `/hotel/chuyen-tien-tre`.

## §12. Câu hỏi mở

- Không có.
