# UC-DL-DULIEU-01 - Dữ liệu mẫu khách sạn Vinpearl Resort & Spa Hạ Long (90 phòng, 9 hạng)

## 0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-DL-DULIEU-01` |
| Actor | Không có actor đăng nhập — chạy bằng script seed (dữ liệu mẫu cho môi trường dev) |
| API | Không thêm API mới; dùng lại `GET /api/phong`, `GET /api/khachsan/...`, `POST /api/auth/hotel/login` |
| Màn hình | `/phong` (danh sách + tìm kiếm), `/phong/:id`, `/khachsan/:ksMa`, `/hotel/khu-tang`, `/hotel/khu-tang/tang/:tangStt` |
| Quy tắc liên quan | `DB-RO-01..07`, `BE-MD-01`, `PERF-07`, `UC-KH-PHONG-01`, `UC-KS-PHONG-01`, `NOFAB-01..07`, `§7.13` |
| Trạng thái | `implemented` |

## 1. Mục tiêu

Nạp **một khách sạn hoàn toàn mới** `KS00000003` cùng `9` hạng phòng, `90` phòng vật lý, ảnh, diện tích, sức chứa, tiện nghi, giá 5 khung giờ và trạng thái duyệt, để trang khách nhìn thấy và đặt được phòng, đồng thời khách sạn đăng nhập quản lý được.

## 2. Tiền điều kiện

- CSDL đã có bảng `khachsan`, `dia_chi`, `xa`, `khu`, `tang`, `phong`, `danhmucphong`, `loaiphong`, `hinhanhphong`, `hinhanhkhachsan`, `tiennghi_phong`, `gia_phong`, `phong_khung_gio`, `chi_tiet_tt_duyet_phong`; **không cần DDL**.
- `xa_ma = '06673'` (Bãi Cháy, Quảng Ninh) tồn tại trong bảng `xa`.
- `ndv_ma = 'NDV_2537'` tồn tại (bắt buộc ở `phong.ndv_ma`).
- `KS00000003` chưa tồn tại, hoặc chạy với `--force`.
- Nguồn dữ liệu: `https://vinpearl.com/vi/hotels/vinpearl-resort-spa-ha-long/rooms` (đọc bằng trình duyệt) và `.../gallery`.

## 3. Hậu điều kiện

- `khachsan` có 1 dòng `KS00000003`; `dia_chi` 1 dòng (`xa_ma = 06673`); `khu` 1 dòng; `tang` 8 dòng; `phong_khung_gio` 5 dòng.
- `danhmucphong` 9 dòng, `phong` 90 dòng (9 đại diện + 81 vật lý), `hinhanhphong` 37 dòng, `hinhanhkhachsan` 6 dòng.
- `tiennghi_phong` 186 dòng (7 hạng × 20 + 2 hạng suite × 23), `gia_phong` 45 dòng, `chi_tiet_tt_duyet_phong` 90 dòng `TTDP03`.
- Trang `/phong` hiển thị 9 hạng phòng của khách sạn mới, có “Giá từ”, tìm theo ngày/số phòng ra kết quả.
- Đăng nhập bằng email khách sạn mới vào được `/hotel/khu-tang`, thấy 8 tầng và 90 phòng “Đã duyệt”.

## 4. Dữ liệu vào

Nguồn: `backend/db/seed/data/vinpearl-ha-long.json`.

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `hotel.ksMa` | string | Có | `KS00000003`; chưa tồn tại hoặc `--force` |
| `hotel.name` | string | Có | ≤ 50 ký tự |
| `hotel.email` | string | Có | Đúng regex `chk_ks_email`; **không trùng** email khách sạn khác (không có UNIQUE ở DB) |
| `hotel.addressText` | string | Có | ≤ 1000 ký tự |
| `hotel.xaMa` | string | Có | Tồn tại trong `xa` |
| `floors[]` | array | Có | 8 tầng, tên không trùng trong cùng khu |
| `timeSlots[]` | array | Có | 5 khung, `checkin`/`checkout` dạng `HH:mm` |
| `roomTypes[].roomCount` | number | Có | Tổng đúng 90 |
| `roomTypes[].area` | number | Có | m², ghi vào `phong_dientich` |
| `roomTypes[].capacity` | number | Có | ghi vào `phong_succhua` |
| `roomTypes[].lpMa` | string | Có | Có trong `loaiphong` |
| `roomTypes[].prices` | object | Có | Đủ 5 khung, giá > 0 |
| `roomTypes[].images` | array | Có | 3–6 URL ảnh |

## 5. Dữ liệu ra

Không trả HTTP; script in thống kê:

```text
Khách sạn:      KS00000003 (khu KHU0000003, địa chỉ DC_688578)
Hạng phòng:     9
Phòng đại diện: 9
Phòng vật lý:   81
Tổng phòng:     90
Ảnh khách sạn:  6
Ảnh phòng:      37
Tiện nghi:      186
Dòng giá:       45
Trạng thái:     90 (tất cả TTDP03)
```

## 6. Luồng chính

