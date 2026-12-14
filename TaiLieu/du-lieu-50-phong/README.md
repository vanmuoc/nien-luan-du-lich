# Gói dữ liệu 50 phòng – Sen Xanh Riverside Hotel (demo)

Gói dữ liệu **mô phỏng** để tạo một khách sạn demo mới có **50 phòng**, dùng cho kiểm thử nội bộ.
Khách sạn “Sen Xanh Riverside Hotel” là **hư cấu**, không phải khách sạn có thật.

- Không có file SQL, không có script ghi CSDL. Gói chỉ gồm `data.json`, các file CSV và ảnh.
- Mọi thay đổi CSDL do **người dùng tự chạy** (xem mục 5).
- Không đụng tới khách sạn `KS0000001`, `KS0000002` hay bất kỳ dữ liệu nào đang có.

---

## 1. Nội dung gói

| Hạng mục | Số lượng | Ghi chú |
|---|---:|---|
| Khách sạn | 1 | `KS0000003` |
| Khu | 1 | `KHU0000003` |
| Tầng | 5 | `TANG000024` – `TANG000028` |
| Hạng phòng (danh mục phòng) | 4 | `DMP0000012` – `DMP0000015` |
| Phòng | 50 | `P0000140` – `P0000189` |
| Tiện nghi phòng (dòng `tiennghi_phong`) | 1000 | 20 tiện nghi × 50 phòng, mỗi tiện nghi 1 ảnh |
| Khung giờ | 1 | `KG00000004` |
| Dòng giá phòng | 700 | 14 ngày × 50 phòng |
| Trạng thái duyệt phòng | 50 | tất cả `TTDP01` (Chưa gửi duyệt) |
| Ảnh phòng (bảng `hinhanhphong`) | 100 | 2 ảnh / phòng |
| Ảnh khách sạn (bảng `hinhanhkhachsan`) | 16 | mỗi tiện nghi khách sạn 1 ảnh |
| **File ảnh thực tế** | **57** | 20 tiện nghi phòng + 16 tiện nghi khách sạn + 21 toàn cảnh phòng |

> 21 ảnh toàn cảnh phòng có **5 ảnh trùng nội dung** với ảnh khác (đã ghi `trung_voi` trong `manifest.json`), nên thực tế có 16 ảnh khác nhau.

---

## 2. Cấu trúc thư mục

```
TaiLieu/du-lieu-50-phong/
├── README.md                    ← file này
├── data.json                    ← toàn bộ dữ liệu + ánh xạ ảnh
├── manifest.json                ← nguồn, giấy phép, tác giả, kích thước từng ảnh (57 ảnh)
├── csv/                         ← 12 file CSV, nạp theo đúng thứ tự
│   ├── 01_dia_chi.csv
│   ├── 02_khachsan.csv
│   ├── 03_khu.csv
│   ├── 04_tang.csv
│   ├── 05_danhmucphong.csv
│   ├── 06_phong.csv
│   ├── 07_tiennghi_phong.csv
│   ├── 08_phong_khung_gio.csv
│   ├── 09_gia_phong.csv
│   ├── 10_chi_tiet_tt_duyet_phong.csv
│   ├── 11_hinhanhphong.csv
│   └── 12_hinhanhkhachsan.csv
└── images/
    ├── manifest-room-photos.json ← tên file gốc của 21 ảnh Vinpearl (để đối chiếu)
    ├── toan-canh-phong/         ← 21 ảnh toàn cảnh phòng (Vinpearl)
    ├── tien-nghi-phong/         ← 20 ảnh tiện nghi phòng (CC)
    └── tien-nghi-khach-san/     ← 16 ảnh tiện nghi khách sạn (CC)
```

---

## 3. Mã định danh đã dùng

Đã đối chiếu với CSDL ngày **2026-12-13**: không mã nào trùng.

