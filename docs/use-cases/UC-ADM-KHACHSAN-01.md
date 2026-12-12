# UC-ADM-KHACHSAN-01 — Lọc danh sách khách sạn theo tỉnh → xã

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-ADM-KHACHSAN-01` |
| Actor | `admin` |
| API | `GET /api/khachsan/all`, `GET /api/khachsan/lookup` |
| Màn hình | `/admin/thong-tin-khach-san` (`frontend/src/pages/admin/AdminHotelManagement.jsx`) |
| Quy tắc liên quan | `FE-PAG-05`, `FE-PAG-07`, `FE-PAG-08`, `FE-RSP-01..05`, `BE-AUTH-10`, `PERF-07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Admin thu hẹp danh sách khách sạn theo **Tỉnh/Thành → Xã/Phường** và dùng danh sách khách sạn của một xã cho bộ lọc cấp 3 ở màn hình duyệt phòng.

## §2. Tiền điều kiện

- Người dùng đăng nhập với role `admin` (JWT hợp lệ).
- Khách sạn có `dc_ma` trỏ tới `dia_chi.xa_ma` (khách sạn chưa có địa chỉ không khớp bộ lọc địa lý).

## §3. Hậu điều kiện

- `/api/khachsan/all` chỉ trả khách sạn khớp bộ lọc; `meta` tính theo cùng bộ lọc.
- `/api/khachsan/lookup` trả tối đa 500 khách sạn của đúng xã, sắp theo tên.
- Không thay đổi dữ liệu trong DB.

## §4. Dữ liệu vào

**`GET /api/khachsan/all`**

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `q` | string | Không | ≤ 50 ký tự; tìm mã/tên/email |
| `th_ma` | string | Không | ≤ 10 ký tự; mã tỉnh/thành |
| `xa_ma` | string | Không | ≤ 10 ký tự; mã xã/phường |
| `page` | number | Không | ≥ 1, mặc định 1 |
| `pageSize` | number | Không | 1–100, mặc định 20 |

**`GET /api/khachsan/lookup`**

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `xa_ma` | string | **Có** | ≤ 10 ký tự; mã xã/phường |

## §5. Dữ liệu ra

`/khachsan/all` — `200`:

```json
{
  "data": [
    {
      "ks_ma": "KS0000001",
      "ks_ten": "Khách sạn châu âu",
      "ks_email": "...",
      "ks_sdt": "...",
      "ks_ts_tang": 1,
      "ks_ts_phong": 6,
      "ks_danhgia": "0",
      "ks_theodoi": 0,
      "dc_mota": "...",
      "dc_gps": null,
      "xa_ten": "...",
      "th_ten": "..."
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

`/khachsan/lookup` — `200`, `{ data: [{ ks_ma, ks_ten, xa_ma }] }`.

## §6. Luồng chính

1. Admin mở `/admin/thong-tin-khach-san`; FE gọi `/api/khachsan/all?page=1&pageSize=20`.
2. Admin chọn **Tỉnh**; FE xoá Xã, đặt `page=1`, gọi lại kèm `th_ma`.
3. Admin chọn **Xã**; FE đặt `page=1`, gọi lại kèm `th_ma` + `xa_ma`.
4. Model lọc bằng `EXISTS` trên `dia_chi`/`xa` để câu đếm và câu lấy dữ liệu dùng chung điều kiện.
5. Trên màn hình duyệt phòng, khi admin đã chọn Xã, FE gọi `/api/khachsan/lookup?xa_ma=...` để đổ select Khách sạn.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Không chọn bộ lọc | Giữ hành vi cũ: toàn bộ khách sạn theo `q` |
| A2 | Chỉ chọn Tỉnh | Lọc khách sạn thuộc tỉnh đó |
| A3 | Chọn Tỉnh + Xã | Lọc khách sạn thuộc xã đó |
| A4 | Bấm "Xóa bộ lọc" | 2 select về rỗng, xoá dòng "Đang lọc", `page=1`, gọi lại không kèm `th_ma`/`xa_ma` |
| A5 | Không có khách sạn khớp | `data: []`, `total: 0`; hiện trạng thái rỗng |
| A6 | Lookup xã chưa có khách sạn | `data: []`; select Khách sạn chỉ có "Tất cả khách sạn" |
| A7 | Bấm chip × của Tỉnh hoặc Xã trong dòng "Đang lọc" | Xoá cấp đó và cấp dưới, `page=1` |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/sai/hết hạn token | `Vui lòng đăng nhập` |
| E2 | 403 | `FORBIDDEN` | Không phải `admin` | `Bạn không có quyền thực hiện` |
| E3 | 422 | `VALIDATION_ERROR` | `q` > 50, `th_ma`/`xa_ma` > 10 ký tự | `Dữ liệu không hợp lệ` + lỗi từng trường |
| E4 | 422 | `VALIDATION_ERROR` | `/lookup` thiếu `xa_ma` | `Bắt buộc chọn xã/phường` |
| E5 | 500 | `INTERNAL_ERROR` | Lỗi DB/không lường trước | `Đã có lỗi xảy ra, vui lòng thử lại` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachsan/khachSanRoutes.js` — `GET /all`, `GET /lookup` |
| Controller | `backend/src/controllers/khachsan/khachSanController.js` — `getAllForAdmin`, `lookup` |
| Service | `backend/src/services/khachsan/khachSanService.js` — `getPage`, `getLookup` |
| Model | `backend/src/models/khachsan/khachSanModel.js` — `getPageForAdmin`, `getAllForLookup` |
| Validator | `backend/src/validators/khachsan/khachSanValidator.js` — `validateKhachSanListQuery`, `validateKhachSanLookupQuery` |
| Frontend service | `frontend/src/services/san/khachSanService.js` — `getPage`, `getLookup` |
| Frontend hook | `frontend/src/hooks/useKhachSanOptions.js` (mới) |
| Frontend component | `frontend/src/components/san/LocationHotelFilter.jsx` (panel, `showHotel=false`) · `LocationFilterSelect.jsx` · `LocationFilterHeader.jsx` · `LocationFilterFeedback.jsx` |
| Frontend page | `frontend/src/pages/admin/AdminHotelManagement.jsx` |

