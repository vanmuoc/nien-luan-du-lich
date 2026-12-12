# UC-ADM-TIENNGHI-01 — Lọc danh mục tiện nghi theo tỉnh → xã → khách sạn

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-ADM-TIENNGHI-01` |
| Actor | `admin` |
| API | `GET /api/tien-nghi?page=&pageSize=&q=&th_ma=&xa_ma=&ks_ma=` |
| Màn hình | `/admin/tien-nghi` |
| Quy tắc liên quan | `FE-RSP-19`, `FE-RSP-20`, `FE-RSP-21`, `FE-PAG-01`, `FE-PAG-05`, `FE-PAG-15`, `FE-CP-09`, `FE-SV-03`, `API-05`, `API-07`, `PERF-07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Quản trị sàn thu hẹp danh mục tiện nghi xuống các tiện nghi **đang được dùng** bởi phòng hoặc sảnh của khách sạn thuộc khu vực đã chọn.

## §2. Tiền điều kiện

- Đã đăng nhập với role `admin`.
- Danh mục tỉnh / xã / khách sạn tải được từ `GET /api/tinh`, `GET /api/xa`, `GET /api/khachsan/lookup`.

## §3. Hậu điều kiện

- Bảng chỉ còn các tiện nghi thỏa bộ lọc; số mục và `meta.total` khớp dữ liệu đã lọc.
- Không chọn cấp nào ⇒ trả lại toàn bộ danh mục.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `page` | số nguyên | Không | ≥ 1, mặc định 1 |
| `pageSize` | số nguyên | Không | 10/20/50/100, mặc định 20, tối đa 100 |
| `q` | chuỗi | Không | Tối đa 50 ký tự, tìm theo `tn_ma` / `tn_ten` |
| `th_ma` | chuỗi | Không | Mã tỉnh, tối đa 10 ký tự |
| `xa_ma` | chuỗi | Không | Mã xã, tối đa 10 ký tự |
| `ks_ma` | chuỗi | Không | Mã khách sạn, tối đa 10 ký tự |

## §5. Dữ liệu ra

```json
{
  "data": [
    { "tn_ma": "TNC001", "tn_ten": "Wi-Fi", "tn_mota": "...", "tn_danhgia": 5 }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

## §6. Luồng chính

1. Mở `/admin/tien-nghi`; hệ thống tải danh mục tiện nghi (không lọc) và 3 select Tỉnh → Xã → Khách sạn.
2. Chọn Tỉnh; select Xã tải danh sách xã của tỉnh, Xã và Khách sạn bị xóa giá trị.
3. Chọn Xã; select Khách sạn tải danh sách khách sạn của xã.
4. Chọn Khách sạn (hoặc dừng ở Tỉnh / Xã); trang gọi lại API đúng bộ lọc, `page` về 1.
5. Bảng chỉ hiển thị tiện nghi đang gắn cho phòng (`tiennghi_phong`) hoặc sảnh (`tiennghi_sanh`) của khách sạn trong vùng.
6. Dòng "Đang lọc" hiện chip từng cấp; bấm × trên chip thì xóa cấp đó và cấp dưới.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Bấm "Xóa bộ lọc" | Cả 3 select về rỗng, bảng trả lại toàn bộ danh mục |
| A2 | Tỉnh không có xã | Select Xã hiện gợi ý "Tỉnh này chưa có xã / phường" |
| A3 | Xã không có khách sạn | Select Khách sạn hiện gợi ý "Xã này chưa có khách sạn" |
| A4 | Bộ lọc không khớp tiện nghi nào | Bảng hiện "Không có tiện nghi nào đang được dùng trong khu vực đã chọn." |
| A5 | Đang ở trang > 1 rồi đổi bộ lọc | `page` về 1 trước khi tải lại |
| A6 | Đang gõ tìm kiếm rồi đổi bộ lọc | Áp dụng đồng thời `q` và bộ lọc địa lý |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | `th_ma` / `xa_ma` / `ks_ma` dài hơn 10 ký tự | "Mã tỉnh tối đa 10 ký tự" (tương tự cho xã, khách sạn) |
| E2 | 422 | `VALIDATION_ERROR` | `q` dài hơn 50 ký tự | "Từ khoá tìm kiếm tối đa 50 ký tự" |
| E3 | 500 | `INTERNAL_ERROR` | Lỗi truy vấn | "Đã xảy ra lỗi, vui lòng thử lại sau" |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/san/tienNghiRoutes.js` — `GET /` |
| Controller | `backend/src/controllers/san/tienNghiController.js` — `getAll` |
| Service | `backend/src/services/san/tienNghiService.js` — `getPage` |
| Model | `backend/src/models/san/tienNghiModel.js` — `getPage`, `buildLocationClause` |
| Validator | `backend/src/validators/san/tienNghiValidator.js` — `validateTienNghiListQuery` |
| Frontend | `frontend/src/pages/admin/TienNghiCRUD.jsx`, `frontend/src/components/common/Crud/CatalogCrud.jsx`, `frontend/src/components/san/LocationHotelFilter.jsx`, `frontend/src/hooks/useCatalogList.js`, `frontend/src/hooks/usePagedList.js` |

## §10. Tiêu chí nghiệm thu

- [ ] Given không truyền bộ lọc, Then kết quả giống hành vi trước khi thêm tính năng (toàn bộ tiện nghi, phân trang server).
- [ ] Given `GET /api/tien-nghi?th_ma=33`, Then chỉ trả tiện nghi gắn với phòng hoặc sảnh của khách sạn thuộc tỉnh `33`.
- [ ] Given chọn thêm `xa_ma=12091` và `ks_ma=KS0000001`, Then danh sách tiếp tục thu hẹp đúng xã / khách sạn.
- [ ] Given tiện nghi chưa gắn cho phòng hoặc sảnh nào trong vùng, Then kết quả rỗng và bảng hiện thông báo theo ngữ cảnh (không phải "Chưa có tiện nghi nào").
- [ ] Given đang ở trang 2, When đổi bất kỳ cấp lọc nào, Then `page` về 1.
- [ ] Given màn hình 320px, Then 3 select xếp 1 cột, không cuộn ngang; từ `sm` 2 cột, từ `lg` 3 cột.
- [ ] Given màn hình ≥ 1920px, Then panel lọc, bảng và phân trang giãn 100% bề rộng; mỗi ô lọc chiếm trọn cột, không trần px.
- [ ] Given bảng tiện nghi, Then chỉ có **một** cột "Thao tác"; ô "Số dòng" đủ rộng để caret không đè số.
- [ ] Given đã chọn bộ lọc, Then hiện dòng "Đang lọc" với chip từng cấp; bấm × trên chip Tỉnh thì xóa cả Xã và Khách sạn.
- [ ] Given gọi API với `ks_ma` dài 11 ký tự, Then nhận `422` + `VALIDATION_ERROR`.

## §11. Chênh lệch với code hiện tại

- Đã bổ sung `th_ma` / `xa_ma` / `ks_ma` vào `TienNghiModel.getPage` và `validateTienNghiListQuery`.
- Bộ lọc dùng chung `LocationHotelFilter`; `CatalogCrud` nhận thêm `filters` + `filterPanel` để trang danh mục dùng lại mà không lặp code.
- DB mẫu chưa có dòng `tiennghi_phong` / `tiennghi_sanh` nên lọc theo vùng trả rỗng; đây là dữ liệu, không phải lỗi truy vấn.

## §12. Câu hỏi mở

- Không có.