1. Đọc và kiểm JSON: đủ 9 hạng, tổng 90 phòng, mỗi hạng đủ 5 khung giá, tầng tồn tại.
2. Mở transaction, sinh mã tuần tự từ mã lớn nhất hiện có (`KS`, `KHU`, `TANG`, `DMP`, `P`, `HP`, `HKS`, `KG`); `dia_chi` sinh dạng `DC_<số>`.
3. Chèn `dia_chi` → `khachsan` (mật khẩu bcrypt từ `SEED_KS_PASSWORD` hoặc mặc định dev) → `khu` → 8 `tang` → 5 `phong_khung_gio` → 6 `hinhanhkhachsan`.
4. Với mỗi hạng: chèn `danhmucphong`, rồi 1 phòng đại diện + N-1 phòng vật lý cùng `nhom_phong_ma`; mỗi phòng chèn 1 dòng `chi_tiet_tt_duyet_phong` = `TTDP03`.
5. Phòng đại diện nhận ảnh (`hinhanhphong`, ảnh đầu là ảnh chính), tiện nghi (`tiennghi_phong`) và 5 dòng `gia_phong` (`MẶC ĐỊNH`, hiệu lực hôm nay → +180 ngày, `so_luong` = số phòng vật lý).
6. Tải ảnh về `backend/public/uploads/seed/vinpearl-ha-long/` trước khi mở transaction (bỏ qua khi `--dry-run`).
7. `COMMIT` và in thống kê.

## 7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | `--dry-run` | Chạy đủ các câu lệnh trong transaction rồi `ROLLBACK`; không tải ảnh; in thống kê dự kiến |
| A2 | `--emit-sql=<file>` | Như `--dry-run` nhưng ghi các câu `INSERT` ra file SQL (hash mật khẩu để placeholder) |
| A3 | `--force` | Xoá dữ liệu `KS00000003` cũ (phòng, tầng, khu, danh mục, khung giờ, ảnh, khách sạn, địa chỉ) rồi nạp lại |
| A4 | `--no-images` | Không chèn ảnh phòng/khách sạn |
| A5 | `--no-download` | Không tải ảnh, lưu URL CDN vào `haphong_link`/`haks_link` |

## 8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | — | — | Tổng `roomCount` ≠ 90 | `Tổng số phòng trong JSON là X, hợp đồng là 90` |
| E2 | — | — | Thiếu giá một khung | `Hạng "..." thiếu giá cho khung "..."` |
| E3 | — | — | Khách sạn đã tồn tại, không có `--force` | `Khách sạn KS00000003 đã có dữ liệu...` |
| E4 | — | — | Tải ảnh lỗi HTTP/không phải ảnh/vượt 5MB | `Tải ảnh thất bại...` / `Ảnh vượt ...` |
| E5 | — | — | Lỗi CSDL bất kỳ | `LỖI, đã ROLLBACK: ...` |

## 9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Script seed | `backend/db/seed/seedVinpearlHaLong.js` (`seed`, `clearHotel`, `prepareImages`, `createCodeGenerator`) |
| Dữ liệu nguồn | `backend/db/seed/data/vinpearl-ha-long.json` |
| SQL tham chiếu | `backend/db/migrations/043_du_lieu_vinpearl_ha_long.sql` (sinh tự động) |
| SQL dọn dẹp | `backend/db/migrations/044_don_dep_vinpearl_ha_long.sql` |
| Ảnh nội bộ | `backend/public/uploads/seed/vinpearl-ha-long/` |
| Truy vấn công khai | `backend/src/models/khachhang/phongCongKhaiModel.js`, `backend/src/shared/utils/phongCongKhai.js` |
| Trang khách | `frontend/src/pages/khachhang/DanhSachPhong.jsx` (không sửa) |
| Trang khách sạn | `frontend/src/pages/hotel/PhongTangPage.jsx` (không sửa) |

## 10. Tiêu chí nghiệm thu

- [ ] `node db/seed/seedVinpearlHaLong.js --dry-run` in đúng 9 hạng / 90 phòng / 45 dòng giá / 90 trạng thái và `ROLLBACK`.
- [ ] Chạy thật: `SELECT count(*) FROM phong ... WHERE k.ks_ma='KS00000003'` = 90; `danhmucphong` = 9; `gia_phong` = 45; `hinhanhphong` = 37; `hinhanhkhachsan` = 6; `chi_tiet_tt_duyet_phong` = 90.
- [ ] `GET /api/phong` trả 9 hạng của khách sạn mới, mỗi hạng có `phong_dientich`, `anh_chinh`, `gia_tu`.
- [ ] Tìm kiếm theo ngày + số phòng trả về các hạng của khách sạn mới.
- [ ] Đăng nhập tài khoản khách sạn mới vào `/hotel/khu-tang`, thấy 8 tầng, 90 phòng “Đã duyệt”.
- [ ] Ảnh hiển thị từ `/uploads/seed/vinpearl-ha-long/...` (không phụ thuộc CDN).

## 11. Chính lệch với code hiện tại

- Không có thay đổi code ứng dụng; chỉ thêm dữ liệu và script seed.
- Giá phòng là **giá mô phỏng** theo giá công bố trên trang nguồn, không phải giá bán thật.
- Ảnh và nội dung mô tả thuộc bản quyền Vinpearl, chỉ dùng cho môi trường test nội bộ.

## 12. Câu hỏi mở

- Không có.