| Bảng | Cột | Giá trị | Ghi chú |
|---|---|---|---|
| `khachsan` | `ks_ma` | `KS0000003` | |
| `dia_chi` | `dc_ma` | `DC0000002` | `xa_ma = 31120` (phường Cái Khế, Cần Thơ — có thật trong bảng `xa`) |
| `khu` | `khu_ma` | `KHU0000003` | |
| `tang` | `tang_stt` | `TANG000024` – `TANG000028` | `tang_ten` = “Tầng 01” – “Tầng 05” |
| `danhmucphong` | `dmp_ma` | `DMP0000012` – `DMP0000015` | thuộc `KS0000003` |
| `phong` | `phong_ma` | `P0000140` – `P0000189` | |
| `tiennghi_phong` | `pha_ma` | `PHA9863491` – `PHA9864490` | 10 ký tự, đúng giới hạn cột |
| `phong_khung_gio` | `kg_ma` | `KG00000004` | |
| `hinhanhphong` | `haphong_ma` | `HP0000373` – `HP0000472` | |
| `hinhanhkhachsan` | `haks_ma` | `HKS0000009` – `HKS0000024` | |
| `gia_phong` | `gp_id` | **không đưa vào CSV** | để sequence tự sinh |
| `chi_tiet_tt_duyet_phong` | `id` | **không đưa vào CSV** | để sequence tự sinh |

Phân bố phòng:

| Tầng | Hạng phòng | Số phòng | Mã phòng | Giá mô phỏng / đêm |
|---|---|---|---:|---:|
| Tầng 01 | Standard Hướng Phố | 10 | `P0000140` – `P0000149` | 850.000 |
| Tầng 02 | Standard Hướng Phố | 10 | `P0000150` – `P0000159` | 850.000 |
| Tầng 03 | Superior Hướng Sông | 10 | `P0000160` – `P0000169` | 1.150.000 |
| Tầng 04 | Deluxe Ban Công | 10 | `P0000170` – `P0000179` | 1.450.000 |
| Tầng 05 | Family Suite | 10 | `P0000180` – `P0000189` | 2.100.000 |

---

## 4. Ánh xạ CSV → bảng

| File CSV | Bảng đích | Cột (đúng thứ tự trong file) | Số dòng dữ liệu |
|---|---|---|---:|
| `01_dia_chi.csv` | `dia_chi` | `dc_ma, dc_mota, dc_gps, xa_ma` | 1 |
| `02_khachsan.csv` | `khachsan` | `ks_ma, ks_ten, ks_sdt, ks_ts_tang, ks_ts_phong, ks_danhgia, ks_email, ks_hashpass, ks_theodoi, dc_ma` | 1 |
| `03_khu.csv` | `khu` | `khu_ma, khu_ten, khu_mota, ks_ma` | 1 |
| `04_tang.csv` | `tang` | `tang_stt, tang_ten, khu_ma, thu_tu` | 5 |
| `05_danhmucphong.csv` | `danhmucphong` | `dmp_ma, dmp_ten, dmp_mota, dmp_icon, dmp_danhgia, ks_ma` | 4 |
| `06_phong.csv` | `phong` | `phong_ma, phong_ten, phong_succhua, phong_luotthich, phong_danhgia, phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma, is_dai_dien, nhom_phong_ma` | 50 |
| `07_tiennghi_phong.csv` | `tiennghi_phong` | `tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu` | 1000 |
| `08_phong_khung_gio.csv` | `phong_khung_gio` | `kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma` | 1 |
| `09_gia_phong.csv` | `gia_phong` | `gp_thoidiem, gp_giathue, phong_ma, kg_ma, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc, so_luong` | 700 |
| `10_chi_tiet_tt_duyet_phong.csv` | `chi_tiet_tt_duyet_phong` | `phong_ma, ttdp_ma, yeu_cau_ks, phan_hoi_san` | 50 |
| `11_hinhanhphong.csv` | `hinhanhphong` | `haphong_ma, haphong_link, haphong_anhchinh, haphong_mota, phong_ma` | 100 |
| `12_hinhanhkhachsan.csv` | `hinhanhkhachsan` | `haks_ma, haks_link, haks_anhchinh, haks_mota, haks_sothutu, ks_ma` | 16 |

Tất cả CSV: **UTF-8, không BOM, có dòng tiêu đề, phân cách dấu phẩy, xuống dòng CRLF**. Ô rỗng = `NULL`.

---

## 5. Cách nạp (người dùng tự chạy)

### 5.1. Copy ảnh trước

Sao chép **nội dung** thư mục `images/` vào:

```
backend/public/uploads/du-lieu-50-phong/
```

