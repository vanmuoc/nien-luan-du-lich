# UC-KH-KHACHSAN-01 — Xem trang khách sạn công khai (phòng + dịch vụ, lọc theo danh mục)

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-KHACHSAN-01` |
| Actor | Khách (công khai — không cần đăng nhập) |
| API | `GET /api/cong-khai/khachsan/:ksMa`, `GET /api/cong-khai/khachsan/:ksMa/dich-vu?dmdvks=&page=&pageSize=`, `GET /api/cong-khai/phong?ks=&dmp=&q=&page=&pageSize=` |
| Màn hình | `/khachsan/:ksMa` (2 tab Phòng / Dịch vụ), `/phong?ks=&dmp=` (giữ chip lọc cũ) |
| Quy tắc liên quan | `API-07`, `PERF-07`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `BE-SQL-*`, `E2E-01..07`, `NOFAB-01..07`, `UC-KS-HINHANHKS-01`, `UC-KH-GIA-01` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách bấm vào tên khách sạn (ở thẻ phòng hoặc ở trang chi tiết phòng) để mở **trang khách sạn**:

- Hồ sơ khách sạn: tên, địa chỉ, điện thoại, đánh giá, bản đồ, **thư viện ảnh giới thiệu** khách sạn tự
  tải lên (`hinhanhkhachsan`, ảnh chính làm ảnh bìa).
- **Một lưới phòng phân trang phía server** cho toàn bộ phòng đang bán của khách sạn; **danh mục phòng
  chỉ là chip lọc**, không tách thành nhiều khối.
- Tab **Dịch vụ**: danh sách dịch vụ khách sạn cung cấp (phân trang phía server) + **chip lọc theo danh
  mục dịch vụ**.

## §2. Tiền điều kiện

- Khách sạn phải tồn tại trong `khachsan`; không có ⇒ `404` (không lộ khách sạn đã xoá).
- Phòng hiện ở tab “Phòng” dùng **đúng** `WHERE_PHONG_CONG_KHAI` trong
  `backend/src/shared/utils/phongCongKhai.js` (phòng đại diện/nhóm không còn đại diện/phòng độc lập
  **và** trạng thái duyệt mới nhất `TTDP03`) — không viết lại điều kiện, không lệch với `/phong`.
- Lưới phòng dùng lại **`GET /api/cong-khai/phong?ks=`** (thêm filter `ks`/`dmp`, `PERF-07`): trang
  khách sạn **không** tự trả danh sách phòng, không tải hết rồi cắt (`FE-PAG-01`).
- Danh mục phòng = các dòng `danhmucphong` có `danhmucphong.ks_ma = khachsan.ks_ma`; `so_phong` là số
  phòng **công khai** của danh mục. Danh mục **0 phòng thì ẩn** (service lọc, không vẽ chip rỗng).
- Dịch vụ thuộc khách sạn khi dịch vụ đang phục vụ **ít nhất một khu** của khách sạn
  (`dichvuks_khu → khu.ks_ma`); `dichvuks` **không có** cột `ks_ma`. Một dịch vụ phục vụ nhiều khu vẫn
  chỉ hiện **một** dòng (`EXISTS`, không `JOIN`).
- Danh mục dịch vụ = `danhmucdichvuks` của khách sạn; `so_dich_vu` đếm dịch vụ công khai thuộc danh mục.
  Danh mục 0 dịch vụ bị ẩn. Dịch vụ chưa xếp danh mục (`dichvuks.dmdvks_ma IS NULL`) **chỉ hiện ở chip
  “Tất cả”**.
- Ảnh bìa lấy **ảnh chính** của `hinhanhkhachsan` (`haks_anhchinh = TRUE`, rồi `haks_sothutu`, rồi mã);
  khách sạn chưa tải ảnh ⇒ rơi về **ảnh phòng công khai đầu tiên**; không có ảnh nào ⇒ nền chuyển sắc.
- `map_url` lấy từ `dia_chi.dc_gps` của khách sạn, chỉ nhận `http(s)` (`shared/utils/mapLink`), sai/thiếu
  ⇒ `null`.
- Giá phòng và giá dịch vụ đều là **giá khách trả** (đã gồm phí sàn của ngành) — dùng `giaKhachTra`,
  FE không tự cộng phí (UC-KH-GIA-01).

## §3. Hậu điều kiện

- Chỉ đọc, **không ghi bảng nào** (không tăng `phong_luotxem`, không lưu lịch sử xem).

## §4. Dữ liệu vào

`GET /api/cong-khai/khachsan/:ksMa`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `ksMa` | chuỗi (path) | Có | ≤ 10 ký tự, chỉ `[A-Za-z0-9_]` (khớp `varchar(10)`), ví dụ `KS00000002` |

`GET /api/cong-khai/khachsan/:ksMa/dich-vu`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `dmdvks` | chuỗi | Không | ≤ 10 ký tự, chỉ `[A-Za-z0-9_]`; lọc `v.dmdvks_ma`; rỗng ⇒ tất cả dịch vụ |
| `page`, `pageSize` | số | Không | `parsePaging`: mặc định `page=1`, `pageSize=20`, tối đa 100 (`API-07`) |

`GET /api/cong-khai/phong` (giữ nguyên các tham số cũ, thêm 2 filter):

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `ks` | chuỗi | Không | ≤ 10 ký tự, chỉ `[A-Za-z0-9_]`; lọc `ks.ks_ma` |
| `dmp` | chuỗi | Không | ≤ 10 ký tự, chỉ `[A-Za-z0-9_]`; lọc `p.dmp_ma` |
| `page`, `pageSize`, `q`, `tinh` | — | Không | như UC-KH-PHONG-01 §4 (không đổi) |

Hai filter `ks`/`dmp` **kết hợp được** với `q` và `tinh` (AND).

## §5. Dữ liệu ra

`GET /api/cong-khai/khachsan/KS0000001` → `200` (dữ liệu thật ngày 17/12/2026):

```json
{
  "data": {
    "khachSan": {
      "ks_ma": "KS0000001",
      "ks_ten": "...",
      "ks_sdt": "...",
      "ks_danhgia": 0,
      "dia_chi": "...",
      "xa_ten": "...",
      "th_ten": "...",
      "map_url": null,
      "anh_bia": "/uploads/hinhanh_phong/hap-aa882123-b477-47eb-8504-898cabec3efa.jpg",
      "anh_list": [],
      "so_phong_dang_ban": 1,
      "so_dich_vu": 3
    },
    "danhMucPhong": [
      {
        "dmp_ma": "DMP0000001",
        "dmp_ten": "Phòng Giường Đôi Có View",
        "dmp_mota": "phòng giường đôi có view",
        "dmp_icon": "/uploads/icons/icon-1794366291167-30780012.jpg",
        "dmp_danhgia": null,
        "so_phong": 1
      }
    ],
    "danhMucDichVu": [
      {
        "dmdvks_ma": "DVKS000001",
        "dmdvks_ten": "Dịch Vụ Khách Sạn",
        "dmdvks_icon": "/uploads/icons/icon-01f97f60-9eb3-4ba5-97f8-f3b3070d8002.png",
        "so_dich_vu": 3
      }
    ]
  },
  "message": "OK"
}
```

(Trường chữ để `"..."` ở trên là giá trị thật của khách sạn; ví dụ này giữ đúng **số liệu** đã kiểm.)

- `anh_list` là thư viện ảnh giới thiệu (ảnh chính đứng đầu); `[]` khi khách sạn chưa tải ảnh — khi đó
  `anh_bia` là ảnh phòng công khai đầu tiên.
- `danhMucPhong`/`danhMucDichVu` **không chứa** phòng/dịch vụ; mỗi mục chỉ là bộ lọc + số lượng.
- Endpoint **không** trả `khachSan.anh_bia_hks`/`anh_bia_phong`/`so_phong_khong_danh_muc` (đã bỏ).

`GET /api/cong-khai/khachsan/KS0000001/dich-vu?page=1&pageSize=20` → `200 { data, meta }`:

```json
{
  "data": [
    {
      "dvks_ma": "DVS0000001",
      "dvks_ten": "Dịch vụ Spa",
      "dvks_mota": null,
      "dmdvks_ma": "DVKS000001",
      "dmdvks_ten": "Dịch Vụ Khách Sạn",
      "dmdvks_icon": "/uploads/icons/icon-....png",
      "anh_chinh": "/uploads/dichvuks/dvks-....jpg",
      "anh_list": [{ "link": "/uploads/dichvuks/dvks-....jpg", "mota": null, "anhchinh": true }],
      "gio_bat_dau": "06:00:00",
      "gio_ket_thuc": "09:00:00",
      "soluot_toi_da": 0,
      "gia": 250000
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 3, "totalPages": 1 }
}
```

- `gia` = giá khách trả (`giaKhachTra` với % phí sàn của ngành dịch vụ); chưa có mốc giá ⇒ `null`.
- `anh_list` gồm **toàn bộ** ảnh dịch vụ (ảnh chính đứng đầu) để popup xem được hết, không N+1.

`GET /api/cong-khai/phong?ks=KS00000002&dmp=DMP0000005&page=1&pageSize=20` → cùng hình dạng
`{ data, meta }` như UC-KH-PHONG-01 (mỗi phần tử là `toItem` + `anh_list`).

## §6. Luồng chính

1. Khách ở `/phong` hoặc `/phong/:phongMa` bấm **tên khách sạn** ⇒ điều hướng `/khachsan/:ksMa`.
2. Route `/khachsan/:ksMa` (`React.lazy` + `Suspense` + skeleton) gọi `GET /api/cong-khai/khachsan/:ksMa`.
3. BE: đọc khách sạn (liên hệ, địa chỉ, ảnh chính `hinhanhkhachsan` + ảnh phòng dự phòng, số phòng/số
   dịch vụ) rồi đọc **song song** danh mục phòng, danh mục dịch vụ và thư viện ảnh khách sạn — không N+1.
4. FE vẽ: bìa (`anh_bia`) + dải ảnh nhỏ (`anh_list`, bấm để đổi ảnh lớn) + khối thông tin (địa chỉ, điện
   thoại `tel:`, đánh giá, “n phòng · m dịch vụ”, nút “Xem bản đồ” nếu có `map_url`).
5. Hai tab: **Phòng** (mặc định) và **Dịch vụ**. Tab đang chọn ghi vào URL `?tab=phong|dich-vu`; tab không
   hoạt động **không gọi API** (`enabled` của `usePagedList`).
6. Tab **Phòng**: chip “Tất cả” + từng danh mục phòng (kèm số phòng) ⇒ bấm chip ghi `?dmp=` và **về trang
   1**; ô tìm kiếm ghi `?q=`; lưới `PhongCard` lấy từ `GET /cong-khai/phong?ks=&dmp=&q=&page=&pageSize=`;
   thanh phân trang hiện `x-y / total phòng`.
7. Tab **Dịch vụ**: chip “Tất cả” + từng danh mục dịch vụ (kèm số dịch vụ) ⇒ bấm chip ghi `?dmdvks=` và
   **về trang 1**; lưới thẻ dịch vụ lấy từ `GET /cong-khai/khachsan/:ksMa/dich-vu`; thanh phân trang hiện
   `x-y / total dịch vụ`.
8. Bấm thẻ dịch vụ ⇒ popup nổi giữa (trần `80dvh`, `80%` vùng nội dung) xem ảnh, mô tả, giá, khung giờ
   phục vụ, giới hạn lượt/ngày. Popup chỉ để xem — **không đặt dịch vụ** ở màn này.
9. Đổi trang/kích thước trang ghi `?page=`/`?pageSize=` (dùng chung cho hai tab); đổi tab/bộ lọc/từ khoá
   luôn đưa `page = 1` (`FE-PAG-05`).
10. Cuối trang: khối nhận xét khách sạn (`UC-KH-DANHGIA-02`, tự phân trang riêng).

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Khách sạn chưa có phòng công khai | `200`, `danhMucPhong: []`, `so_phong_dang_ban: 0`; tab Phòng hiện “Khách sạn chưa mở bán phòng nào.” |
| A2 | Danh mục phòng của khách sạn nhưng 0 phòng công khai | Không trả về ⇒ không vẽ chip |
| A3 | Lọc theo danh mục/từ khoá không có phòng | Lưới rỗng + câu “Không có phòng khớp bộ lọc”; chip vẫn hiện; nút “Xoá lọc” xoá `q` (bấm chip “Tất cả” xoá `dmp`) |
| A4 | Khách sạn không có dịch vụ nào | `so_dich_vu: 0`, `danhMucDichVu: []`; tab Dịch vụ hiện “Khách sạn chưa cung cấp dịch vụ nào.” |
| A5 | Dịch vụ chưa xếp danh mục (`dmdvks_ma IS NULL`) | Chỉ hiện ở chip “Tất cả”, không thuộc chip danh mục nào |
| A6 | Khách sạn chưa tải ảnh giới thiệu | `anh_list: []`, `anh_bia` = ảnh phòng công khai đầu tiên (hoặc nền chuyển sắc nếu chưa có ảnh phòng) |
| A7 | `so_khung_gio = 0` (không khung nào có giá) | Thẻ phòng không hiện dòng “x khung giờ” (giữ như UC-KH-PHONG-01) |
| A8 | Đổi tab khi đang ở trang 3 | Tab mới bắt đầu từ trang 1 (`?page=1`) |
| A9 | Dịch vụ chưa có ảnh | Thẻ hiện icon `room_service` thay `img`; popup không có khối ảnh |
| A10 | Dịch vụ chưa có mốc giá | Thẻ/popup hiện “Chưa có giá”, không hiện `0 đ` |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 404 | `NOT_FOUND` | `:ksMa` không có trong `khachsan` (cả hai endpoint) | `Không tìm thấy khách sạn` |
| E2 | 422 | `VALIDATION_ERROR` | `:ksMa` rỗng, > 10 ký tự hoặc có ký tự lạ | `Mã khách sạn không hợp lệ` |
| E3 | 422 | `VALIDATION_ERROR` | `ks`/`dmp`/`dmdvks` > 10 ký tự hoặc có ký tự lạ | `Mã khách sạn không hợp lệ` / `Mã danh mục không hợp lệ` / `Mã danh mục dịch vụ không hợp lệ` |
| E4 | 500 | `INTERNAL_ERROR` | Lỗi DB | `Đã xảy ra lỗi, vui lòng thử lại` (không trả lỗi PostgreSQL thô) |

Mỗi tab có khối lỗi riêng + nút **Thử lại** (`reload` của `usePagedList`); lỗi hồ sơ khách sạn hiện khối
lỗi toàn trang (`404` ⇒ “Không tìm thấy khách sạn”).

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachhang/congKhaiRoutes.js` — `GET /khachsan/:ksMa`, `GET /khachsan/:ksMa/dich-vu` |
| Controller | `backend/src/controllers/khachhang/congKhaiController.js` — `getChiTietKhachSan`, `getDichVuKhachSan` |
| Service | `backend/src/services/khachhang/phongCongKhaiService.js` — `getChiTietKhachSan` (hồ sơ + bộ lọc), `getDichVuKhachSan` (phân trang + giá khách trả), `getDanhSachPhong` |
| Model | `backend/src/models/khachhang/phongCongKhaiModel.js` — `findKhachSanCongKhai`, `getAnhKhachSan`, `getDanhMucCongKhai`, `getDanhMucDichVuCongKhai`, `listDichVuCongKhai`, `existsKhachSan`, `listCongKhai` (+`ks`, `dmp`), `getAnhDichVuTheoDanhSach` |
| Validator | `backend/src/validators/khachhang/congKhaiValidator.js` — `validateKsMaParam`, `validatePhongCongKhaiListQuery` (`ks`, `dmp`), `validateDichVuKhachSanQuery` (`dmdvks` + phân trang) |
| Dùng chung | `backend/src/shared/utils/phongCongKhai.js` (`WHERE_PHONG_CONG_KHAI`), `shared/utils/paging`, `shared/utils/mapLink`, `shared/utils/giaKhachTra`, `shared/utils/thuVienAnhPhong`, `models/shared/phiSanModel` |
| Frontend | `frontend/src/pages/khachhang/ChiTietKhachSan.jsx` (2 tab + chip lọc + phân trang), `frontend/src/components/khachhang/DichVuKhachSanCard.jsx`, `frontend/src/components/khachhang/DichVuKhachSanChiTiet.jsx`, `frontend/src/utils/anhDichVu.js`, `frontend/src/hooks/useChiTietKhachSan.js`, `frontend/src/hooks/usePagedList.js`, `frontend/src/components/common/Pagination.jsx`, `frontend/src/services/khachhang/congKhaiService.js` (`getKhachSan`, `getDichVuKhachSan`), `frontend/src/routes/AppRoutes.jsx` (`/khachsan/:ksMa`) |
| Liên quan | `UC-KS-HINHANHKS-01` (nguồn ảnh bìa), `UC-KH-PHONG-01` (`toItem`, `PhongCard`), `UC-KH-GIA-01` (giá khách trả) |

## §10. Tiêu chí nghiệm thu

- [x] Given `GET /api/cong-khai/khachsan/KS0000001`, Then `so_phong_dang_ban = 1`, `so_dich_vu = 3`,
  `danhMucPhong` có **1** mục `Phòng Giường Đôi Có View` với `so_phong = 1`, `danhMucDichVu` có **1** mục
  `Dịch Vụ Khách Sạn` với `so_dich_vu = 3`, **không** có trường `danhMuc`/`phong[]`.
- [x] Given `GET /api/cong-khai/khachsan/KS00000002`, Then `so_phong_dang_ban = 8`, `so_dich_vu = 0`,
  `danhMucPhong: []` (danh mục `DMP0000005` của khách sạn có 0 phòng công khai nên bị ẩn),
  `danhMucDichVu: []`.
- [x] Given `GET /api/cong-khai/khachsan/KS0000001/dich-vu`, Then `meta.total = 3` (Spa, giặt ủi, Fitness
  centre), mỗi dòng có `dmdvks_ten = "Dịch Vụ Khách Sạn"`, `anh_list` ≥ 1 ảnh và `gia` = giá khách trả;
  thêm `&dmdvks=DVKS000002` Then `meta.total = 0` (danh mục của khách sạn khác không lộ dịch vụ).
- [x] Given `GET /api/cong-khai/khachsan/KS00000002/dich-vu`, Then `meta.total = 0`, `data: []` (dịch vụ
  của `KS0000001` không lọt sang).
- [x] Given `GET /api/cong-khai/phong?ks=KS00000002&page=1&pageSize=20`, Then `meta.total = 8`;
  thêm `&dmp=DMP0000001` Then `meta.total = 5`; `&dmp=DMP0000005` (danh mục 0 phòng) ⇒ `200` `total = 0`;
  `&q=Căn Hộ` Then `meta.total = 3`.
- [x] Given `GET /api/cong-khai/phong?ks=KS00000002&page=1&pageSize=2`, Then `data.length = 2`,
  `meta.totalPages = 4` (phân trang server, không tải hết).
- [x] Given `GET /api/cong-khai/khachsan/KS9999999` (và `/dich-vu`), Then `404` `Không tìm thấy khách sạn`;
  `:ksMa` = `KS 1` Then `422`.
- [x] Given mở `/khachsan/KS0000001`, Then tab **Phòng** mặc định; bìa + tên + địa chỉ + điện thoại +
  đánh giá + “1 phòng · 3 dịch vụ”; chip “Tất cả (1)” + “Phòng Giường Đôi Có View (1)”; lưới **1** thẻ
  phòng; thanh phân trang hiện `1-1 / 1 phòng`.
- [x] Given mở `/khachsan/KS00000002`, Then tab **Phòng** hiện **8** thẻ phòng và `1–8 / 8 phòng`; khối
  chip **không hiện** vì `danhMucPhong: []` (dữ liệu seed: phòng của khách sạn này trỏ tới danh mục
  `DMP0000001..3` thuộc khách sạn khác — lọc `?dmp=DMP0000001` vẫn trả 5 phòng).
- [x] Given bấm tab **Dịch vụ** ở `/khachsan/KS0000001`, Then URL có `?tab=dich-vu&page=1`, lưới hiện **3**
  thẻ dịch vụ + chip “Tất cả (3)” + “Dịch Vụ Khách Sạn (3)”; bấm thẻ mở popup chi tiết, `Esc` đóng.
- [x] Given đang ở tab Phòng trang 2, When bấm một chip danh mục, Then `page = 1` và lưới chỉ còn phòng
  của danh mục đó; bấm chip “Tất cả” ⇒ bỏ `dmp`, vẫn `page = 1`. (Đã kiểm: `?tab=phong&page=2&dmp=DMP0000001`
  → bấm “Tất cả” → `?tab=phong&page=1`.)
- [x] Given mở tab Dịch vụ, Then **không** có request `GET /api/cong-khai/phong`; quay lại tab Phòng Then
  **không** có request `.../dich-vu` (tab không hoạt động không gọi API). (Đã kiểm bằng network log.)
- [x] Given `hinhanhkhachsan` chưa có dòng cho `KS00000002`, Then `anh_bia` là ảnh phòng công khai đầu
  tiên, `anh_list: []`, dải ảnh nhỏ không hiện; sau khi khách sạn tải ảnh chính (UC-KS-HINHANHKS-01),
  `anh_bia` = ảnh chính mới và `anh_list` có ảnh.
- [x] Given màn hình 320/375/768/1280/1920/2560/3440, Then `scrollWidth − clientWidth = 0` (không cuộn
  ngang), lưới tăng số cột, chip xuống dòng, popup cao theo nội dung (trần `80dvh`); ảnh `loading="lazy"`
  (trừ bìa `eager`); **0** lỗi console.
- [x] Given mở `/khachsan/KS9999999`, Then hiện “Không tìm thấy khách sạn” + nút về danh sách phòng
  (không màn hình trắng); skeleton/rỗng/lỗi + **Thử lại** của hai tab có trong code nhưng **chưa giả lập**
  lỗi mạng.
- [x] Không trả `ks_email`/`ks_hashpass` (12 khoá `khachSan` đã kiểm); không ghi bảng nào; `npm test`,
  eslint, `npm run build` qua.

## §11. Chênh lệch với code hiện tại

- Trước 17/12/2026 trang khách sạn vẽ **mỗi danh mục phòng một khối** (tối đa 12 phòng/khối) + nút “Xem
  tất cả (n)” sang `/phong?ks=&dmp=`, và gom phòng không danh mục vào khối “Phòng khác”. Nay thay bằng
  **một lưới phòng phân trang server** + chip lọc; bỏ `listPhongTheoKhachSan`, `SO_PHONG_MOI_DANH_MUC`,
  `so_phong_khong_danh_muc` và nút “Xem tất cả X phòng” cuối trang.
- `backend/src/shared/utils/phongTheoDanhMuc.js` (+ `.test.js`) **không còn nơi dùng** sau thay đổi này;
  giữ lại chờ quyết định xoá (không ảnh hưởng chức năng).
- Trước đây `hinhanhkhachsan` **chưa có dòng nào** nên bìa mượn ảnh phòng; nay khách sạn tự tải ảnh
  (`UC-KS-HINHANHKS-01`) và bìa dùng ảnh chính, chỉ rơi về ảnh phòng khi chưa có.
- Trước đây trang khách sạn **không có dịch vụ**; nay có tab Dịch vụ + endpoint phân trang
  `GET /cong-khai/khachsan/:ksMa/dich-vu` (dịch vụ của khu đang hiện ở trang chi tiết phòng vẫn giữ
  nguyên, `UC-KH-PHONG-02`).
- `getAnhDichVuTheoKhu` được đổi tên thành `getAnhDichVuTheoDanhSach` (nhận danh sách mã dịch vụ, không
  phải mã khu) — dùng chung cho trang chi tiết phòng và tab Dịch vụ.

## §12. Câu hỏi mở

- Chốt 16/12/2026: tạo UC riêng; route `/khachsan/:ksMa`; tên khách sạn ở **thẻ phòng + trang chi tiết**
  đều là link; thẻ phòng dùng lại `PhongCard`; đầu trang có ảnh bìa + liên hệ đầy đủ.
- Chốt 17/12/2026 (người dùng): lazy-load bằng **một lưới phòng phân trang**, danh mục chỉ là **chip lọc**;
  **nhiều ảnh giới thiệu + 1 ảnh chính** do khách sạn tự tải, bìa lấy ảnh chính, không có thì fallback ảnh
  phòng; **lọc dịch vụ theo danh mục dịch vụ** ở tab “Dịch vụ”; tab mặc định “Phòng”; `pageSize` mặc định
  20; bỏ nút “Xem tất cả X phòng” cuối trang; đổi ảnh khách sạn **không cần duyệt lại**; thẻ dịch vụ chỉ
  hiển thị, không đặt dịch vụ.
- Giả định đã áp dụng (chưa được xác nhận riêng): hai tab dùng chung `page`/`pageSize` trên URL; đổi
  tab/bộ lọc/từ khoá luôn về trang 1; tối đa 20 ảnh/khách sạn và 10 file/lần thêm ảnh; dịch vụ chưa xếp
  danh mục chỉ hiện ở “Tất cả”.
- Cần chốt sau (không chặn): có làm ảnh/icon danh mục phòng (`dmp_hinhanh`) không; có hiện `ks_theodoi`
  không; có cần sắp xếp dịch vụ theo giá/lượt dùng thay vì theo tên danh mục không.
