# UC-ADM-KIENNGHI-01 — Xem, trả lời và đóng kiến nghị của khách sạn

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-ADM-KIENNGHI-01` |
| Actor | `admin` |
| API | `GET /api/kien-nghi-admin`, `GET /api/kien-nghi-admin/chua-doc`, `GET /api/kien-nghi-admin/:id`, `POST /api/kien-nghi-admin/:id/tra-loi`, `PATCH /api/kien-nghi-admin/:id/dong` |
| Màn hình | `/admin/kien-nghi` (menu **Kiến nghị khách sạn**) |
| Quy tắc liên quan | `BE-SQL-04/06`, `BE-AUTH-01/10`, `BE-UP-02/05`, `FE-PAG-01..14`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Quản trị sàn xem kiến nghị của mọi khách sạn, trả lời nhiều lượt (kèm ảnh/tệp) và đóng phiếu khi đã xử lý xong.

## §2. Tiền điều kiện

- Đã đăng nhập, JWT có `role = admin`; `stmdtl_ma` lấy từ token.
- Bảng của module kiến nghị đã tồn tại trong CSDL.

## §3. Hậu điều kiện

- Trả lời: thêm một dòng `kiennghi_traodoi` với `stmdtl_ma` của admin; phiếu chuyển `TTKN03`; `kn_capnhat = now()`.
- Đóng: phiếu chuyển `TTKN04` (một chiều, không mở lại), `kn_capnhat = now()`.
- Mở chi tiết: cập nhật `kn_lanxem_admin = now()`.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `q` | string | Không | ≤ 50 ký tự; tìm theo mã phiếu, tiêu đề, nội dung tin nhắn, tên khách sạn |
| `trangThai` | string | Không | `all` (mặc định) hoặc `TTKN01`..`TTKN04` |
| `ksMa` | string | Không | ≤ 10 ký tự; lọc theo khách sạn |
| `page`, `pageSize` | số | Không | Mặc định 1/20, tối đa 100 |
| `noidung` (trả lời) | string | Có | 1–5000 ký tự sau khi trim |
| `hinhAnh[]` | file | Không | jpeg/png/webp, ≤ 5MB/ảnh, tối đa 5 |
| `tepDinhKem[]` | file | Không | pdf/docx/xlsx, ≤ 10MB/tệp, tối đa 5 |

## §5. Dữ liệu ra

```json
{
  "data": [
    {
      "kn_ma": "KN0000001",
      "kn_tieude": "Đề nghị cập nhật ảnh phòng",
      "ks_ma": "KS0000003",
      "ks_ten": "Sen Xanh Riverside Hotel",
      "ttkn_ma": "TTKN03",
      "ttkn_ten": "Đã trả lời",
      "so_tin": 3,
      "so_hinh": 2,
      "so_tep": 1,
      "tin_cuoi_noidung": "Đã cập nhật, cảm ơn khách sạn.",
      "tin_cuoi_nguoigui": "admin",
      "tin_cuoi_thoidiem": "2026-12-14T04:00:00.000Z",
      "co_tin_moi": true
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

## §6. Luồng chính

1. Mở `/admin/kien-nghi`: tải trang 1 kèm badge số phiếu có tin mới.
2. Lọc theo trạng thái, theo khách sạn hoặc tìm kiếm.
3. Bấm một dòng: drawer hội thoại hiện toàn bộ tin, ảnh/tệp; server đặt `kn_lanxem_admin`.
4. Nhập trả lời (có thể kèm ảnh/tệp), gửi: phiếu chuyển `TTKN03`, khách sạn thấy tin mới.
5. Bấm **Đóng kiến nghị**, xác nhận: phiếu chuyển `TTKN04`; hai bên không trả lời được nữa.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Phiếu đã `TTKN04` | Ẩn ô trả lời và nút Đóng; hiện banner “Kiến nghị đã đóng” |
| A2 | Đóng phiếu đã đóng | API trả 409, UI không gọi vì nút đã ẩn |
| A3 | Không có phiếu phù hợp bộ lọc | Trạng thái rỗng kèm gợi ý bỏ lọc |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/sai/hết hạn token | `Vui lòng đăng nhập` |
| E2 | 403 | `FORBIDDEN` | Role không phải `admin` | `Bạn không có quyền thực hiện` |
| E3 | 404 | `NOT_FOUND` | Mã phiếu không tồn tại | `Không tìm thấy kiến nghị` |
| E4 | 409 | `CONFLICT` | Trả lời/đóng phiếu đã đóng | `Kiến nghị đã đóng, không thể thay đổi` |
| E5 | 422 | `VALIDATION_ERROR` | Nội dung rỗng/quá dài, bộ lọc sai | `Dữ liệu không hợp lệ` |
| E6 | 422 | `INVALID_FILE` | Sai MIME/ dung lượng/ số lượng tệp | `File tải lên không hợp lệ` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Model | `backend/src/models/san/kienNghiModel.js` |
| Service | `backend/src/services/san/kienNghiAdminService.js` |
| Validator | `backend/src/validators/san/kienNghiAdminValidator.js` |
| Controller | `backend/src/controllers/san/kienNghiAdminController.js` |
| Route | `backend/src/routes/san/kienNghiAdminRoutes.js`, mount `/api/kien-nghi-admin` |
| FE Service | `frontend/src/services/san/kienNghiAdminService.js` |
| FE Page | `frontend/src/pages/admin/KienNghiAdmin.jsx` |
| FE Component | `frontend/src/components/kiennghi/KienNghiThreadDrawer.jsx`, `KhachSanLoc.jsx` |
| Route FE + Menu | `frontend/src/routes/AdminRoutes.jsx`, `frontend/src/pages/admin/Dashboard.jsx` |

## §10. Tiêu chí nghiệm thu

- [ ] `GET /api/kien-nghi-admin` trả mọi phiếu, lọc được `trangThai`, `ksMa`, `q`.
- [ ] Trả lời phiếu mở → `TTKN03`, có `stmdtl_ma` đúng token; trả lời phiếu đóng → 409.
- [ ] `PATCH /:id/dong` chuyển `TTKN04`; gọi lại → 409.
- [ ] Mở chi tiết đặt `kn_lanxem_admin`; `/chua-doc` giảm tương ứng.
- [ ] Trang có đủ loading/rỗng/lỗi, phân trang server, route lazy, responsive 320–3440px.

## §11. Chênh lệch với code hiện tại

- Không có. Module mới hoàn toàn.

## §12. Câu hỏi mở

- Không có.