Sau khi copy, cấu trúc phải là:

```
backend/public/uploads/du-lieu-50-phong/
├── toan-canh-phong/phong-01.jpg … phong-21.jpg
├── tien-nghi-phong/TNP001-air-conditioner.jpg … TNP020-balcony-view.jpg
└── tien-nghi-khach-san/TNC001-restaurant.jpg … TNC017-car-rental.jpg
```

Lý do: `pha_link`/`haphong_link`/`haks_link` trong gói đã ghi sẵn dạng
`/uploads/du-lieu-50-phong/...`, khớp với cách backend phục vụ file tĩnh.

### 5.2. Nạp CSV

Nạp **đúng thứ tự 01 → 12** (sau này là bảng có khóa ngoại trỏ về bảng trước).
Có thể dùng pgAdmin (Import/Export Data), DBeaver, hoặc `psql`.

Ví dụ bằng `psql` (chạy tại thư mục gốc repo, thay đường dẫn tuyệt đối cho đúng máy bạn):

```text
\encoding UTF8
\copy dia_chi (dc_ma, dc_mota, dc_gps, xa_ma) FROM 'D:/Niên Luận/Project_Nien_Luan/TaiLieu/du-lieu-50-phong/csv/01_dia_chi.csv' WITH (FORMAT csv, HEADER true)
\copy khachsan (ks_ma, ks_ten, ks_sdt, ks_ts_tang, ks_ts_phong, ks_danhgia, ks_email, ks_hashpass, ks_theodoi, dc_ma) FROM 'D:/Niên Luận/Project_Nien_Luan/TaiLieu/du-lieu-50-phong/csv/02_khachsan.csv' WITH (FORMAT csv, HEADER true)
\copy khu (khu_ma, khu_ten, khu_mota, ks_ma) FROM 'D:/Niên Luận/Project_Nien_Luan/TaiLieu/du-lieu-50-phong/csv/03_khu.csv' WITH (FORMAT csv, HEADER true)
\copy tang (tang_stt, tang_ten, khu_ma, thu_tu) FROM 'D:/Niên Luận/Project_Nien_Luan/TaiLieu/du-lieu-50-phong/csv/04_tang.csv' WITH (FORMAT csv, HEADER true)
\copy danhmucphong (dmp_ma, dmp_ten, dmp_mota, dmp_icon, dmp_danhgia, ks_ma) FROM 'D:/Niên Luận/Project_Nien_Luan/TaiLieu/du-lieu-50-phong/csv/05_danhmucphong.csv' WITH (FORMAT csv, HEADER true)
\copy phong (phong_ma, phong_ten, phong_succhua, phong_luotthich, phong_danhgia, phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma, is_dai_dien, nhom_phong_ma) FROM 'D:/Niên Luận/Project_Nien_Luan/TaiLieu/du-lieu-50-phong/csv/06_phong.csv' WITH (FORMAT csv, HEADER true)
\copy tiennghi_phong (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu) FROM 'D:/Niên Luận/Project_Nien_Luan/TaiLieu/du-lieu-50-phong/csv/07_tiennghi_phong.csv' WITH (FORMAT csv, HEADER true)
\copy phong_khung_gio (kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma) FROM 'D:/Niên Luận/Project_Nien_Luan/TaiLieu/du-lieu-50-phong/csv/08_phong_khung_gio.csv' WITH (FORMAT csv, HEADER true)
\copy gia_phong (gp_thoidiem, gp_giathue, phong_ma, kg_ma, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc, so_luong) FROM 'D:/Niên Luận/Project_Nien_Luan/TaiLieu/du-lieu-50-phong/csv/09_gia_phong.csv' WITH (FORMAT csv, HEADER true)
\copy chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, yeu_cau_ks, phan_hoi_san) FROM 'D:/Niên Luận/Project_Nien_Luan/TaiLieu/du-lieu-50-phong/csv/10_chi_tiet_tt_duyet_phong.csv' WITH (FORMAT csv, HEADER true)
\copy hinhanhphong (haphong_ma, haphong_link, haphong_anhchinh, haphong_mota, phong_ma) FROM 'D:/Niên Luận/Project_Nien_Luan/TaiLieu/du-lieu-50-phong/csv/11_hinhanhphong.csv' WITH (FORMAT csv, HEADER true)
\copy hinhanhkhachsan (haks_ma, haks_link, haks_anhchinh, haks_mota, haks_sothutu, ks_ma) FROM 'D:/Niên Luận/Project_Nien_Luan/TaiLieu/du-lieu-50-phong/csv/12_hinhanhkhachsan.csv' WITH (FORMAT csv, HEADER true)
```

