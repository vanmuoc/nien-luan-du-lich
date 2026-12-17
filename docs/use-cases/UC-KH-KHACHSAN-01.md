# UC-KH-KHACHSAN-01 — Xem trang khách sạn công khai (phòng theo danh mục phòng)

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-KHACHSAN-01` |
| Actor | Khách (công khai — không cần đăng nhập) |
| API | `GET /api/cong-khai/khachsan/:ksMa`, `GET /api/cong-khai/phong?ks=&dmp=` (thêm 2 filter) |
| Màn hình | `/khachsan/:ksMa` (mới), `/phong?ks=&dmp=` (bổ sung chip lọc) |
| Quy tắc liên quan | `API-07`, `PERF-07`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `BE-SQL-*`, `E2E-01..07`, `NOFAB-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách bấm vào tên khách sạn (ở thẻ phòng hoặc ở trang chi tiết phòng) để mở **trang khách sạn**: thông
tin liên hệ của khách sạn và **toàn bộ phòng đang bán của khách sạn đó, nhóm theo danh mục phòng**
(`danhmucphong`) — mỗi danh mục là một khối, có nút xem tất cả khi danh mục nhiều phòng.

## §2. Tiền điều kiện

- Khách sạn phải tồn tại trong `khachsan`; không có ⇒ `404` (không lộ khách sạn đã xoá).
- Phòng hiện ở trang khách sạn dùng **đúng** `WHERE_PHONG_CONG_KHAI` trong
  `backend/src/shared/utils/phongCongKhai.js` (phòng đại diện/nhóm không còn đại diện/phòng độc lập
  **và** trạng thái duyệt mới nhất `TTDP03`) — không viết lại điều kiện, không lệch với `/phong`.
- Danh mục = các dòng `danhmucphong` có `danhmucphong.ks_ma = khachsan.ks_ma`. Danh mục **không có
  phòng công khai nào thì ẩn** (không hiện khối rỗng).
- Phòng có `p.dmp_ma IS NULL` **hoặc** trỏ tới danh mục không thuộc khách sạn đó được gom vào khối
  cuối cùng tên **“Phòng khác”**; khối này chỉ hiện khi có phòng như vậy.
- Mỗi danh mục trả tối đa **12 phòng** (`SO_PHONG_MOI_DANH_MUC`); `so_phong` là **tổng số phòng đang
  bán của danh mục** (đếm ở SQL) nên danh mục > 12 phòng vẫn hiện đúng tổng và có nút “Xem tất cả”.
- Ảnh bìa lấy **ảnh của phòng công khai đầu tiên** (ảnh chính trước, rồi `sothutu`, rồi mã) vì bảng
  `hinhanhkhachsan` hiện **chưa có dòng nào**; không có ảnh ⇒ khối bìa dùng nền chuyển sắc.
- `map_url` lấy từ `dia_chi.dc_gps` của khách sạn, chỉ nhận `http(s)` (`shared/utils/mapLink`), sai/thiếu
  ⇒ `null`.
- Giá mỗi thẻ phòng là **giá khách trả** (đã gồm phí sàn của ngành) — dùng lại `toItem` của
  UC-KH-PHONG-01, không tự cộng phí ở FE (UC-KH-GIA-01).

## §3. Hậu điều kiện

- Chỉ đọc, **không ghi bảng nào** (không tăng `phong_luotxem`, không lưu lịch sử xem).

## §4. Dữ liệu vào

`GET /api/cong-khai/khachsan/:ksMa`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `ksMa` | chuỗi (path) | Có | ≤ 10 ký tự, chỉ `[A-Za-z0-9_]` (khớp `varchar(10)`), ví dụ `KS00000002` |

`GET /api/cong-khai/phong` (bổ sung 2 filter, các tham số cũ giữ nguyên):

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `ks` | chuỗi | Không | ≤ 10 ký tự, chỉ `[A-Za-z0-9_]`; lọc `ks.ks_ma` |
| `dmp` | chuỗi | Không | ≤ 10 ký tự, chỉ `[A-Za-z0-9_]`; lọc `p.dmp_ma` |
| `page`, `pageSize`, `q`, `tinh` | — | Không | như UC-KH-PHONG-01 §4 (không đổi) |

