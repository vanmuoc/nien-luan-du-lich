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
> không đưa dữ liệu này lên môi trường công khai. Ảnh được lưu dưới dạng URL trỏ CDN,
> script không tải file về.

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
- 140 phòng (20 phòng/hạng)
- 8 ảnh khách sạn, 420 ảnh phòng
- 1.820 dòng tiện nghi phòng
- 980 dòng giá phòng mô phỏng (7 ngày tới)
- 140 dòng trạng thái duyệt (trộn TTDP01/TTDP02/TTDP03)

Tài khoản đăng nhập:

- Email: `seed.vinpearl@example.local`
- Mật khẩu: `Test@12345`

## Tùy chọn

| Tham số | Ý nghĩa |
|---|---|
| `--dry-run` | Chạy toàn bộ rồi ROLLBACK |
| `--rooms-per-type=20` | Số phòng vật lý mỗi hạng |
| `--floors=8` | Số tầng |
| `--password=...` | Mật khẩu tài khoản test |
| `--no-images` | Không chèn ảnh |
| `--no-amenities` | Không chèn tiện nghi phòng |
| `--no-prices` | Không chèn giá phòng |
| `--help` | In hướng dẫn |

Ví dụ tạo 98 phòng/hạng (686 phòng, gần với 687 phòng thực tế của khách sạn):

```bash
node db/seed/seedVinpearl.js --rooms-per-type=98 --floors=12
```

## Chạy lại

Script tìm khách sạn theo email seed rồi xóa dữ liệu cũ của chính khách sạn đó
(khu, tầng, phòng, ảnh, tiện nghi, giá, trạng thái duyệt) trước khi tạo lại.
Khách sạn khác trong database không bị ảnh hưởng.

Nếu khách sạn seed đã phát sinh hóa đơn/đánh giá tham chiếu tới phòng, khóa ngoại
`RESTRICT` sẽ chặn xóa; khi đó script báo lỗi và rollback toàn bộ.
