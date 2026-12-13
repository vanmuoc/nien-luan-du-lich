# Use case — Hợp đồng task

Thư mục này chứa hợp đồng cho từng chức năng. Luật chung nằm ở `docs/YEU_CAU_KY_THUAT.md` §17.

## 1. Quy ước ID

`UC-<ACTOR>-<ENTITY>-<NN>.md`

| Phần | Giá trị |
|---|---|
| `ACTOR` | `ADM` (quản trị sàn), `KS` (khách sạn) |
| `ENTITY` | Tên entity viết liền, không dấu (vd. `DUYETPHONG`, `KHACHSAN`) |
| `NN` | Số thứ tự 2 chữ số trong cùng actor + entity |

## 2. Cấu trúc file

Mỗi UC có đủ 13 mục §0–§12, theo `_TEMPLATE.md`. Mục không áp dụng ghi **"Không có"**.

## 3. Trạng thái

| Trạng thái | Nghĩa |
|---|---|
| `draft` | Còn câu hỏi ở §12, chỉ code phần đã chốt |
| `implemented` | Đã code + test, khớp §10 |
| `deprecated` | Có UC thay thế, không xoá file |

## 4. Từ điển ENTITY

| ENTITY | Bảng / màn hình |
|---|---|
| `DUYETPHONG` | `phong`, `chi_tiet_tt_duyet_phong` — `/admin/duyet-phong` |
| `KHACHSAN` | `khachsan`, `dia_chi`, `xa`, `tinh` — `/admin/thong-tin-khach-san` |
| `TIENNGHI` | `tien_nghi`, `tiennghi_phong`, `tiennghi_sanh` — `/admin/tien-nghi` |
| `LOAIPHONG` | `loaiphong`, `phong` — `/admin/loai-phong` |
| `THONGBAO` | `thongbao_admin`, `thongbao_admin_ks`, `thongbao_admin_hinhanh`, `thongbao_admin_tepdinhkem` — `/admin/thong-bao`, `/hotel/thong-bao` |

## 5. Bảng truy vết

| UC | Chức năng | API | Màn hình | Trạng thái |
|---|---|---|---|---|
| `UC-ADM-DUYETPHONG-01` | Lọc danh sách duyệt phòng theo tỉnh → xã → khách sạn | `GET /api/duyet-phong` | `/admin/duyet-phong` | `implemented` |
| `UC-ADM-KHACHSAN-01` | Lọc danh sách khách sạn theo tỉnh → xã | `GET /api/khachsan/all`, `GET /api/khachsan/lookup` | `/admin/thong-tin-khach-san` | `implemented` |
| `UC-ADM-TIENNGHI-01` | Lọc danh mục tiện nghi theo tỉnh → xã → khách sạn | `GET /api/tien-nghi` | `/admin/tien-nghi` | `implemented` |
| `UC-ADM-LOAIPHONG-01` | Lọc danh mục loại phòng theo tỉnh → xã → khách sạn | `GET /api/loai-phong` | `/admin/loai-phong` | `implemented` |
| `UC-ADM-THONGBAO-01` | Gửi thông báo cho nhiều khách sạn, nhiều ảnh + nhiều tệp | `GET/POST /api/thong-bao-admin`, `GET/DELETE /api/thong-bao-admin/:id` | `/admin/thong-bao` | `implemented` |
| `UC-KS-THONGBAO-01` | Hộp thư thông báo của khách sạn, đánh dấu đã đọc | `GET /api/thong-bao-ks`, `GET /api/thong-bao-ks/:id`, `PATCH /api/thong-bao-ks/:id/da-xem`, `PATCH /api/thong-bao-ks/da-xem-tat-ca` | `/hotel/thong-bao` | `implemented` |
