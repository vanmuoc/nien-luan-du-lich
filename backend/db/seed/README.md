# Seed dữ liệu test – VinHolidays Fiesta Phú Quốc

Script nạp một bộ dữ liệu khách sạn để test các màn hình quản lý khách sạn, khu/tầng/phòng,
tiện nghi phòng, duyệt phòng và giá phòng.

## Nguồn dữ liệu

- Trang chính thức: <https://vinpearl.com/vi/hotels/vinholidays-fiesta-phu-quoc>
- Trang hạng phòng: <https://vinpearl.com/vi/hotels/vinholidays-fiesta-phu-quoc/rooms>
- Thư viện ảnh: <https://vinpearl.com/vi/hotels/vinholidays-fiesta-phu-quoc/gallery>
- Dữ liệu được lấy ngày 2026-12-13 và lưu tại `data/vinpearl-fiesta-phu-quoc.json`.

Các trường lấy từ nguồn: tên khách sạn, địa chỉ, mô tả, tên/mô tả/diện tích/sức chứa từng hạng phòng,
URL ảnh. Các trường **mô phỏng để test**: số tầng, số phòng vật lý mỗi hạng, giá phòng.

> Chỉ dùng cho môi trường test nội bộ. Nội dung và ảnh thuộc bản quyền của Vinpearl;
> không đưa dữ liệu này lên môi trường công khai. Ảnh có thể tải về backend bằng
> `downloadVinpearlImages.js`; nếu chưa tải, script lưu URL trỏ CDN.

## Cách chạy

Chạy trong thư mục `backend`:

```bash
# Chạy thử, rollback, không ghi database
node db/seed/seedVinpearl.js --dry-run

# Nạp thật
node db/seed/seedVinpearl.js
```

Kết quả mặc định:

- 1 khách sạn `KS0000002` – VinHolidays Fiesta Phú Quốc
- 1 khu, 8 tầng, 7 hạng phòng
- **124 phòng**: 120 phòng độc lập (6 hạng × 20) + 1 nhóm demo gồm 1 phòng đại diện và 3 phòng con cùng tầng
- 8 ảnh khách sạn, 372 ảnh phòng (lưu ở `hinhanhkhachsan` / `hinhanhphong`)
- 1.815 dòng tiện nghi phòng, trong đó 363 dòng là ảnh phòng gắn vào tiện nghi `TNP020`
- 868 dòng giá phòng mô phỏng (124 phòng × 7 ngày tới)
- 121 dòng trạng thái duyệt `TTDP01`: 120 phòng độc lập + phòng đại diện; 3 phòng con kế thừa trạng thái của đại diện

Mô hình phòng của seed:

- Các hạng đầu tạo kiểu **hàng loạt**: mỗi phòng là phòng độc lập (`nhom_phong_ma = NULL`), có trạng thái và tiện nghi riêng.
- Hạng cuối tạo kiểu **đại diện + số lượng**: 1 phòng đại diện + tối đa 3 phòng con cùng tầng; chỉ đại diện có trạng thái/tiện nghi, phòng con kế thừa khi đọc.

Tài khoản đăng nhập:

- Email: `seed.vinpearl@example.local`
- Mật khẩu: `Test@12345`

## Tùy chọn

| Tham số | Ý nghĩa |
|---|---|
| `--dry-run` | Chạy toàn bộ rồi ROLLBACK |
| `--rooms-per-type=20` | Số phòng mỗi hạng; hạng cuối là nhóm demo (1 đại diện + tối đa 3 phòng con) |
| `--floors=8` | Số tầng |
| `--password=...` | Mật khẩu tài khoản test |
| `--no-images` | Không chèn ảnh |
| `--no-amenities` | Không chèn tiện nghi phòng |
| `--no-prices` | Không chèn giá phòng |
| `--help` | In hướng dẫn |

Ví dụ tạo 98 phòng cho mỗi hạng độc lập (6 hạng × 98 + 4 phòng nhóm demo = 592 phòng):

```bash
node db/seed/seedVinpearl.js --rooms-per-type=98 --floors=12
```

## Chạy lại

Script tìm khách sạn theo email seed rồi xóa dữ liệu cũ của chính khách sạn đó
(khu, tầng, phòng, ảnh, tiện nghi, giá, trạng thái duyệt) trước khi tạo lại.
Khách sạn khác trong database không bị ảnh hưởng.

Nếu khách sạn seed đã phát sinh hóa đơn/đánh giá tham chiếu tới phòng, khóa ngoại
`RESTRICT` sẽ chặn xóa; khi đó script báo lỗi và rollback toàn bộ.

## Ảnh phòng hiển thị ở đâu

Màn hình phòng (drawer chi tiết phòng, gallery) **không đọc bảng `hinhanhphong`**.
Frontend dựng gallery từ các dòng `tiennghi_phong` có `pha_link`, nhóm theo tiện nghi:

- `GET /api/tien-nghi-phong?phongMa=...` trả `tn_ma`, `tn_ten`, `pha_link`, ...
- `PhongGallery` lấy mọi dòng có `pha_link`, chú thích ảnh = tên tiện nghi.

Vì vậy script gắn ảnh của từng hạng phòng vào tiện nghi `TNP020`
(“Ban công / Cửa sổ Panorama”, cấu hình ở `photoAmenity` trong file JSON).
Muốn đổi tiện nghi chứa ảnh, sửa `photoAmenity` rồi chạy lại script.

Bảng `hinhanhphong` / `hinhanhkhachsan` hiện không được API nào đọc; dữ liệu ở đó chỉ để
đủ cấu trúc. File `update_image_links.sql` chỉ cập nhật 2 bảng này, **không** làm ảnh
xuất hiện trên màn hình phòng.

## Tải ảnh về hệ thống

Mặc định dữ liệu seed lưu URL ảnh trỏ CDN Vinpearl. Muốn tự lưu ảnh trong backend:

```bash
# Tải toàn bộ ảnh đang dùng (8 ảnh khách sạn + 21 ảnh hạng phòng)
node db/seed/downloadVinpearlImages.js
```

Script tải ảnh vào `backend/public/uploads/seed/vinpearl/`, ghi manifest
`data/vinpearl-images.manifest.json` và sinh file SQL `update_image_links.sql`.
Script **không ghi CSDL**.

Sau khi chạy script, mở `backend/db/seed/update_image_links.sql` và chạy bằng
psql/pgAdmin/DBeaver (người dùng tự chạy):

```powershell
psql -h localhost -p 5432 -U postgres -d ThuongMaiDienTuDuLich -f backend/db/seed/update_image_links.sql
```

Kiểm tra sau khi chạy:

```sql
SELECT haks_link FROM hinhanhkhachsan
 WHERE ks_ma IN (SELECT ks_ma FROM khachsan WHERE ks_email = 'seed.vinpearl@example.local')
 LIMIT 5;

SELECT haphong_link FROM hinhanhphong LIMIT 5;
```

Link đúng có dạng `/uploads/seed/vinpearl/...`. Backend phục vụ thư mục này qua
`/uploads` (đã có trong `server.js`).

Sau khi đã có manifest, chạy lại `seedVinpearl.js` sẽ tự dùng đường dẫn ảnh nội bộ
thay vì URL CDN.
