# UC-ADM-LOAIPHONG-01 — Lọc danh mục loại phòng theo tỉnh → xã → khách sạn

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-ADM-LOAIPHONG-01` |
| Actor | `admin` |
| API | `GET /api/loai-phong?page=&pageSize=&q=&th_ma=&xa_ma=&ks_ma=` |
| Màn hình | `/admin/loai-phong` |
| Quy tắc liên quan | `FE-RSP-19`, `FE-RSP-20`, `FE-RSP-21`, `FE-PAG-01`, `FE-PAG-05`, `FE-PAG-15`, `FE-CP-09`, `FE-SV-03`, `API-05`, `API-07`, `PERF-07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Quản trị sàn thu hẹp danh mục loại phòng xuống các loại phòng **đang được dùng** bởi phòng của khách sạn thuộc khu vực đã chọn.

## §2. Tiền điều kiện

- Đã đăng nhập với role `admin`.
- Danh mục tỉnh / xã / khách sạn tải được từ `GET /api/tinh`, `GET /api/xa`, `GET /api/khachsan/lookup`.

## §3. Hậu điều kiện

- Bảng chỉ còn các loại phòng thỏa bộ lọc; số mục và `meta.total` khớp dữ liệu đã lọc.
- Không chọn cấp nào ⇒ trả lại toàn bộ danh mục.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `page` | số nguyên | Không | ≥ 1, mặc định 1 |
| `pageSize` | số nguyên | Không | 10/20/50/100, mặc định 20, tối đa 100 |
| `q` | chuỗi | Không | Tối đa 50 ký tự, tìm theo `lp_ma` / `lp_ten` |
| `th_ma` | chuỗi | Không | Mã tỉnh, tối đa 10 ký tự |
| `xa_ma` | chuỗi | Không | Mã xã, tối đa 10 ký tự |
| `ks_ma` | chuỗi | Không | Mã khách sạn, tối đa 10 ký tự |

## §5. Dữ liệu ra

```json
{
  "data": [
    { "lp_ma": "SUP", "lp_ten": "Superior Room", "lp_mota": "..." }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

## §6. Luồng chính

1. Mở `/admin/loai-phong`; hệ thống tải danh mục loại phòng (không lọc) và 3 select Tỉnh → Xã → Khách sạn.
2. Chọn Tỉnh; select Xã tải danh sách xã của tỉnh, Xã và Khách sạn bị xóa giá trị.
3. Chọn Xã; select Khách sạn tải danh sách khách sạn của xã.
4. Chọn Khách sạn (hoặc dừng ở Tỉnh / Xã); trang gọi lại API đúng bộ lọc, `page` về 1.
5. Bảng chỉ hiển thị loại phòng đang được `phong.lp_ma` của khách sạn trong vùng dùng.
6. Dòng "Đang lọc" hiện chip từng cấp; bấm × trên chip thì xóa cấp đó và cấp dưới.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Bấm "Xóa bộ lọc" | Cả 3 select về rỗng, bảng trả lại toàn bộ danh mục |
| A2 | Tỉnh không có xã | Select Xã hiện gợi ý "Tỉnh này chưa có xã / phường" |
| A3 | Xã không có khách sạn | Select Khách sạn hiện gợi ý "Xã này chưa có khách sạn" |
| A4 | Bộ lọc không khớp loại phòng nào | Bảng hiện "Không có loại phòng nào đang được dùng trong khu vực đã chọn." |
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
| Route | `backend/src/routes/san/loaiPhongRoutes.js` — `GET /` |
| Controller | `backend/src/controllers/san/loaiPhongController.js` — `getAll` |
| Service | `backend/src/services/san/loaiPhongService.js` — `getPage` |
| Model | `backend/src/models/san/loaiPhongModel.js` — `getPage`, `buildLocationClause` |
| Validator | `backend/src/validators/san/loaiPhongValidator.js` — `validateLoaiPhongListQuery` |
| Frontend | `frontend/src/pages/admin/LoaiPhongCRUD.jsx`, `frontend/src/components/common/Crud/CatalogCrud.jsx`, `frontend/src/components/san/LocationHotelFilter.jsx`, `frontend/src/hooks/useCatalogList.js`, `frontend/src/hooks/usePagedList.js` |

## §10. Tiêu chí nghiệm thu

- [ ] Given không truyền bộ lọc, Then kết quả giống hành vi trước khi thêm tính năng (toàn bộ loại phòng, phân trang server).
- [ ] Given khách sạn `KS0000001` thuộc xã `12091`, tỉnh `33`, When `GET /api/loai-phong?ks_ma=KS0000001`, Then trả đúng các loại phòng đang được phòng của khách sạn đó dùng.
- [ ] Given `GET /api/loai-phong?th_ma=33` hoặc `xa_ma=12091`, Then kết quả khớp với phòng thuộc tỉnh / xã tương ứng.
- [ ] Given loại phòng chưa được phòng nào trong vùng dùng, Then kết quả rỗng và bảng hiện thông báo theo ngữ cảnh.
- [ ] Given đang ở trang 2, When đổi bất kỳ cấp lọc nào, Then `page` về 1.
- [ ] Given màn hình 320px, Then 3 select xếp 1 cột, không cuộn ngang; từ `sm` 2 cột, từ `lg` 3 cột.
- [ ] Given màn hình ≥ 1920px, Then panel lọc, bảng và phân trang giãn 100% bề rộng; mỗi ô lọc chiếm trọn cột, không trần px.
- [ ] Given bảng loại phòng, Then chỉ có **một** cột "Thao tác"; ô "Số dòng" đủ rộng để caret không đè số.
- [ ] Given đã chọn bộ lọc, Then hiện dòng "Đang lọc" với chip từng cấp; bấm × trên chip Xã thì xóa cả Khách sạn.
- [ ] Given gọi API với `ks_ma` dài 11 ký tự, Then nhận `422` + `VALIDATION_ERROR`.

## §11. Chênh lệch với code hiện tại

- Đã bổ sung `th_ma` / `xa_ma` / `ks_ma` vào `LoaiPhongModel.getPage` và `validateLoaiPhongListQuery`.
- Bộ lọc dùng chung `LocationHotelFilter`; `CatalogCrud` nhận thêm `filters` + `filterPanel` để trang danh mục dùng lại mà không lặp code.
- DB mẫu chỉ có 6 phòng (đều `SUP`) thuộc `KS0000001`; lọc theo tỉnh `33` / xã `12091` / khách sạn `KS0000001` trả đúng 1 loại phòng `SUP`.

## §12. Câu hỏi mở

- Không có.