Lưu ý:

- `\copy` là lệnh phía client của `psql`; đường dẫn tính theo thư mục đang đứng.
- Nếu import bằng công cụ khác, nhớ **bỏ trống** cột `gp_id` (bảng `gia_phong`) và `id` (bảng `chi_tiet_tt_duyet_phong`).
- Toàn bộ nên chạy trong **một transaction** để lỗi giữa đường thì `ROLLBACK` sạch.
- Bảng `tang` có ràng buộc UNIQUE (`khu_ma`, `tang_ten`), còn lại chỉ kiểm tra khóa chính.

### 5.3. Kiểm tra sau khi nạp

```sql
SELECT 'khachsan' AS bang, COUNT(*) FROM khachsan WHERE ks_ma = 'KS0000003'
UNION ALL SELECT 'khu', COUNT(*) FROM khu WHERE ks_ma = 'KS0000003'
UNION ALL SELECT 'tang', COUNT(*) FROM tang WHERE khu_ma = 'KHU0000003'
UNION ALL SELECT 'danhmucphong', COUNT(*) FROM danhmucphong WHERE ks_ma = 'KS0000003'
UNION ALL SELECT 'phong', COUNT(*) FROM phong WHERE phong_ma BETWEEN 'P0000140' AND 'P0000189'
UNION ALL SELECT 'tiennghi_phong', COUNT(*) FROM tiennghi_phong WHERE phong_ma BETWEEN 'P0000140' AND 'P0000189'
UNION ALL SELECT 'gia_phong', COUNT(*) FROM gia_phong WHERE phong_ma BETWEEN 'P0000140' AND 'P0000189'
UNION ALL SELECT 'chi_tiet_tt_duyet_phong', COUNT(*) FROM chi_tiet_tt_duyet_phong WHERE phong_ma BETWEEN 'P0000140' AND 'P0000189'
UNION ALL SELECT 'hinhanhphong', COUNT(*) FROM hinhanhphong WHERE phong_ma BETWEEN 'P0000140' AND 'P0000189'
UNION ALL SELECT 'hinhanhkhachsan', COUNT(*) FROM hinhanhkhachsan WHERE ks_ma = 'KS0000003';
```

Kết quả mong đợi: `1, 1, 5, 4, 50, 1000, 700, 50, 100, 16`.

Kiểm tra khóa ngoại / ảnh thiếu:

```sql
-- Phòng nào không đủ 20 tiện nghi?
SELECT p.phong_ma, COUNT(tp.tn_ma) AS so_tien_nghi
  FROM phong p
  LEFT JOIN tiennghi_phong tp ON tp.phong_ma = p.phong_ma
 WHERE p.phong_ma BETWEEN 'P0000140' AND 'P0000189'
 GROUP BY p.phong_ma
HAVING COUNT(tp.tn_ma) <> 20;

-- Dòng tiện nghi trỏ tới đường dẫn không thuộc gói
SELECT pha_link FROM tiennghi_phong
 WHERE phong_ma BETWEEN 'P0000140' AND 'P0000189'
   AND pha_link NOT LIKE '/uploads/du-lieu-50-phong/%';

-- Mỗi phòng có đúng 1 ảnh chính
SELECT phong_ma, COUNT(*) FROM hinhanhphong
 WHERE phong_ma BETWEEN 'P0000140' AND 'P0000189' AND haphong_anhchinh
 GROUP BY phong_ma HAVING COUNT(*) <> 1;
```

Ba câu trên phải trả về **0 dòng**.

---

## 6. Tài khoản đăng nhập demo

| Trường | Giá trị |
|---|---|
| Email | `demo50@example.local` |
| Mật khẩu | `Test@12345` |
| Hash lưu trong `ks_hashpass` | bcrypt cost 10, sinh bằng `bcryptjs` |

