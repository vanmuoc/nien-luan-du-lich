# UC-KS-KIENNGHI-01 — Gửi, sửa, xóa và trao đổi kiến nghị với quản trị sàn

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-KIENNGHI-01` |
| Actor | `khachsan` |
| API | `GET /api/kien-nghi-ks`, `GET /api/kien-nghi-ks/chua-doc`, `GET /api/kien-nghi-ks/:id`, `POST /api/kien-nghi-ks`, `PUT /api/kien-nghi-ks/:id`, `POST /api/kien-nghi-ks/:id/tra-loi`, `DELETE /api/kien-nghi-ks/:id` |
| Màn hình | `/hotel/kien-nghi` (menu **Thông báo và kiến nghị → Kiến nghị**) |
| Quy tắc liên quan | `BE-SQL-04/06`, `BE-AUTH-10`, `BE-UP-02/05`, `FE-PAG-01..14`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn gửi kiến nghị kèm ảnh/tệp tới quản trị sàn, theo dõi trạng thái xử lý và trao đổi nhiều lượt trong cùng một phiếu; sửa/xóa được khi quản trị chưa phản hồi.

## §2. Tiền điều kiện

- Đã đăng nhập, JWT có `role = hotel`; `ks_ma` lấy từ token (`getHotelId`), không nhận từ client.
- Bảng `trang_thai_kien_nghi`, `kiennghi`, `kiennghi_traodoi`, `kiennghi_hinhanh`, `kiennghi_tepdinhkem` đã được tạo bởi migration `003_create_kien_nghi.sql`.

## §3. Hậu điều kiện

- Tạo: phiếu mới `ttkn_ma = TTKN01` + tin nhắn đầu tiên của khách sạn + ảnh/tệp đính kèm (nếu có).
- Trả lời: thêm một dòng `kiennghi_traodoi`; trạng thái chuyển `TTKN02`; `kn_capnhat = now()`.
- Sửa: đổi `kn_tieude` và nội dung tin đầu; thay bộ ảnh/tệp nếu có tệp mới.
- Xóa: xóa phiếu + tin nhắn + ảnh/tệp (CASCADE) và xóa file vật lý trong `public/uploads/kiennghi`.
- Mở chi tiết: cập nhật `kn_lanxem_ks = now()`.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `q` | string | Không | ≤ 50 ký tự; tìm theo mã, tiêu đề, nội dung tin nhắn |
| `trangThai` | string | Không | `all` (mặc định) hoặc `TTKN01`..`TTKN04` |
| `page`, `pageSize` | số | Không | Mặc định 1/20, tối đa 100 |
| `tieude` | string | Có | 5–200 ký tự sau khi trim |
| `noidung` | string | Có | 10–5000 ký tự sau khi trim |
| `hinhAnh[]` | file | Không | jpeg/png/webp, ≤ 5MB/ảnh, tối đa 5 |
| `tepDinhKem[]` | file | Không | pdf/docx/xlsx, ≤ 10MB/tệp, tối đa 5 |
| `noidung` (trả lời) | string | Có | 1–5000 ký tự sau khi trim |

## §5. Dữ liệu ra

```json
{
  "data": {
    "kn_ma": "KN0000001",
    "kn_tieude": "Đề nghị cập nhật ảnh phòng",
    "ttkn_ma": "TTKN01",
    "ttkn_ten": "Chờ xử lý",
    "co_tin_moi": false,
    "thread": [
      {
        "kntd_ma": "KNTD000001",
        "kntd_noidung": "Nội dung kiến nghị",
        "kntd_thoidiem": "2026-12-14T03:00:00.000Z",
        "kntd_nguoigui": "khachsan",
        "nguoi_gui_ten": "Sen Xanh Riverside Hotel",
        "hinh_anh": [],
        "tep_dinh_kem": []
      }
    ]
  },
  "message": "Gửi kiến nghị thành công"
}
```

## §6. Luồng chính

1. Mở `/hotel/kien-nghi`: tải trang 1 (20 dòng) kèm badge số phiếu có tin mới.
2. Bấm **Gửi kiến nghị**, nhập tiêu đề/nội dung, chọn ảnh/tệp, bấm gửi.
3. Server sinh `KN` + `KNTD`, ghi phiếu `TTKN01`, lưu file, trả 201.
4. Danh sách tải lại; dòng mới hiện trạng thái “Chờ xử lý”.
5. Bấm một dòng: mở drawer hội thoại, server trả toàn bộ tin + ảnh/tệp và đặt `kn_lanxem_ks`.
6. Nhập trả lời (có thể kèm ảnh/tệp), bấm gửi: phiếu chuyển `TTKN02`, danh sách và drawer tải lại.
7. Phiếu `TTKN04` (admin đóng): ẩn ô trả lời, hiện banner “Kiến nghị đã đóng”.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Phiếu `TTKN01` và chỉ có 1 tin nhắn | Hiện nút Sửa/Xóa; sửa mở form điền sẵn, xóa hỏi xác nhận rồi xóa kèm file |
| A2 | Phiếu đã có phản hồi hoặc khác `TTKN01` | Ẩn nút Sửa/Xóa; API trả 409 nếu gọi trực tiếp |
| A3 | Bộ lọc/tìm kiếm không có kết quả | Hiện trạng thái rỗng kèm gợi ý xóa bộ lọc |
| A4 | Xóa dòng cuối của trang cuối | `usePagedList` lùi 1 trang (`FE-PAG-06`) |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/sai/hết hạn token | `Vui lòng đăng nhập` |
| E2 | 403 | `FORBIDDEN` | Role không phải `hotel` | `Bạn không có quyền thực hiện` |
| E3 | 404 | `NOT_FOUND` | Mã không tồn tại hoặc thuộc khách sạn khác | `Không tìm thấy kiến nghị` |
| E4 | 409 | `CONFLICT` | Trả lời/sửa/xóa phiếu đã đóng | `Kiến nghị đã đóng, không thể thay đổi` |
| E5 | 409 | `CONFLICT` | Sửa/xóa khi đã có phản hồi | `Kiến nghị đã có phản hồi, không thể sửa hoặc xóa` |
| E6 | 422 | `VALIDATION_ERROR` | Tiêu đề/nội dung sai độ dài, trạng thái lọc sai | `Dữ liệu không hợp lệ` |
| E7 | 422 | `INVALID_FILE` | Sai MIME/ dung lượng/ số lượng tệp | `File tải lên không hợp lệ` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Migration | `backend/db/migrations/003_create_kien_nghi.sql` + `.down.sql` |
| Model | `backend/src/models/san/kienNghiModel.js` (dùng chung hai actor) |
| Service | `backend/src/services/khachsan/kienNghiKSService.js` |
| Validator | `backend/src/validators/khachsan/kienNghiKSValidator.js` |
| Controller | `backend/src/controllers/khachsan/kienNghiKSController.js` |
| Route | `backend/src/routes/khachsan/kienNghiKSRoutes.js`, mount `/api/kien-nghi-ks` |
| FE Service | `frontend/src/services/khachsan/kienNghiKSService.js` |
| FE Page | `frontend/src/pages/hotel/KienNghi.jsx` |
| FE Component | `frontend/src/components/kiennghi/KienNghiFormModal.jsx`, `KienNghiThreadDrawer.jsx` |
| Route FE + Menu | `frontend/src/routes/HotelRoutes.jsx`, `frontend/src/pages/hotel/Dashboard.jsx` |

## §10. Tiêu chí nghiệm thu

- [ ] `GET /api/kien-nghi-ks?page=1&pageSize=20` trả `{data, meta}` chỉ chứa phiếu của khách sạn trong token.
- [ ] Tạo phiếu multipart trả 201, DB có 1 phiếu `TTKN01` + 1 tin nhắn + đúng số ảnh/tệp.
- [ ] Trả lời phiếu `TTKN03` → `TTKN02`; trả lời phiếu `TTKN04` → 409.
- [ ] Sửa/xóa phiếu chưa phản hồi thành công; phiếu đã có phản hồi → 409.
- [ ] Mở chi tiết đặt `kn_lanxem_ks`; gọi `/chua-doc` sau đó trả 0 với phiếu vừa xem.
- [ ] Xóa phiếu xóa file vật lý trong `public/uploads/kiennghi`.
- [ ] Trang có đủ loading/rỗng/lỗi, phân trang server, route lazy, không cuộn ngang 320px.

## §11. Chênh lệch với code hiện tại

- Không có. Module mới hoàn toàn.

## §12. Câu hỏi mở

- Không có.
