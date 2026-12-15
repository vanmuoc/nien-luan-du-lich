# UC-KH-PHONG-01 — Xem phòng công khai cho khách hàng

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-PHONG-01` |
| Actor | Khách (công khai — không cần đăng nhập); đăng nhập không bắt buộc |
| API | `GET /api/cong-khai/phong`, `GET /api/cong-khai/phong/:phongMa` |
| Màn hình | `/phong` (danh sách), `/phong/:phongMa` (chi tiết) |
| Quy tắc liên quan | `API-07`, `PERF-07`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `E2E-01..07`, `BE-SQL-*`, `NOFAB-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách xem được danh sách phòng đang bán và chi tiết một phòng (ảnh, tiện nghi, khung giờ, giá theo ngày)
mà không cần tài khoản — giống trang chi tiết phòng của localhome.

## §2. Tiền điều kiện

- Phòng **bán được** khi thuộc một trong ba loại (alias bảng `phong` là `p`):
  - phòng đại diện của nhóm: `p.is_dai_dien = TRUE`;
  - phòng độc lập: `p.nhom_phong_ma IS NULL`;
  - phòng thuộc nhóm **không còn** phòng đại diện (dữ liệu cũ):
    `NOT EXISTS (SELECT 1 FROM phong dai WHERE dai.nhom_phong_ma = p.nhom_phong_ma AND dai.is_dai_dien = TRUE)`.
- Phòng **vật lý** của một nhóm còn phòng đại diện (`is_dai_dien = FALSE` và `nhom_phong_ma` trỏ tới
  nhóm có đại diện) **không** hiện riêng với khách — khách chỉ thấy phòng đại diện của nhóm.
- Phòng được **công khai** khi vừa “bán được” vừa có trạng thái duyệt mới nhất trong
  `chi_tiet_tt_duyet_phong` của **chính phòng đó** là `TTDP03` (Đã Duyệt). “Mới nhất” xác định bằng
  `thoigian DESC, id DESC` (giống mọi truy vấn trạng thái khác trong repo; `thoigian` cho phép `NULL`).
- Ba nơi dùng **cùng một** mệnh đề SQL trong `backend/src/shared/utils/phongCongKhai.js`
  (`WHERE_PHONG_DAI_DIEN_HOAC_DOC_LAP`, `WHERE_PHONG_CONG_KHAI`): danh sách phòng của khách sạn,
  danh sách phòng sàn duyệt và trang khách — lệch nhau là phòng đã duyệt vẫn không hiện với khách.
- Khách sạn/phòng có ít nhất 1 dòng `gia_phong` (không bắt buộc để hiện, nhưng để có giá).

## §3. Hậu điều kiện

- Chỉ đọc, không ghi bảng nào (không tăng `phong_luotxem` trong UC này).

## §4. Dữ liệu vào

`GET /api/cong-khai/phong`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `page` | số | Không | ≥ 1, mặc định 1 (`parsePaging`) |
| `pageSize` | số | Không | 1–100, mặc định 20 (`parsePaging`) |
| `q` | chuỗi | Không | ≤ 50 ký tự, tìm theo tên phòng hoặc tên khách sạn |
| `tinh` | chuỗi | Không | ≤ 10 ký tự, mã tỉnh (`tinh.th_ma`) |