Mật khẩu chỉ dùng cho môi trường test nội bộ.

---

## 7. Ảnh và bản quyền

### 7.1. Cách gắn ảnh vào dữ liệu

| Nhóm ảnh | Bảng nhận link | Cột |
|---|---|---|
| `tien-nghi-phong/` | `tiennghi_phong` (20 dòng / phòng, mỗi `tn_ma` 1 ảnh) | `pha_link` |
| `toan-canh-phong/` | `hinhanhphong` (2 ảnh / phòng) | `haphong_link` |
| `tien-nghi-khach-san/` | `hinhanhkhachsan` (1 ảnh / tiện nghi) | `haks_link` |

Đường dẫn trong dữ liệu: `/uploads/du-lieu-50-phong/<nhóm>/<tên-file>.jpg`.

Quy ước thêm:

- Ảnh tiện nghi phòng **luôn** đặt tên `TNPxxx-<slug>.jpg` và gắn đúng `tn_ma` tương ứng; không dùng ảnh toàn cảnh phòng cho tiện nghi.
- `hinhanhphong`: ảnh thứ nhất của mỗi phòng có `haphong_anhchinh = true` và **luôn là ảnh toàn cảnh phòng** (không phải ảnh phòng tắm); ảnh thứ hai có thể là phòng tắm.

### 7.2. Bản quyền

- **`toan-canh-phong/` (21 ảnh)**: thuộc bản quyền **Vinpearl**, lấy từ bộ ảnh đã có sẵn trong repo (`backend/public/uploads/seed/vinpearl/rooms`). **Chỉ dùng nội bộ để kiểm thử**, không đưa lên môi trường công khai.
- **`tien-nghi-phong/` (20 ảnh) + `tien-nghi-khach-san/` (16 ảnh)**: tải từ **Wikimedia Commons**, giấy phép CC0 / CC BY / CC BY-SA. Chi tiết tác giả, giấy phép, trang nguồn xem `manifest.json`.

### 7.3. Nguồn ảnh tiện nghi (Wikimedia Commons)