## §10. Tiêu chí nghiệm thu

- [ ] Given khách sạn `KS0000001` thuộc xã `12091`, tỉnh `33`, When `GET /api/khachsan/all?th_ma=33&xa_ma=12091`, Then trả đúng 1 khách sạn, `meta.total = 1`.
- [ ] Given tỉnh không có khách sạn, Then `data: []`, `total: 0`.
- [ ] Given đang ở trang 2, When đổi Tỉnh/Xã, Then `page` về 1.
- [ ] Given `GET /api/khachsan/lookup?xa_ma=12091`, Then trả danh sách khách sạn của xã, tối đa 500.
- [ ] Given `GET /api/khachsan/lookup` không có `xa_ma`, Then `422` + `VALIDATION_ERROR`.
- [ ] Given màn hình 320px, Then 2 select xếp 1 cột, không cuộn ngang; từ `lg` xếp ngang hàng.
- [ ] Given đã chọn bộ lọc, Then hiện dòng "Đang lọc" với chip từng cấp; bấm × trên chip Tỉnh thì xoá cả Xã.
- [ ] Given danh mục tỉnh/xã tải lỗi, Then hiện banner lỗi + nút "Thử lại".
- [ ] Given tỉnh/xã đã tải xong và có dữ liệu, Then không hiện câu gợi ý tĩnh dưới select (chỉ dùng `placeholder`).
- [ ] Given màn hình ≥ 1920px, Then panel lọc và lưới card giãn 100% bề rộng, không trần px; mỗi ô lọc chiếm trọn cột.
- [ ] Given màn hình rộng, Then 2 select xếp đúng 2 cột (không thừa cột trống); lưới card tăng số cột theo mốc `3xl`/`4xl`.
- [ ] Given không truyền bộ lọc, Then kết quả giống hành vi trước khi thêm tính năng.

## §11. Chênh lệch với code hiện tại

- Đã bổ sung `th_ma`/`xa_ma` vào `KhachSanModel.getPageForAdmin` và `validateKhachSanListQuery`.
- Đã thêm `getAllForLookup` + route `GET /api/khachsan/lookup` + validator lookup.
- Đã thêm `LocationHotelFilter` (ẩn cấp khách sạn) vào `AdminHotelManagement.jsx`.
- Panel lọc dùng chung với trang duyệt phòng: chip "Đang lọc", banner lỗi + "Thử lại", gợi ý khi danh mục rỗng; tách 4 file con để giữ ≤150 dòng/component.
- Đã sửa lỗi hiển thị sau khi kiểm trên 27": lưới lọc đúng 2 cột (không thừa cột), bỏ gợi ý tĩnh, ô "Số dòng" đủ rộng; khung nội dung giãn 100% (FE-RSP-19/20, FE-PAG-15).

## §12. Câu hỏi mở

- Không có. Đã chốt: lọc 2 cấp (Tỉnh → Xã); select ngang; state cục bộ.