`GET /api/cong-khai/phong/:phongMa`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phongMa` | chuỗi | Có | ≤ 10 ký tự, đúng định dạng mã phòng |
| `soNgay` | số | Không | 1–30, mặc định 14 |

## §5. Dữ liệu ra

Danh sách — `200`:

```json
{
  "data": [
    {
      "phong_ma": "P0000140",
      "phong_ten": "Phòng Phổ Thông",
      "phong_succhua": 2,
      "ks_ma": "KS00000002",
      "ks_ten": "Khách Sạn Châu Á",
      "dia_chi": null,
      "xa_ten": null,
      "th_ten": null,
      "dmp_ten": "Phòng Giường Đơn",
      "lp_ten": "Single Room",
      "anh_chinh": "/uploads/hinhanh_phong/hap-xxx.jpg",
      "gia_tu": 500000,
      "so_khung_gio": 1,
      "phong_danhgia": 0,
      "so_danh_gia": 0
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

`số` (numeric) đã đổi sang number ở service, `null` giữ nguyên.

Chi tiết - `200`:

```json
{
  "data": {
    "phong": { "phong_ma": "P0000140", "phong_ten": "Phòng Phổ Thông", "phong_succhua": 2, "lp_ten": "Single Room", "dmp_ten": "Phòng Giường Đơn", "so_danh_gia": 0, "phong_danhgia": 0 },
    "khachSan": { "ks_ma": "KS00000002", "ks_ten": "Khách Sạn Châu Á", "ks_sdt": "0798239093", "ks_danhgia": 0, "dia_chi": "Ấp trường Khánh 1", "xa_ten": "Thạnh Hòa", "th_ten": "Cần Thơ", "map_url": "https://www.google.com/maps/place/..." },
    "anhPhong": [{ "haphong_ma": "HP0000019", "link": "/uploads/hinhanh_phong/hap-xxx.jpg", "mota": null, "anhchinh": true, "sothutu": 1 }],
    "tienNghi": [{ "tn_ma": "TN0000001", "tn_ten": "Wifi", "tn_mota": null, "anh": null }],
    "khungGio": [{ "kg_ma": "KG00000003", "kg_ten": "Qua đêm", "kg_checkin": "18:00:00", "kg_checkout": "06:00:00" }],
    "lichGia": [
      { "ngay": "2026-12-15", "mucGia": [{ "kg_ma": "KG00000003", "gia": 500000 }] }
    ],
    "soNgay": 14,
    "tuNgay": "2026-12-15",
    "denNgay": "2026-12-28",
    "gia_tu": 500000
  }
}
```

Quy tắc chọn giá:

- `gia_tu` = giá nhỏ nhất trong các dòng `gia_phong` đang hiệu lực **hôm nay**
  (`gp_ngaybatdau <= hôm nay AND (gp_ngayketthuc IS NULL OR gp_ngayketthuc >= hôm nay)`), không có thì `null`.
- `lichGia`: với mỗi ngày trong `soNgay` và mỗi khung giờ của khách sạn, lấy dòng
  `gp_ten_dot = 'MẶC ĐỊNH'` phủ ngày đó; nhiều dòng phủ (không nên xảy ra) thì chọn `gp_ngaybatdau` lớn nhất, rồi `gp_id` lớn nhất. Không có dòng ⇒ `gia = null` (giao diện hiện “—”).
- Ngày trả về dạng `YYYY-MM-DD` (dùng `formatDateOnly`), không dùng `toISOString()`.
- `anh_chinh` = ảnh có `anhchinh = true`, nếu không có thì ảnh `sothutu` nhỏ nhất.
- `tienNghi`: mỗi tiện nghi **một dòng** dù tiện nghi đó có nhiều ảnh (`tiennghi_phong` có PK
  `(tn_ma, phong_ma, pha_ma)` nên một tiện nghi nhiều ảnh là nhiều dòng); `anh` = ảnh tiện nghi chính
  (`pha_anhchinh = true` trước, rồi `pha_sothutu`, rồi `pha_ma`), không có ảnh ⇒ `null`.
  Thứ tự dòng theo `tn_sothutu` rồi tên tiện nghi.
- `khachSan.map_url` = `dia_chi.dc_gps` của khách sạn (link bản đồ khách sạn tự nhập ở hồ sơ), đã
  chuẩn hoá bằng `normalizeMapUrl`: chỉ nhận `http:`/`https:`, thiếu hoặc sai scheme ⇒ `null` và giao
  diện **ẩn** dòng “Bản đồ”. Không trả `dc_gps` thô ngoài trường này.
- Không trả `ks_email`, `ks_hashpass`, `kh_*`.
- Chi tiết phòng trả thêm `khu` + `dichVu` (dịch vụ khu đó cung cấp) theo `UC-KH-PHONG-02` §5.

## §6. Luồng chính

1. Khách mở `/phong`; trang gọi API danh sách với `page=1&pageSize=20`.
2. Model lọc phòng đại diện/độc lập + duyệt `TTDP03`, join `tang → khu → khachsan`, join ảnh chính, join giá đang hiệu lực; đếm `total` bằng query riêng.
3. Trả `data` + `meta`; giao diện hiện lưới thẻ phòng (ảnh, tên, khách sạn, giá từ, số khung giờ).
4. Khách bấm một thẻ ⇒ `/phong/:phongMa`; trang gọi API chi tiết với `soNgay=14`.
5. API kiểm phòng có công khai không; trả `phong`, `khachSan`, `anhPhong`, `tienNghi`, `khungGio`, `lichGia`.
6. Giao diện hiện thư viện ảnh, mô tả tiện nghi, bảng giá theo khung giờ và lịch 14 ngày (tái dùng cách vẽ của `PhongLichGia.jsx`).

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | `q` không khớp phòng nào | `200`, `data: []`, `meta.total = 0`; giao diện hiện trạng thái rỗng kèm nút xoá bộ lọc |
| A2 | Lọc theo `tinh` mà khách sạn chưa có `dc_ma` | Khách sạn đó bị loại khỏi kết quả (hiện `KS00000002` đang `dc_ma = NULL`) |
| A3 | Phòng chưa duyệt, hoặc phòng vật lý của một nhóm còn phòng đại diện | Chi tiết trả `404` như phòng không tồn tại (không lộ phòng chưa duyệt) |
| A4 | Phòng chưa có dòng giá nào | Vẫn trả chi tiết, `gia_tu = null`, `lichGia` toàn `null` |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | `q` > 50 ký tự, `tinh` > 10 ký tự | `Từ khoá tối đa 50 ký tự` · `Mã tỉnh không hợp lệ` |
| E2 | 422 | `VALIDATION_ERROR` | `soNgay` ngoài 1–30 | `Số ngày xem lịch phải từ 1 đến 30` |
| E3 | 422 | `VALIDATION_ERROR` | `phongMa` sai định dạng/quá 10 ký tự | `Mã phòng không hợp lệ` |
| E4 | 404 | `NOT_FOUND` | Phòng không tồn tại hoặc không công khai | `Không tìm thấy phòng` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachhang/congKhaiRoutes.js` (gắn `/api/cong-khai`), `GET /phong`, `GET /phong/:phongMa` |
| Controller | `backend/src/controllers/khachhang/congKhaiController.js` — `getDanhSachPhong`, `getChiTietPhong` |
| Service | `backend/src/services/khachhang/phongCongKhaiService.js` — `getDanhSachPhong`, `getChiTietPhong` (dựng `lichGia`, chọn `gia_tu`) |
| Model | `backend/src/models/khachhang/phongCongKhaiModel.js` — `listCongKhai`, `findCongKhai`, `getAnhPhong`, `getTienNghi`, `getKhungGio`, `getGiaMacDinh`, `getDichVuTheoKhu` |
| Validator | `backend/src/validators/khachhang/congKhaiValidator.js` (+ `.test.js`) |
| Shared | `backend/src/shared/utils/paging.js` (`parsePaging`, `buildMeta`), `search.js` (`likePattern`), `dateOnly.js`, `lichGiaCongKhai.js`, `phongCongKhai.js` (quy tắc phòng bán được, dùng chung với `phongModel.js` + `duyetPhongModel.js`), `mapLink.js` (`normalizeMapUrl` — chỉ nhận link `http(s)`) (+ `.test.js` mỗi file) |
| Frontend | `frontend/src/pages/khachhang/DanhSachPhong.jsx`, `ChiTietPhong.jsx`, `frontend/src/hooks/useChiTietPhongCongKhai.js`, `frontend/src/hooks/usePagedList.js` (dùng lại cho danh sách), `frontend/src/services/khachhang/congKhaiService.js`, `frontend/src/components/khachhang/{PhongCard,PhongGallery,PhongLichGiaCongKhai,DichVuTheoKhu}.jsx`, `frontend/src/layouts/CustomerLayout.jsx`, `frontend/src/routes/AppRoutes.jsx` |

> Tên service FE là `congKhaiService.js` (không phải `phongService.js`) để không trùng tên với
> `frontend/src/services/khachsan/phongService.js`.

## §10. Tiêu chí nghiệm thu

- [x] Given DB hiện tại, When gọi danh sách, Then trả đúng 6 phòng đại diện **hoặc** độc lập có trạng thái mới nhất
  `TTDP03` (`P0000131`, `P0000132`, `P0000136`, `P0000137`, `P0000139`, `P0000140`), `total = 6`.
- [x] Given phòng vật lý `P0000141`–`P0000145` (thuộc nhóm có đại diện `P0000140`), When gọi danh sách/chi tiết,
  Then không xuất hiện (`total` không tăng) và chi tiết trả `404`.
- [x] Given phòng `P0000131` có 3 ảnh cho cùng tiện nghi `TNP020`, When gọi chi tiết, Then `tienNghi`
  có đúng **1** dòng `TNP020` và `anh` là ảnh `pha_anhchinh = true`; giao diện không còn cảnh báo trùng `key`.
- [x] Given khách sạn có `dia_chi.dc_gps` là link Google Maps, When gọi chi tiết, Then `khachSan.map_url`
  đúng link đó và thẻ liên hệ hiện “Xem bản đồ” mở tab mới (`rel="noopener noreferrer"`);
  When `dc_gps` rỗng hoặc không phải `http(s)`, Then `map_url = null` và dòng “Bản đồ” bị ẩn.
- [ ] Given `pageSize=1000`, Then `meta.pageSize = 100` (kẹp theo `MAX_PAGE_SIZE`).
- [ ] Given phòng `P0000001` (TTDP01, chưa gửi duyệt), When gọi chi tiết, Then `404`.
- [ ] Given `soNgay=14`, Then `lichGia` có đúng 14 ngày × số khung giờ của khách sạn, ngày bắt đầu là hôm nay, định dạng `YYYY-MM-DD`, không lệch ngày do UTC.
- [ ] Given phòng có 1 khung giờ “Qua đêm” 18:00–06:00, Then khung giờ hiện đúng giờ vào/ra, không bị cắt.
- [ ] Given màn hình 320px, Then không cuộn ngang; ảnh `loading="lazy"`; lưới tăng số cột theo breakpoint tới 3440px.
- [ ] Given mạng chậm/lỗi, Then trang có skeleton, trạng thái rỗng và trạng thái lỗi riêng (không màn hình trắng).
- [ ] Không trả `ks_email`/`ks_hashpass`; không ghi bảng nào; `npm test`, eslint, `npm run build` qua.

## §11. Chênh lệch với code hiện tại

- Chưa có endpoint công khai nào: mọi route phòng hiện đều `verifyToken + requireRole('hotel')`.
- Chưa có layout/route cho khách; `Home.jsx` chỉ là trang chọn vai trò.
- **Chưa có thông tin “còn trống / đã đặt”**: `chitiethd_phong` không có cột ngày sử dụng nên chưa xác định được ô giờ đã bán. UC này chỉ hiện giá, chưa hiện trạng thái ô và chưa cho đặt.
- Chưa có slug cho phòng/khách sạn nên URL dùng mã (`/phong/P0000140`); muốn URL đẹp như localhome phải thêm cột slug (việc riêng).
- Dữ liệu hiện rất mỏng: 6 phòng đủ điều kiện công khai (4 của `KS00000002`, 2 của `KS0000001`),
  0 ảnh khách sạn, 0 đánh giá, `KS00000002` chưa có địa chỉ; `P0000131`/`P0000132` chưa có ảnh phòng
  nên thẻ hiện ảnh giữ chỗ.
- API đã nhận lọc `tinh` nhưng **giao diện chưa có ô chọn tỉnh**: dữ liệu demo chưa có địa chỉ nên lọc luôn ra rỗng;
  khi khách sạn nhập địa chỉ thì thêm ô chọn (dùng `GET /api/tinh/lookup` công khai).
- Chi tiết phòng trả thêm `khu` + khối **Dịch vụ của khu** (`UC-KH-PHONG-02`); danh sách phòng không đổi.

## §12. Câu hỏi mở

- Không còn câu hỏi chặn.
- Chốt 15/12/2026: làm **danh sách + chi tiết**, chỉ hiện phòng đã duyệt (`TTDP03`);
  dịch vụ theo khu tách riêng sang `UC-KH-PHONG-02` (chỉ xem).
- Chốt 15/12/2026 (sửa lỗi “phòng đã duyệt mà khách không thấy”): mở công khai cho **phòng độc lập**
  (`nhom_phong_ma IS NULL`) đã duyệt, không chỉ phòng đại diện; phòng vật lý của nhóm còn phòng đại diện
  vẫn ẩn. Quy tắc dùng chung với danh sách phòng của khách sạn và màn duyệt của sàn
  (`shared/utils/phongCongKhai.js` + `.test.js`).
- Chốt 15/12/2026: thẻ liên hệ ở trang chi tiết phòng hiện thêm dòng **Bản đồ** trỏ link khách sạn tự nhập
  (`dia_chi.dc_gps`), mở tab mới; chỉ nhận `http(s)` nên không có link thì ẩn dòng.
- Cần chốt sau (không chặn): có hiện `luotxem`/`luotthich` không; có cần trang theo tỉnh (`/tinh/:ma`) không; có thêm slug cho URL không.