| Mã | Tiện nghi | File | Tác giả | Giấy phép | Trang nguồn |
|---|---|---|---|---|---|
| `TNP001` | Điều hòa nhiệt độ | `TNP001-air-conditioner.jpg` | Dinkun Chen | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | https://commons.wikimedia.org/wiki/File:Panasonic_AIR_CONDITIONER_INDOOR_UNIT_CS-C10KJ2.jpg |
| `TNP002` | TV thông minh | `TNP002-smart-tv.jpg` | Ken Srail from North Olmsted, OH | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | https://commons.wikimedia.org/wiki/File:Cedar_Point%27s_Express_Hotel_room_(34304304175).jpg |
| `TNP003` | Wi-Fi tốc độ cao | `TNP003-wifi-router.jpg` | Syced | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | https://commons.wikimedia.org/wiki/File:ELECOM_WRC-300FEBK_WPS_WiFi_router_2.jpg |
| `TNP004` | Két sắt an toàn | `TNP004-safe.jpg` | Okurclouk Hopwen | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | https://commons.wikimedia.org/wiki/File:Macau_%E6%BE%B3%E9%96%80JW%E8%90%AC%E8%B1%AA%E9%85%92%E5%BA%97_JW_Marriott_Hotel_room_interior_Oct_2015_Elsafe_Assa_Abloy_safe_box_button_penal_Zenith.JPG |
| `TNP005` | Ổ cắm đa năng & Cổng USB | `TNP005-power-outlets.jpg` | Wpcpey | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | https://commons.wikimedia.org/wiki/File:MTR_CRH380A_AC_power_plugs_and_sockets_201710.jpg |
| `TNP006` | Loa Bluetooth | `TNP006-bluetooth-speaker.jpg` | Trougnouf | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://commons.wikimedia.org/wiki/File:JBL_Flip_3_bluetooth_speaker_(DSCF2653).jpg |
| `TNP007` | Điện thoại bàn | `TNP007-desk-phone.jpg` | Shuma Shuam CHENMIEL | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | https://commons.wikimedia.org/wiki/File:ZS_%E4%B8%AD%E5%B1%B1%E5%B8%82_Zhongshan_%E5%8F%A4%E9%8E%AE_Guzhen_%E7%87%88%E9%83%BD%E6%99%82%E4%BB%A3%E9%85%92%E5%BA%97_Light_Era_Hotel_room_deck_telephone_set_May_2023_Px3.jpg |
| `TNP008` | Bộ vệ sinh cá nhân | `TNP008-toiletries.jpg` | Matt @ PEK from Taipei, Taiwan | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | https://commons.wikimedia.org/wiki/File:Bath_amenities_%26_toiletries_(2940557801).jpg |
| `TNP009` | Bộ tắm cao cấp | `TNP009-bathrobe.jpg` | Artur Bergman | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | https://commons.wikimedia.org/wiki/File:Bathrobes!.jpg |
| `TNP010` | Máy sấy tóc | `TNP010-hair-dryer.jpg` | JohnLEE Brothers | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | https://commons.wikimedia.org/wiki/File:MC_%E6%BE%B3%E9%96%80_Macau_%E6%BE%B3%E9%96%80%E5%8D%8A%E5%B3%B6_Macao_Peninsula_%E5%BE%97%E5%8B%9D%E9%A6%AC%E8%B7%AF_2_Estrada_da_Vit%C3%B3ria_%E7%9A%87%E9%83%BD%E9%85%92%E5%BA%97_Royal_Macau_Hotel_hotel_%E6%B5%B4%E5%AE%A4_bathroom_electric_hair_dryer_November_2024_R12S_01.jpg |
| `TNP011` | Áo tắm & Dép đi trong phòng | `TNP011-slippers.jpg` | Uri Tours | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | https://commons.wikimedia.org/wiki/File:Koryo_Hotel_-_room_slippers_(11416588205).jpg |
| `TNP012` | Bộ khăn tắm | `TNP012-bath-towels.jpg` | Gindcheoutarkoadf OK | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | https://commons.wikimedia.org/wiki/File:HK_TKT_%E5%A4%A7%E8%A7%92%E5%92%80%E9%81%93_86_Tai_Kok_Tsui_Road_%E4%B9%9D%E9%BE%8D%E7%8F%80%E9%BA%97%E9%85%92%E5%BA%97_Rosedale_Kowloon_Hotel_room_bathroom_mirror_n_white_bowels_September_2021_SS2.jpg |
| `TNP013` | Bồn tắm / Jacuzzi | `TNP013-bathtub.jpg` | Coruberbenda | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | https://commons.wikimedia.org/wiki/File:HK_Disneyland_Hotel_Room_Bathtub_%E6%B5%B4%E7%BC%B8%E9%98%B2%E6%BB%91%E6%AF%AF_Rubbermaid_rubber_carpet.JPG |
| `TNP014` | Nước uống miễn phí | `TNP014-water-bottle.jpg` | Philippe Alès | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | https://commons.wikimedia.org/wiki/File:Quiet_time_in_Hotel_Ibis.JPG |
| `TNP015` | Ấm siêu tốc & Bộ pha trà/cà phê | `TNP015-kettle.jpg` | Rafa | [Public domain](https://commons.wikimedia.org/wiki/Commons:Public_domain) | https://commons.wikimedia.org/wiki/File:Electric_kettle_phillips_white.JPG |
| `TNP016` | Tủ lạnh nhỏ (Mini-bar) | `TNP016-minibar.jpg` | Kooltech at English Wikipedia | [Public domain](https://commons.wikimedia.org/wiki/Commons:Public_domain) | https://commons.wikimedia.org/wiki/File:Kooltech_Automatic_Minibar_40liter.jpg |
| `TNP017` | Bàn làm việc & Đèn đọc sách | `TNP017-desk-lamp.jpg` | Elisete Reis | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | https://commons.wikimedia.org/wiki/File:Mobili%C3%A1rio_do_quarto_da_Pousada_de_Estoi.jpg |
| `TNP018` | Tủ quần áo & Bàn là | `TNP018-wardrobe.jpg` | Herter Brothers | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | https://commons.wikimedia.org/wiki/File:Wardrobe_MET_DP235302.jpg |
| `TNP019` | Rèm cửa chắn sáng | `TNP019-blackout-curtains.jpg` | Derek Jensen (Tysto) | [Public domain](https://commons.wikimedia.org/wiki/Commons:Public_domain) | https://commons.wikimedia.org/wiki/File:Hotel-room-renaissance-columbus-ohio.jpg |
| `TNP020` | Ban công / Cửa sổ Panorama | `TNP020-balcony-view.jpg` | William Cho | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | https://commons.wikimedia.org/wiki/File:A_View_from_balcony_of_Grand_Prince_Hotel,_New-Takanawa_%E2%80%93_Japan_(4120516589).jpg |
| `TNC001` | Nhà hàng ẩm thực | `TNC001-restaurant.jpg` | PPR 19 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | https://commons.wikimedia.org/wiki/File:The_Peninsula_Paris%27_Chinese_restaurant_LiLi,_12_August_2014.jpg |
| `TNC002` | Quầy bar / Rooftop Bar | `TNC002-bar.jpg` | David Adam Kess | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | https://commons.wikimedia.org/wiki/File:Le_Parc_Hotel,_Quito_(interior,_bar).jpg |
| `TNC003` | Dịch vụ ăn uống tại phòng (Room Service) | `TNC003-room-service.jpg` | Simon Harriyott from Uckfield, England | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | https://commons.wikimedia.org/wiki/File:Room_service_trays_in_the_kitchen_(5515506545).jpg |
| `TNC004` | Bể bơi | `TNC004-pool.jpg` | Lebu Ayiga | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | https://commons.wikimedia.org/wiki/File:Swimming_pool_and_Makuti-thatched_villa_in_Malindi.jpg |
| `TNC005` | Phòng tập Gym / Fitness center | `TNC005-gym.jpg` | Zorro2212 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | https://commons.wikimedia.org/wiki/File:Gym_in_Andels_Hotel,_%C5%81%C3%B3d%C5%BA.jpg |
| `TNC006` | Khu vực Spa & Sauna | `TNC006-spa.jpg` | Kyakwera | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | https://commons.wikimedia.org/wiki/File:Emotions_spa_and_Lounge_2.jpg |
| `TNC007` | Phòng hội nghị / Tiệc cưới | `TNC007-conference.jpg` | ZaraHotels | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | https://commons.wikimedia.org/wiki/File:Continental_Hotel_Zara_(former_Hung%C3%A1ria_Bath)._Conference_room._-_Budapest.jpg |
| `TNC008` | Trung tâm doanh nhân (Business Center) | `TNC008-business-center.jpg` | Opera Cadet from PARIS, FRANCE | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | https://commons.wikimedia.org/wiki/File:Lobby_business_center_2_-_Paris_Opera_Cadet_Hotel.jpg |
| `TNC009` | Câu lạc bộ trẻ em (Kid's Club) | `TNC009-kids-club.jpg` | AscottThonglorBangkok | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | https://commons.wikimedia.org/wiki/File:SR_Thailand_BKK_Asc_Thonglor_Playroom_-LR.jpg |
| `TNC010` | Dịch vụ lễ tân 24/7 | `TNC010-reception.jpg` | Basile Morin | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | https://commons.wikimedia.org/wiki/File:Reception_hall_with_reflecting_floor_and_chandelier_at_The_Fullerton_Bay_Hotel_Singapore.jpg |
| `TNC011` | Dịch vụ giặt ủi | `TNC011-laundry.jpg` | R. Henrik Nilsson | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | https://commons.wikimedia.org/wiki/File:Condominium_laundry_room_in_Gothenburg_Sweden_2025.jpg |
| `TNC012` | Dịch vụ giữ hành lý | `TNC012-luggage-cart.jpg` | User:Mattes | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | https://commons.wikimedia.org/wiki/File:Porter_luggage_carts.JPG |
| `TNC013` | Quầy đổi ngoại tệ | `TNC013-currency-exchange.jpg` | N509FZ | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | https://commons.wikimedia.org/wiki/File:Currency_exchange_counter_at_ZBAD_4F_(20190926162248).jpg |
| `TNC014` | Bãi đỗ xe & Valet parking | `TNC014-parking.jpg` | Ian S | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | https://commons.wikimedia.org/wiki/File:The_car_park,_Station_Hotel,_Hunslet_-_geograph.org.uk_-_3858976.jpg |
| `TNC016` | Dịch vụ đưa đón sân bay | `TNC016-airport-shuttle.jpg` | D464-Darren Hall | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | https://commons.wikimedia.org/wiki/File:Flyer_Bus_bus_(97-D-52078),_Dublin_Airport_long_term_car_park_shuttle,_October_1997.jpg |
| `TNC017` | Dịch vụ cho thuê xe | `TNC017-car-rental.jpg` | Jthompson5254 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | https://commons.wikimedia.org/wiki/File:Enterprise_Rent-a-Car_Rental_Counter_at_TTN.JPG |

> Ảnh đã được thu nhỏ về chiều rộng tối đa 1600px và lưu JPEG chất lượng 85. Bản gốc dùng để đối chiếu là URL trong `manifest.json` (khóa `url_goc`).

### 7.4. Ảnh toàn cảnh phòng

21 file `images/toan-canh-phong/phong-01.jpg` … `phong-21.jpg`, lấy từ bộ ảnh VinHolidays Fiesta Phú Quốc đã có trong repo (`backend/public/uploads/seed/vinpearl/rooms`). Tên file gốc ghi trong `images/manifest-room-photos.json`. Bản quyền thuộc Vinpearl, chỉ dùng nội bộ để kiểm thử, không đưa lên môi trường công khai.

---

## 8. Giới hạn đã biết

1. **Giao diện không đọc `hinhanhphong`/`hinhanhkhachsan`.** Gallery ảnh phòng lấy từ `tiennghi_phong.pha_link` (nhóm theo `tn_ma`), còn ảnh khách sạn hiện chưa có màn hình hiển thị. Hai bảng này vẫn được nạp đủ để dữ liệu đầy đủ và dùng về sau.
2. **Không có tiện nghi khách sạn `TNC015`** trong bảng `tien_nghi` (chỉ có 16 mã: TNC001–TNC014, TNC016, TNC017), nên gói có 16 ảnh tiện nghi khách sạn thay vì 17.
3. **`ks_danhgia = NULL`** vì khách sạn mới chưa có đánh giá. Nếu muốn hiển thị số, cập nhật tay sau khi có quy tắc tính điểm.
4. **5 ảnh toàn cảnh trùng nội dung** (`phong-10`, `phong-13`, `phong-16`, `phong-18`, `phong-20`), đã ghi rõ trong `manifest.json` ở khóa `trung_voi`.
5. **Giá phòng là giá mô phỏng**, áp dụng cho 14 ngày `2026-12-14` → `2026-12-27`. Muốn demo dài hơn thì nhân bản dòng trong `09_gia_phong.csv` với ngày mới.
6. **Trạng thái duyệt `TTDP01` (Chưa gửi duyệt)** cho cả 50 phòng, giống dữ liệu seed hiện có. Phòng sẽ không xuất hiện ở màn hình duyệt của sàn cho tới khi được gửi duyệt.
7. **`phong.ndv_ma = NDV_4043`** (“Dịch vụ khách sạn”), cùng giá trị mà validator và dữ liệu seed đang dùng.
8. Mã `pha_ma`, `haphong_ma`, `haks_ma` được kiểm tra không trùng với CSDL ngày **2026-12-13**. Nếu CSDL đã phát sinh thêm dữ liệu sau ngày đó, cần kiểm lại trước khi nạp.
9. `nhom_phong_ma = NULL` và `is_dai_dien = false` cho cả 50 phòng: mỗi phòng là một phòng vật lý độc lập, không gộp nhóm.

---

## 9. Nguồn tham chiếu

- Tên và mã tiện nghi (`TNP001`–`TNP020`, `TNC001`–`TNC014`, `TNC016`, `TNC017`) đọc trực tiếp từ bảng `tien_nghi`.
- Hạng phòng dùng mã có sẵn trong bảng `loaiphong`: `STD`, `SUP`, `DLX`, `FAM`.
- Địa chỉ dùng `xa_ma = 31120` (phường Cái Khế, Cần Thơ) có sẵn trong bảng `xa`.
- Cấu trúc dữ liệu tham khảo từ `backend/db/seed/data/vinpearl-fiesta-phu-quoc.json` và `backend/db/seed/seedVinpearl.js`.
