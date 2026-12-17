# UC-ADM-THONGBAO-01 — Quản trị sàn gửi thông báo cho khách sạn (nhiều ảnh + nhiều tệp)

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-ADM-THONGBAO-01` |
| Actor | `admin` |
| API | `GET /api/thong-bao-admin` (danh sách), `GET /api/thong-bao-admin/:id` (chi tiết), `POST /api/thong-bao-admin` (multipart), `DELETE /api/thong-bao-admin/:id` |
| Màn hình | `/admin/thong-bao` — menu cấp 1 **Thông báo** |
| Quy tắc liên quan | `BE-AUTH-10`, `BE-SV-04`, `BE-TX-01..03`, `BE-SQL-01/04`, `BE-UP-02/03/05/06`, `BE-GEN-04`, `EXT-02/04/08`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `FE-NT-01..04` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Quản trị sàn soạn một thông báo kèm **nhiều ảnh** và **nhiều tệp đính kèm**, gửi cho một hoặc nhiều khách sạn; theo dõi danh sách đã gửi và trạng thái từng khách sạn đã đọc hay chưa.

## §2. Tiền điều kiện

- Đăng nhập role `admin`; `stmdtl_ma` lấy từ token (`req.auth.id`), không nhận từ client.
- DB dev đã có 4 bảng mới: `thongbao_admin`, `thongbao_admin_ks`, `thongbao_admin_hinhanh`, `thongbao_admin_tepdinhkem` (tạo bằng migration `backend/db/migrations/002_create_thongbao_admin.sql`). Từ nay thay đổi CSDL do người dùng chạy (`DB-RO-01..07`).
- Có ít nhất 1 khách sạn trong bảng `khachsan` để chọn người nhận.
- Thư mục `backend/public/uploads/thongbao/` ghi được (middleware tự tạo).

## §3. Hậu điều kiện

- `thongbao_admin` có 1 dòng mã `TBA` + 7 số; `stmdtl_ma` là admin đang đăng nhập.
- `thongbao_admin_ks` có đúng 1 dòng/khách sạn nhận, mã `TBAKS` + 5 số, `tbaks_daxem = false`; khoá duy nhất `(tba_ma, ks_ma)` chặn trùng.
- `thongbao_admin_hinhanh` có 0..5 dòng mã `TBAH` + 6 số (thứ tự 1..n); `thongbao_admin_tepdinhkem` có 0..5 dòng mã `TBAT` + 6 số.
- File vật lý nằm trong `backend/public/uploads/thongbao/`, URL tĩnh `/uploads/thongbao/<file>`.
- Xoá thông báo: bảng con xoá theo `ON DELETE CASCADE`, file vật lý bị xoá theo; khách sạn không còn thấy thông báo.
- Danh sách tải lại đúng trang hiện tại; xoá dòng cuối của trang cuối thì lùi 1 trang.

## §4. Dữ liệu vào

`POST /api/thong-bao-admin` — `multipart/form-data`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `tba_tieude` | chuỗi | Có | trim; 1..200 ký tự |
| `tba_noidung` | chuỗi | Có | trim; 1..5000 ký tự; giữ xuống dòng |
| `ksMas` | chuỗi JSON mảng hoặc chuỗi phẩy | Có | 1..100 mã; tự bỏ trùng/rỗng; mọi mã phải tồn tại trong `khachsan` |
| `hinhAnh` | file, tối đa 5 | Không | jpeg/png/webp (MIME **và** phần mở rộng), ≤ 5MB/ảnh |
| `tepDinhKem` | file, tối đa 5 | Không | PDF/DOCX/XLSX (MIME **và** phần mở rộng), ≤ 10MB/tệp |

`GET /api/thong-bao-admin?page&pageSize&q` — `pageSize` mặc định 20, tối đa 100 (API-07); `q` ≤ 50 ký tự, tìm trong tiêu đề, nội dung và mã.

`DELETE /api/thong-bao-admin/:id` — `id` ≤ 10 ký tự.

## §5. Dữ liệu ra

Danh sách:

```json
{
  "data": [
    {
      "tba_ma": "TBA0000002",
      "tba_tieude": "Lịch bảo trì hệ thống tháng 12",
      "tba_noidung": "Kính gửi quý khách sạn,...",
      "tba_thoidiem": "2026-12-13T03:38:47.877Z",
      "stmdtl_ma": "ST00000002",
      "so_khach_san": 1,
      "so_da_xem": 0,
      "so_hinh": 2,
      "so_tep": 1,
      "anh_dai_dien": "/uploads/thongbao/thongbao-hinh-....png"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 2, "totalPages": 1 }
}
```

Chi tiết thêm `khach_san[]` (`tbaks_ma`, `ks_ma`, `ks_ten`, `ks_email`, `tbaks_daxem`, `tbaks_thoidiemxem`), `hinh_anh[]` (`tbah_ma`, `tbah_link`, `tbah_mota`, `tbah_sothutu`), `tep_dinh_kem[]` (`tbat_ma`, `tbat_ten`, `tbat_link`, `tbat_mime`, `tbat_kichthuoc`, `tbat_thoidiem`).

Tạo mới trả `201` + `{ "data": {...}, "message": "Gửi thông báo thành công" }`; xoá trả `204` không nội dung.

## §6. Luồng chính

1. Vào `/admin/thong-bao`: tiêu đề trang, nút **Soạn thông báo**, ô tìm kiếm, tổng số thông báo; danh sách tải phân trang server (20/trang).
2. Mỗi thẻ hiển thị ảnh đại diện (ảnh đầu tiên, fallback chữ viết tắt từ tiêu đề), tiêu đề, thời điểm, mã, nội dung rút gọn, `n khách sạn`, `Đã xem x/y`, `n hình`, `n tệp`; nút **Xem chi tiết** và **Xóa**.
3. Bấm **Soạn thông báo** mở drawer: nhập tiêu đề (đếm 0/200), nội dung (0/5000), chọn nhiều khách sạn, chọn tối đa 5 ảnh và 5 tệp.
4. Ô chọn khách sạn: danh sách phân trang server 20/trang, tìm theo tên/mã/email (debounce 300ms), nút **Tải thêm**, chip hiển thị các khách sạn đã chọn; đổi từ khoá không làm mất lựa chọn.
5. Chọn ảnh/tệp: kiểm ngay ở giao diện loại, dung lượng, số lượng, trùng tên; danh sách tệp đã chọn hiển thị tên + dung lượng, cho bỏ từng tệp.
6. Bấm **Gửi thông báo**: giao diện kiểm tiêu đề/nội dung/ít nhất 1 khách sạn, gửi `FormData` (tiêu đề, nội dung, `ksMas` JSON, các file).
7. Backend kiểm mã khách sạn tồn tại; mở transaction, sinh mã phiếu → người nhận → ảnh → tệp, `COMMIT`; lỗi giữa chừng `ROLLBACK` và xoá file vừa upload.
8. Thành công: đóng drawer, toast, tải lại danh sách (về trang 1 nếu đang ở trang khác).
9. Bấm **Xem chi tiết**: drawer nạp chi tiết, hiện nội dung, lưới ảnh (bấm mở tab mới), danh sách tệp (tên, dung lượng, biểu tượng theo loại, tải về), danh sách khách sạn nhận kèm nhãn **Đã đọc/Chưa đọc**.
10. Bấm **Xóa**: hộp xác nhận nêu tiêu đề + mã; đồng ý thì xoá phiếu, bảng con và file vật lý.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Không có ảnh/tệp | Tạo phiếu chỉ với tiêu đề + nội dung + người nhận; chi tiết ghi "Thông báo không có tệp đính kèm." |
| A2 | `ksMas` gửi trùng mã | Validator bỏ trùng trước khi kiểm/ghi, mỗi khách sạn chỉ 1 bản ghi nhận |
| A3 | Từ khoá không khớp | Trạng thái rỗng "Không có thông báo phù hợp với từ khoá." |
| A4 | Chưa có thông báo nào | Trạng thái rỗng "Chưa gửi thông báo nào." |
| A5 | Khách sạn chưa đọc hết | Nhãn `Đã xem x/y` màu trung tính; đọc hết thì đổi màu nhấn |
| A6 | Xoá dòng cuối của trang cuối | Danh sách lùi 1 trang (FE-PAG-06) |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | Thiếu tiêu đề/nội dung | `Bắt buộc nhập` |
| E2 | 422 | `VALIDATION_ERROR` | Tiêu đề > 200 hoặc nội dung > 5000 ký tự | `Không được vượt quá ... ký tự` |
| E3 | 422 | `VALIDATION_ERROR` | Không chọn khách sạn / > 100 khách sạn / mã > 10 ký tự | `Chọn ít nhất một khách sạn nhận thông báo` / `Mỗi lần gửi tối đa 100 khách sạn` |
| E4 | 422 | `VALIDATION_ERROR` | Mã khách sạn không tồn tại | `Khách sạn không tồn tại: ...` |
| E5 | 422 | `INVALID_FILE` | Ảnh > 5MB | `Mỗi ảnh tối đa 5MB` |
| E6 | 422 | `INVALID_FILE` | Sai loại tệp, quá 5 tệp/trường, sai tên trường hoặc tệp > 10MB | `File tải lên không hợp lệ` (tệp quá lớn: `File vượt quá dung lượng cho phép`) |
| E7 | 404 | `NOT_FOUND` | Mã không tồn tại khi xem/xoá | `Không tìm thấy thông báo` |
| E8 | 401/403 | `UNAUTHORIZED` / `FORBIDDEN` | Thiếu/sai token, role khác `admin` | theo `errorHandler` |

Mọi lỗi validate sau khi upload đều xoá file vừa nhận; lỗi transaction cũng vậy — không để rác trong `uploads/thongbao`.

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Migration | `backend/db/migrations/002_create_thongbao_admin.sql`, `002_create_thongbao_admin.down.sql` |
| Model | `backend/src/models/san/thongBaoAdminModel.js` (`getPage`, `getById`, `getRecipients`, `getImages`, `getFiles`, `findExistingHotelIds`, `insert`, `insertRecipient`, `insertImage`, `insertFile`, `remove`) |
| Service | `backend/src/services/san/thongBaoAdminService.js` (`getPage`, `getById`, `create`, `delete`, `assertHotelsExist`) |
| Validator | `backend/src/validators/san/thongBaoAdminValidator.js` (`validateThongBaoId`, `validateThongBaoListQuery`, `validateThongBaoBody`, `parseHotelIds`) |
| Controller | `backend/src/controllers/san/thongBaoAdminController.js` |
| Route | `backend/src/routes/san/thongBaoAdminRoutes.js` + mount `/api/thong-bao-admin` trong `backend/server.js` |
| Middleware | `backend/src/middlewares/upload.js` (`createAttachmentUpload`, `assertAttachmentSizes`, `cleanupUploadedFiles`) |
| FE Service | `frontend/src/services/san/thongBaoAdminService.js` |
| FE Hook | `frontend/src/hooks/usePagedList.js`, `useDebouncedValue.js`, `useKhachSanChon.js` |
| FE Component | `frontend/src/components/thongbao/AttachmentMultiInput.jsx`, `KhachSanChonNhieu.jsx`, `ThongBaoDetailDrawer.jsx`; `components/common/ImageThumb.jsx`; `components/common/Crud/CrudDrawer.jsx` (thêm prop `submitLabel`) |
| FE Page | `frontend/src/pages/admin/ThongBaoAdmin.jsx` |
| FE Route/Menu | `frontend/src/routes/AdminRoutes.jsx` (`thong-bao`, lazy + Suspense), `frontend/src/pages/admin/Dashboard.jsx` (mục cấp 1 "Thông báo") |

Không có UI riêng cho endpoint nội bộ — tất cả endpoint đều phục vụ trang trên.

## §10. Tiêu chí nghiệm thu

- [x] Given đăng nhập admin, When mở `/admin/thong-bao`, Then tải danh sách phân trang server; rỗng hiện "Chưa gửi thông báo nào."; lỗi hiện thông báo + nút Thử lại.
- [x] Given form có tiêu đề, nội dung, 1 khách sạn, When gửi, Then `201`, bản ghi `TBA…` xuất hiện đầu danh sách (đã kiểm qua API và qua giao diện thật).
- [x] Given 2 ảnh PNG + 1 PDF, When gửi, Then chi tiết hiện `Hình ảnh (2)` + `Tệp đính kèm (1)`; danh sách hiện `2 hình`, `1 tệp`; bấm ảnh/tệp mở đúng `/uploads/thongbao/...`.
- [x] Given một khách sạn đã mở thông báo, When admin xem chi tiết, Then danh sách người nhận hiện đúng `Đã đọc`/`Chưa đọc` và `Đã xem 1/1` ở thẻ.
- [x] Given 1 ảnh > 5MB hoặc tệp sai loại, When gửi, Then `422` và không còn file rác trong `uploads/thongbao` (middleware xoá toàn bộ file của request).
- [x] Given mã khách sạn không tồn tại, When gửi, Then `422` `Khách sạn không tồn tại: ...`, file vừa upload bị xoá.
- [x] Given đổi từ khoá, When tìm, Then danh sách về trang 1 và chỉ còn bản ghi khớp tiêu đề/nội dung/mã.
- [x] Given xoá thông báo, When xác nhận, Then `204`, bản ghi + bảng con + file vật lý bị xoá; danh sách tải lại.
- [x] Given role `hotel` gọi API admin, Then `403`; admin gọi API khách sạn cũng `403`.
- [x] Không tràn ngang ở 320 / 375 / 768 / 1024 / 1440 / 2560 / 3440px (`scrollWidth = clientWidth` đo trong iframe cùng origin); lưới thẻ 1 → 2 → 3 cột, popup chi tiết thông báo **nổi giữa** `max-w-[min(92vw,720px)]` cao theo nội dung (trần 80dvh), hộp thoại soạn trần 80% vùng nội dung còn lại (trừ sidebar; mobile 92% × 88%).
- [x] Route lazy + Suspense; menu "Thông báo" là mục cấp 1, tiêu đề header đổi đúng khi vào trang.

## §11. Chênh lệch với code hiện tại

- Ba bảng `thongbao_ks`, `thongbao_kdl`, `thongbao_nh` cũ (chiều khách sạn → sàn) **giữ nguyên**, không dùng cho luồng này; luồng mới chỉ thêm 4 bảng `thongbao_admin*`.
- DB dev chỉ có **1 khách sạn** `KS0000001`, nên chưa đo được tình huống nhiều người nhận thật (2+ khách sạn): phần chọn nhiều, đếm `x/y` và đánh dấu độc lập mới kiểm bằng 1 khách sạn + đọc code.
- Không có sửa/gửi lại thông báo sau khi gửi; muốn đổi phải xoá và gửi mới.
- Badge số chưa đọc trên sidebar khách sạn chưa làm (chỉ hiện trong trang hộp thư).

## §12. Câu hỏi mở

- Không còn câu hỏi chặn. Đã chốt 13/12/2026: chiều **Admin → Khách sạn** (không có trả lời); ảnh và tệp lưu 2 bảng con riêng; ảnh jpeg/png/webp ≤ 5MB, tài liệu PDF/DOCX/XLSX ≤ 10MB; tối đa 5 ảnh + 5 tệp/lần; admin chỉ xem trạng thái đã đọc, không phản hồi; mỗi khách sạn một bản ghi nhận để trạng thái độc lập.
- Cần chốt sau (không chặn): có cần dọn file khi thông báo quá cũ (chính sách lưu trữ) không; có cần gửi email/thông báo đẩy kèm không.