Hai filter **kết hợp được** với `q` và `tinh` (AND), dùng cho nút “Xem tất cả” của trang khách sạn.

## §5. Dữ liệu ra

`GET /api/cong-khai/khachsan/KS00000002` → `200`:

```json
{
  "data": {
    "khachSan": {
      "ks_ma": "KS00000002",
      "ks_ten": "Khách Sạn Châu Á",
      "ks_sdt": "0798239093",
      "ks_danhgia": 0,
      "dia_chi": "Ấp trường Khánh 1, Thạnh Hóa, Cần Thơ",
      "xa_ten": "Thạnh Hóa",
      "th_ten": "Cần Thơ",
      "map_url": "https://www.google.com/maps?q=10.1,106.2",
      "anh_bia": "/uploads/seed/vinpearl/phong-01.jpg",
      "so_phong_dang_ban": 5
    },
    "danhMuc": [
      {
        "dmp_ma": "DMP0000005",
        "dmp_ten": "Phòng Giường Đơn",
        "dmp_mota": "Phòng giường đơn",
        "dmp_icon": null,
        "dmp_danhgia": null,
        "so_phong": 5,
        "phong": [
          {
            "phong_ma": "P0000136",
            "phong_ten": "Phòng đặc biệt 1",
            "phong_so": "101",
            "phong_succhua": 2,
            "phong_dientich": 42.5,
            "ks_ma": "KS00000002",
            "ks_ten": "Khách Sạn Châu Á",
            "dmp_ten": "Phòng Giường Đơn",
            "anh_chinh": "/uploads/seed/vinpearl/phong-01.jpg",
            "anh_list": [{ "link": "/uploads/...", "mota": null, "anhchinh": true, "nhan": "" }],
            "gia_tu": 878900,
            "so_khung_gio": 4,
            "so_danh_gia": 0
          }
        ]
      }
    ]
  },
  "message": "OK"
}
```

- `danhMuc[].phong[]` là **đúng** `toItem` của danh sách phòng (`UC-KH-PHONG-01 §5`), FE dùng lại
  `PhongCard`.
- `danhMuc` rỗng (`[]`) khi khách sạn chưa có phòng công khai nào.
- `so_phong` ≥ `phong.length`; `so_phong > phong.length` ⇒ FE hiện “Xem tất cả (n)”.
- `GET /api/cong-khai/phong?ks=KS00000002&dmp=DMP0000005` → cùng hình dạng `{ data, meta }` như
  UC-KH-PHONG-01, `meta.total` = số phòng công khai của khách sạn/danh mục.

## §6. Luồng chính

1. Khách ở `/phong` hoặc `/phong/:phongMa` bấm **tên khách sạn** ⇒ điều hướng `/khachsan/:ksMa`.
2. Route `/khachsan/:ksMa` (`React.lazy` + `Suspense` + skeleton) gọi `GET /api/cong-khai/khachsan/:ksMa`.
3. BE: đọc khách sạn (kèm địa chỉ, bản đồ, số phòng đang bán, ảnh bìa); đọc danh mục kèm số phòng
   công khai; đọc tối đa 12 phòng/danh mục; tính `gia_tu` là giá khách trả và `anh_list` cho cả lượt
   bằng **3 truy vấn song song** (phí sàn theo ngành, ảnh phòng, ảnh tiện nghi) — không N+1 (`PERF-07`).
4. FE vẽ: khối bìa (ảnh bìa + tên + địa chỉ + điện thoại `tel:` + đánh giá + “n phòng đang bán” + nút
   “Xem bản đồ” nếu có `map_url`) → từng khối danh mục (icon nếu có, tên, mô tả, “n phòng đang bán”,
   lưới `PhongCard`, nút “Xem tất cả (n)” khi `so_phong > 12`) → khối “Phòng khác” nếu có.
