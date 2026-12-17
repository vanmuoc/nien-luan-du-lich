# UC-KS-THONGBAO-01 — Khách sạn nhận và đọc thông báo từ quản trị sàn

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-THONGBAO-01` |
| Actor | `khachsan` |
| API | `GET /api/thong-bao-ks` (hộp thư), `GET /api/thong-bao-ks/chua-doc` (đếm chưa đọc), `GET /api/thong-bao-ks/:id`, `PATCH /api/thong-bao-ks/:id/da-xem`, `PATCH /api/thong-bao-ks/da-xem-tat-ca` |
| Màn hình | `/hotel/thong-bao` — menu **Thông báo và kiến nghị** |
| Quy tắc liên quan | `BE-AUTH-10`, `BE-SV-04`, `BE-SQL-01/04`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `FE-NT-01..04` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn xem các thông báo quản trị sàn đã gửi cho mình (kèm nhiều ảnh, nhiều tệp), lọc/tìm kiếm, mở chi tiết và đánh dấu đã đọc từng thông báo hoặc tất cả.

## §2. Tiền điều kiện

- Đăng nhập role `hotel`; `ks_ma` lấy từ token (`getHotelId(req)`), không nhận từ client.
- DB dev đã có 4 bảng `thongbao_admin*` (migration `002_create_thongbao_admin.sql`); từ nay thay đổi CSDL do người dùng chạy (`DB-RO-01..07`).
- Có ít nhất 1 dòng `thongbao_admin_ks` trỏ tới `ks_ma` của khách sạn (do admin gửi — `UC-ADM-THONGBAO-01`).

## §3. Hậu điều kiện

- Danh sách chỉ chứa thông báo gửi cho đúng khách sạn đang đăng nhập, mới nhất trước.
- `PATCH /:id/da-xem`: `tbaks_daxem = true`, `tbaks_thoidiemxem` chỉ ghi lần đầu (COALESCE), không đổi khi đọc lại.
- `PATCH /da-xem-tat-ca`: mọi bản ghi `tbaks_daxem = false` của khách sạn chuyển `true`; trả số dòng đã cập nhật.
- Số chưa đọc trong trang giảm/không còn; nút "Đánh dấu tất cả đã đọc" bị vô hiệu khi số chưa đọc = 0.

## §4. Dữ liệu vào

`GET /api/thong-bao-ks?page&pageSize&q&trangThai`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `page`, `pageSize` | số | Không | mặc định 1 / 20; `pageSize` tối đa 100 |
| `q` | chuỗi | Không | ≤ 50 ký tự; tìm trong tiêu đề + nội dung |
| `trangThai` | chuỗi | Không | `all` (mặc định) / `read` / `unread` |

`GET|PATCH /:id...`: `id` ≤ 10 ký tự. Không nhận `ks_ma` từ client.

## §5. Dữ liệu ra

```json
{
  "data": [
    {
      "tba_ma": "TBA0000002",
      "tba_tieude": "Lịch bảo trì hệ thống tháng 12",
      "tba_noidung": "Kính gửi quý khách sạn,...",
      "tba_thoidiem": "2026-12-13T03:38:47.877Z",
      "tbaks_ma": "TBAKS00002",
      "tbaks_daxem": false,
      "tbaks_thoidiemxem": null,
      "ten_san": "sàn cam",
      "so_hinh": 2,
      "so_tep": 1,
      "anh_dai_dien": "/uploads/thongbao/thongbao-hinh-....png"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

- `GET /chua-doc` → `{ "data": { "so_chua_doc": 3 } }`.
- `GET /:id` trả thêm `hinh_anh[]`, `tep_dinh_kem[]` (cùng cấu trúc như UC admin).
- `PATCH /:id/da-xem` → `{ "data": { "tbaks_ma", "tbaks_daxem": true, "tbaks_thoidiemxem" }, "message": "Đã đánh dấu đã đọc" }`.
- `PATCH /da-xem-tat-ca` → `{ "data": { "so_da_cap_nhat": n }, "message": "Đã đánh dấu tất cả là đã đọc" }`.

## §6. Luồng chính

1. Vào `/hotel/thong-bao`: tiêu đề trang, nút **Đánh dấu tất cả đã đọc**, badge `n thông báo chưa đọc` (ẩn khi 0), tổng số thông báo, ô tìm kiếm, 3 nút lọc **Tất cả / Chưa đọc / Đã đọc**.
2. Danh sách tải phân trang server 20/trang, mỗi dòng có ảnh đại diện (fallback chữ viết tắt), tiêu đề, thời điểm, sàn gửi, nội dung rút gọn, số ảnh/tệp; dòng chưa đọc có viền nhấn + nhãn **Chưa đọc**.
3. Đổi từ khoá hoặc bộ lọc ⇒ danh sách về trang 1; tải lại đúng tham số `trangThai`.
4. Bấm một dòng: mở drawer chi tiết, gọi `GET /:id`; nếu `tbaks_daxem = false` thì gọi `PATCH /:id/da-xem`, cập nhật badge chưa đọc và tải lại danh sách.
5. Chi tiết hiển thị tiêu đề, thời điểm, sàn gửi, nhãn **Đã đọc**, nội dung giữ xuống dòng, lưới ảnh (bấm mở tab mới), danh sách tệp kèm dung lượng và biểu tượng theo loại.
6. Bấm **Đánh dấu tất cả đã đọc**: gọi `PATCH /da-xem-tat-ca`, toast số đã cập nhật, badge về 0, danh sách tải lại.
7. Chuyển trang / đổi số dòng: giữ nguyên bộ lọc và từ khoá trên URL.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Hộp thư rỗng | Trạng thái rỗng "Chưa có thông báo nào từ quản trị sàn." |
| A2 | Lọc/tìm không khớp | "Không có thông báo phù hợp với bộ lọc." |
| A3 | Không còn thông báo chưa đọc | Nút "Đánh dấu tất cả đã đọc" bị vô hiệu, badge ẩn |
| A4 | Mở lại thông báo đã đọc | Không gọi lại PATCH; `tbaks_thoidiemxem` giữ nguyên |
| A5 | Thông báo không có tệp | Chi tiết ghi "Thông báo không có tệp đính kèm." |
| A6 | Ảnh đại diện lỗi/không có | `ImageThumb` hiện chữ viết tắt từ tiêu đề |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | `trangThai` lạ, `q` > 50 ký tự, `id` rỗng/> 10 | `Trạng thái lọc không hợp lệ` / `Từ khoá tìm kiếm tối đa 50 ký tự` |
| E2 | 404 | `NOT_FOUND` | Mã không tồn tại **hoặc** thuộc khách sạn khác | `Không tìm thấy thông báo` |
| E3 | 401/403 | `UNAUTHORIZED` / `FORBIDDEN` | Thiếu/sai token, role khác `hotel` | theo `errorHandler` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Model | `backend/src/models/khachsan/thongBaoKSModel.js` (`getPageForHotel`, `getDetail`, `markRead`, `markAllRead`, `countUnread`) |
| Service | `backend/src/services/khachsan/thongBaoKSService.js` (`getPage`, `getDetail`, `markRead`, `markAllRead`, `getUnreadCount`) |
| Validator | `backend/src/validators/khachsan/thongBaoKSValidator.js` (`validateThongBaoKSId`, `validateThongBaoKSListQuery`) |
| Controller | `backend/src/controllers/khachsan/thongBaoKSController.js` |
| Route | `backend/src/routes/khachsan/thongBaoKSRoutes.js` + mount `/api/thong-bao-ks`; route tĩnh `/chua-doc`, `/da-xem-tat-ca` đặt trước `/:id` |
| FE Service | `frontend/src/services/khachsan/thongBaoKSService.js` |
| FE Hook | `frontend/src/hooks/usePagedList.js` (`paramKey` mặc định, `params: { trangThai }`), `useDebouncedValue.js` |
| FE Component | `frontend/src/components/thongbao/ThongBaoDetailDrawer.jsx`, `components/common/ImageThumb.jsx`, `components/common/Pagination.jsx` |
| FE Page | `frontend/src/pages/hotel/ThongBao.jsx` |
| FE Route/Menu | `frontend/src/routes/HotelRoutes.jsx` (`thong-bao`, lazy + Suspense), `frontend/src/pages/hotel/Dashboard.jsx` (mục "Thông báo và kiến nghị") |

Không có UI trả lời/phản hồi — đúng quyết định một chiều.

## §10. Tiêu chí nghiệm thu

- [x] Given khách sạn A đăng nhập, When mở `/hotel/thong-bao`, Then chỉ thấy thông báo có bản ghi nhận của A (`WHERE k.ks_ma = token.ks_ma`).
- [x] Given admin vừa gửi 1 thông báo, When khách sạn mở danh sách, Then thấy dòng chưa đọc + badge "1 thông báo chưa đọc" (đã kiểm qua giao diện và API).
- [x] Given mở chi tiết thông báo chưa đọc, When drawer tải xong, Then `tbaks_daxem = true`, badge giảm, dòng mất nhãn "Chưa đọc" (đã kiểm).
- [x] Given bấm "Đánh dấu tất cả đã đọc", Then `so_da_cap_nhat` đúng, badge 0, nút bị vô hiệu.
- [x] Given lọc `read`/`unread`, Then danh sách và `meta.total` đúng theo trạng thái; đổi bộ lọc về trang 1.
- [x] Given 2 ảnh + 1 PDF, When mở chi tiết, Then hiện `Hình ảnh (2)`, `Tệp đính kèm (1)`, tệp hiện tên + dung lượng, mở được `/uploads/thongbao/...`.
- [x] Given mã của khách sạn khác, When gọi `GET/PATCH`, Then `404` (không lộ nội dung, không đánh dấu hộ).
- [x] Given role `admin` gọi API khách sạn, Then `403`.
- [x] Danh sách phân trang server, thanh phân trang hiện cả khi rỗng (`0–0 / 0`); xoá/thay đổi dữ liệu không phá trang hiện tại.
- [x] Không tràn ngang ở 320 / 375 / 768 / 1024 / 1440 / 2560 / 3440px (đo `scrollWidth = clientWidth` trong iframe cùng origin); popup chi tiết **nổi giữa** `max-w-[min(92vw,760px)]` cao theo nội dung (trần 80dvh), cuộn dọc.
- [x] Route lazy + Suspense; header hiện đúng "Thông báo và kiến nghị".

## §11. Chênh lệch với code hiện tại

- Chưa có badge số chưa đọc cạnh menu sidebar; số chưa đọc chỉ hiện trong trang hộp thư.
- Không có thông báo đẩy/email khi admin gửi; khách sạn phải vào trang để xem.
- DB dev chỉ có 1 khách sạn nên chưa đo được cách ly dữ liệu giữa 2 khách sạn thật; điều kiện `ks_ma` đã nằm trong mọi câu SQL của model.

## §12. Câu hỏi mở

- Không còn câu hỏi chặn. Đã chốt 13/12/2026: một chiều admin → khách sạn, không trả lời; mở chi tiết tự đánh dấu đã đọc; có đánh dấu tất cả; lọc tất cả/đã đọc/chưa đọc.
- Cần chốt sau (không chặn): có cần hiện badge chưa đọc trên sidebar không; có cần giữ thông báo đã đọc vô thời hạn không.