5. Bấm “Xem tất cả (n)” ⇒ `/phong?ks=<ks>&dmp=<dmp>`: trang danh sách hiện **chip lọc** “Khách sạn:
   X · Danh mục: Y” + nút “Bỏ lọc khách sạn”, danh sách phân trang server như cũ.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Khách sạn chưa có phòng công khai | `200`, `danhMuc: []`, `so_phong_dang_ban: 0`; FE hiện “Khách sạn chưa mở bán phòng nào.” + nút về `/phong` |
| A2 | Danh mục có > 12 phòng công khai | Khối hiện 12 thẻ + nút “Xem tất cả (so_phong)” |
| A3 | Danh mục của khách sạn nhưng 0 phòng công khai | Không vẽ khối đó |
| A4 | Phòng `dmp_ma` NULL | Gom vào khối “Phòng khác” ở cuối, `so_phong` = số phòng công khai không danh mục (đếm SQL) |
| A5 | `/phong?ks=…&dmp=…` không có phòng nào | Lưới rỗng + chip lọc vẫn hiện + nút xoá lọc |
| A6 | `so_khung_gio = 0` (không khung nào có giá) | Thẻ phòng không hiện dòng “x khung giờ” (giữ như UC-KH-PHONG-01) |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 404 | `NOT_FOUND` | `:ksMa` không có trong `khachsan` | `Không tìm thấy khách sạn` |
| E2 | 422 | `VALIDATION_ERROR` | `:ksMa` rỗng, > 10 ký tự hoặc có ký tự lạ | `Mã khách sạn không hợp lệ` |
| E3 | 422 | `VALIDATION_ERROR` | `ks`/`dmp` > 10 ký tự hoặc có ký tự lạ | `Mã khách sạn không hợp lệ` / `Mã danh mục không hợp lệ` |
| E4 | 500 | `INTERNAL_ERROR` | Lỗi DB | `Đã xảy ra lỗi, vui lòng thử lại` (không trả lỗi PostgreSQL thô) |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachhang/congKhaiRoutes.js` — `GET /khachsan/:ksMa` |
| Controller | `backend/src/controllers/khachhang/congKhaiController.js` — `getChiTietKhachSan` |
| Service | `backend/src/services/khachhang/phongCongKhaiService.js` — `getChiTietKhachSan` (dùng lại `toItem`, `gomThuVienTheoPhong`) |
| Model | `backend/src/models/khachhang/phongCongKhaiModel.js` — `findKhachSanCongKhai`, `getDanhMucCongKhai`, `listPhongTheoKhachSan`, `listCongKhai` (+`ks`, `dmp`) |
| Validator | `backend/src/validators/khachhang/congKhaiValidator.js` — `validateKsMaParam`, `validatePhongCongKhaiListQuery` (`ks`, `dmp`) |
| Dùng chung | `backend/src/shared/utils/phongCongKhai.js` (`WHERE_PHONG_CONG_KHAI`), `backend/src/shared/utils/phongTheoDanhMuc.js` (gom + “Phòng khác” + `+.test.js`), `shared/utils/mapLink`, `shared/utils/giaKhachTra`, `shared/utils/thuVienAnhPhong` |
| Frontend | `frontend/src/pages/khachhang/ChiTietKhachSan.jsx` (mới), `frontend/src/hooks/useChiTietKhachSan.js` (mới), `frontend/src/services/khachhang/congKhaiService.js` (`getKhachSan`), `frontend/src/routes/AppRoutes.jsx` (route `/khachsan/:ksMa`), `frontend/src/pages/khachhang/DanhSachPhong.jsx` (chip `ks`/`dmp`), `frontend/src/components/khachhang/PhongCard.jsx` + `frontend/src/pages/khachhang/ChiTietPhong.jsx` (tên khách sạn thành link) |

## §10. Tiêu chí nghiệm thu

- [ ] Given `KS00000002` (10 phòng, 5 phòng công khai, 1 danh mục `DMP0000005`), When
  `GET /api/cong-khai/khachsan/KS00000002`, Then `so_phong_dang_ban = 5`, `danhMuc` có **1** khối
  `Phòng Giường Đơn` với `so_phong = 5` và **5** phòng; phòng chưa duyệt (`P0000141..145`) **không**
  xuất hiện.
- [ ] Given phòng `P0000136` trong response, Then `gia_tu` = **878900** (giá khách trả, gồm phí sàn) và
  `anh_list` có **5** ảnh — bằng đúng `GET /api/cong-khai/phong` (một nguồn số liệu).
- [ ] Given `GET /api/cong-khai/phong?ks=KS00000002&dmp=DMP0000005&page=1&pageSize=20`, Then
  `meta.total = 5`; thêm `&q=Phổ Thông` Then `meta.total = 1` (lọc kết hợp được); `dmp` sai ⇒ `200`
  `total = 0` (không lỗi).
- [ ] Given `GET /api/cong-khai/khachsan/KS9999999`, Then `404` `Không tìm thấy khách sạn`; `:ksMa` =
  `KS 1` Then `422`.
- [ ] Given mở `/khachsan/KS00000002`, Then thấy bìa (ảnh phòng đầu tiên) + tên + địa chỉ + điện thoại +
  đánh giá + “5 phòng đang bán”; **1** khối danh mục với **5** thẻ phòng; **0** nút “Xem tất cả” khi
  danh mục ≤ 12 phòng.
- [ ] Given bấm tên khách sạn ở thẻ phòng `/phong` **và** ở khối ghim trang chi tiết phòng, Then cả hai
  mở đúng `/khachsan/<ks_ma>`.
- [ ] Given mở `/phong?ks=KS00000001&dmp=DMP0000001`, Then lưới chỉ còn phòng của danh mục đó, chip
  “Khách sạn: … · Danh mục: …” hiện; bấm “Bỏ lọc khách sạn” ⇒ về `/phong` đủ phòng, `page = 1`; chip
  vẫn hiện (kèm mã) khi bộ lọc không còn phòng nào.
- [ ] Given màn hình 320/375/768/1280/1920/2560, Then `scrollWidth − clientWidth = 0` (không cuộn ngang),
  lưới tăng số cột, **0** lỗi console; ảnh `loading="lazy"` (trừ bìa `eager`).
- [ ] Given mạng chậm/lỗi, Then có skeleton, trạng thái rỗng và trạng thái lỗi riêng (không màn hình
  trắng); `404` hiện “Không tìm thấy khách sạn”.
- [ ] Không trả `ks_email`/`ks_hashpass`; không ghi bảng nào; `npm test`, eslint, `npm run build` qua.

## §11. Chênh lệch với code hiện tại

- `hinhanhkhachsan` và `dmp_hinhanh` **chưa có dữ liệu** ⇒ chưa có ảnh bìa thật của khách sạn và chưa có
  ảnh/icon danh mục (chỉ 1/5 danh mục có `dmp_icon`). Ảnh bìa đang mượn ảnh phòng đầu tiên.
- Chưa có màn khách sạn nhập ảnh khách sạn/danh mục (thuộc UC-KS-*), nên phần này chỉ đọc.
- `dmp_danhgia` (điểm danh mục) chưa dùng để xếp hạng khối — hiện sắp theo `dmp_ten`.
- Chưa có tìm kiếm/lọc trong trang khách sạn; muốn thu hẹp thì dùng chip lọc ở `/phong`.

## §12. Câu hỏi mở

- Chốt 16/12/2026 (người dùng): tạo UC riêng; route `/khachsan/:ksMa`; mỗi danh mục một khối tối đa
  12 phòng + “Xem tất cả (n)” sang `/phong?ks=&dmp=`; tên khách sạn ở **thẻ phòng + trang chi tiết**
  đều là link; thẻ phòng dùng lại `PhongCard`; đầu trang có ảnh bìa + liên hệ đầy đủ; danh mục rỗng ẩn,
  phòng không danh mục gom “Phòng khác”.
- Cần chốt sau (không chặn): có làm màn khách sạn nhập ảnh bìa (`hinhanhkhachsan`) + ảnh/icon danh mục
  (`dmp_hinhanh`) không; có hiện `ks_theodoi` (số theo dõi) không; trên điện thoại có cần vuốt ảnh ở
  thẻ phòng không (hiện chỉ bấm chấm).
