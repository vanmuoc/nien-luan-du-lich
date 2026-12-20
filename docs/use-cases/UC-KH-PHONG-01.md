# UC-KH-PHONG-01 — Xem phòng công khai cho khách hàng

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-PHONG-01` |
| Actor | Khách (công khai — không cần đăng nhập); đăng nhập không bắt buộc |
| API | `GET /api/cong-khai/phong`, `GET /api/cong-khai/phong/:phongMa`, `GET /api/cong-khai/phong/:phongMa/danh-gia`, `GET /api/cong-khai/khachsan/:ksMa/danh-gia` |
| Màn hình | `/phong` (danh sách), `/phong/:phongMa` (chi tiết) |
| Quy tắc liên quan | `API-07`, `PERF-07`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `E2E-01..07`, `BE-SQL-*`, `NOFAB-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách xem được danh sách phòng đang bán và chi tiết một phòng (ảnh, tiện nghi, khung giờ, giá theo ngày,
điểm **4 tiêu chí** của khách sạn và nhận xét của khách) mà không cần tài khoản — giống trang chi tiết
phòng của localhome.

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
- Phòng **đang vô hiệu hôm nay ở mọi khung giờ** (`chi_tiet_tt_phong` mã `TTP04`, `VH-01..VH-03`,
  `VH-10`) **không** công khai: `WHERE_PHONG_CONG_KHAI` cộng `khongVoHieu('p')` từ
  `backend/src/shared/utils/phongVohieu.js` — chỉ ẩn khi **mọi** khung giờ của phòng đều nghỉ. Vô hiệu
  **một khung giờ** ⇒ phòng **vẫn hiện**, khung giờ đó có `con_lai = 0` (“Hết”), các khung giờ khác bán
  bình thường (`VH-09`, `VH-11`); vô hiệu **phòng vật lý** không ẩn nhóm, chỉ giảm `con_lai` của đúng
  khung giờ đó (`VH-05`).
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
| `q` | chuỗi | Không | ≤ 50 ký tự, tìm theo tên phòng, số phòng hoặc tên khách sạn |
| `tinh` | chuỗi | Không | ≤ 10 ký tự, mã tỉnh (`tinh.th_ma`) |
| `ks` | chuỗi | Không | ≤ 10 ký tự, mã khách sạn (`ks.ks_ma`) — dùng cho nút “Xem tất cả” của trang khách sạn (UC-KH-KHACHSAN-01) |
| `dmp` | chuỗi | Không | ≤ 10 ký tự, mã danh mục phòng (`p.dmp_ma`) — lọc phòng thuộc một danh mục |
| `nhan` | `YYYY-MM-DD` | Không | Đi cùng `tra`; không trước hôm nay; ngày có thật trong lịch |
| `tra` | `YYYY-MM-DD` | Không | Đi cùng `nhan`; `>= nhan`; khoảng ≤ 30 ngày |
| `soNguoi` | số nguyên | Không | 1–50 |
| `soPhong` | số nguyên | Không | 1–10 |

`ks`/`dmp` kết hợp được với nhau và với `q`, `tinh` (AND). Mã sai định dạng ⇒ `422 VALIDATION_ERROR`;
mã hợp lệ nhưng không có phòng ⇒ `200` với `total = 0`.

`nhan`/`tra`/`soNguoi`/`soPhong` là bộ lọc của thanh tìm kiếm — chi tiết nghĩa và luồng ở
`UC-KH-TIMKIEM-01`. Tóm tắt: mỗi ngày trong `[nhan, tra)` phải còn ít nhất `soPhong` suất của **một**
khung giờ (quy tắc `chonDongGia` + `conLaiPhong`), và `phong_succhua × soPhong >= soNguoi`.

`GET /api/cong-khai/phong/:phongMa`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phongMa` | chuỗi | Có | ≤ 10 ký tự, đúng định dạng mã phòng |
| `soNgay` | số | Không | 1–30, mặc định 14 |

`GET /api/cong-khai/phong/:phongMa/danh-gia` và `GET /api/cong-khai/khachsan/:ksMa/danh-gia`
(khối “Đánh giá & nhận xét”, chốt 20/12/2026): nhận phân trang `parsePaging` và bộ lọc tiêu chí —

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `page` | số | Không | ≥ 1, mặc định 1 |
| `pageSize` | số | Không | 1–100, mặc định 20 |
| `loai` | chuỗi | Không | Chỉ endpoint khách sạn: `phong`/`dichvu`/`vesinh`/`phucvu` (không phân biệt hoa/thường), rỗng/`all` = cả 4 loại; khác ⇒ `422` |

Hai endpoint dùng chung validator `validateDanhGiaCongKhaiQuery`; mã `phongMa`/`ksMa` kiểm bằng
`validatePhongMaParam`/`validateKsMaParam` (sai ⇒ `422`).

## §5. Dữ liệu ra

Danh sách — `200`:

```json
{
  "data": [
    {
      "phong_ma": "P0000140",
      "phong_ten": "Phòng Phổ Thông",
      "phong_so": "Phòng Phổ Thông",
      "phong_succhua": 2,
      "phong_dientich": 42.5,
      "ks_ma": "KS00000002",
      "ks_ten": "Khách Sạn Châu Á",
      "dia_chi": null,
      "xa_ten": null,
      "th_ten": null,
      "dmp_ma": "DMP0000005",
      "dmp_ten": "Phòng Giường Đơn",
      "lp_ten": "Single Room",
      "anh_chinh": "/uploads/hinhanh_phong/hap-xxx.jpg",
      "anh_list": [
        { "link": "/uploads/hinhanh_phong/hap-xxx.jpg", "mota": null, "anhchinh": true, "nhan": "" },
        { "link": "/uploads/tiennghi_phong/tn-xxx.jpg", "mota": null, "anhchinh": true, "nhan": "Tiện nghi: Minibar" }
      ],
      "gia_tu": 500000,
      "so_khung_gio": 1,
      "phong_danhgia": 0,
      "so_danh_gia": 0
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

`số` (numeric) đã đổi sang number ở service, `null` giữ nguyên. `so_khung_gio` = số **khung giờ đã
có giá** của phòng (khung có ít nhất một dòng `gia_phong` `MẶC ĐỊNH` với `gp_giathue > 0`), không
phải tổng số khung của khách sạn — khớp đúng số cột bảng giá ở trang chi tiết; bằng 0 thì thẻ không
hiện dòng “x khung giờ”.

`phong_dientich` = diện tích phòng (m², cột `numeric(5,1)`, migration `033`) đã đổi sang number;
`null` (chưa khai báo) thì thẻ phòng và trang chi tiết **không** hiện chip "42,7 m²".

`ks_ma` + `ks_ten` dùng để **tên khách sạn trên thẻ phòng là link** sang trang khách sạn
(`/khachsan/:ksMa`, UC-KH-KHACHSAN-01); `dmp_ma` + `dmp_ten` để trang danh sách hiện chip lọc khi mở
từ nút “Xem tất cả” (`/phong?ks=…&dmp=…`).

Chi tiết - `200`:

```json
{
  "data": {
    "phong": { "phong_ma": "P0000140", "phong_ten": "Phòng Phổ Thông", "phong_so": "Phòng Phổ Thông", "phong_succhua": 2, "lp_ten": "Single Room", "dmp_ten": "Phòng Giường Đơn", "so_danh_gia": 0, "phong_danhgia": 0 },
    "khachSan": { "ks_ma": "KS00000002", "ks_ten": "Khách Sạn Châu Á", "ks_sdt": "0798239093", "ks_danhgia": 0, "dia_chi": "Ấp trường Khánh 1", "xa_ten": "Thạnh Hòa", "th_ten": "Cần Thơ", "map_url": "https://www.google.com/maps/place/..." },
    "anhPhong": [{ "haphong_ma": "HP0000019", "link": "/uploads/hinhanh_phong/hap-xxx.jpg", "mota": null, "anhchinh": true, "sothutu": 1 }],
    "tienNghi": [
      {
        "tn_ma": "TNP020",
        "tn_ten": "Ban công / Cửa sổ Panorama",
        "tn_mota": "Không gian ngắm cảnh quan bên ngoài phòng",
        "anh": "/uploads/tiennghi_phong/tnp-1836b4df-f231-4da3-b7f1-141be39830e5.jpg",
        "anh_list": [
          { "pha_ma": "PHA907EC62", "link": "/uploads/tiennghi_phong/tnp-1836b4df-f231-4da3-b7f1-141be39830e5.jpg", "mota": null, "anhchinh": true, "sothutu": 1 },
          { "pha_ma": "PHA9863490", "link": "/uploads/tiennghi_phong/tnp-e1de1002-764d-4e58-95f6-b1fde53efb7f.jpg", "mota": null, "anhchinh": false, "sothutu": 2 }
        ]
      },
      { "tn_ma": "TNP001", "tn_ten": "Wifi", "tn_mota": null, "anh": null, "anh_list": [] }
    ],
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

- `gia_tu` = giá khách trả nhỏ nhất trong các dòng `gia_phong` đang hiệu lực **hôm nay**
  (`gp_ngaybatdau <= hôm nay AND (gp_ngayketthuc IS NULL OR gp_ngayketthuc >= hôm nay)`), không có thì `null`.
- `lichGia`: với mỗi ngày trong `soNgay` và mỗi khung giờ của khách sạn, lấy dòng
  `gp_ten_dot = 'MẶC ĐỊNH'` phủ ngày đó; nhiều dòng phủ (không nên xảy ra) thì chọn `gp_ngaybatdau` lớn nhất, rồi `gp_id` lớn nhất. Không có dòng ⇒ `gia = null` (giao diện hiện “—”).
- **Giá khách trả (`GIA-01..08`, `UC-KH-GIA-01`)**: `gp_giathue` là giá **khách sạn nhận**;
  `gia_tu` và `gia` trong `lichGia` là **giá khách trả** = `giaKhachTra(gp_giathue, phí sàn của
  ngành dịch vụ của phòng)`. BE tính bằng `shared/utils/giaKhachTra.js`, không làm tròn nghìn,
  FE không tự cộng phí. Vì vậy cùng một phòng, số ở thẻ danh sách, “Giá thấp nhất hôm nay”,
  bảng lịch giá và dòng tạm tính **luôn bằng nhau**.
- Ngày trả về dạng `YYYY-MM-DD` (dùng `formatDateOnly`), không dùng `toISOString()`.
- `anh_chinh` = ảnh có `anhchinh = true`, nếu không có thì ảnh `sothutu` nhỏ nhất.
- **Thư viện ảnh ở thẻ danh sách (`anh_list`, chốt 15/12/2026)**: mỗi phòng trả **toàn bộ** ảnh —
  ảnh phòng (ảnh chính trước, rồi `sothutu`, rồi mã) rồi ảnh của **từng tiện nghi** kèm nhãn
  `Tiện nghi: <tn_ten>`, **bỏ ảnh trùng đường dẫn**, giới hạn 50 ảnh/phòng. Dựng bằng
  `shared/utils/thuVienAnhPhong.gomThuVienTheoPhong` trên **hai truy vấn cho cả trang**
  (`getAnhPhongTheoDanhSach`, `getAnhTienNghiTheoDanhSach`) nên không N+1 (`PERF-07`).
  Thẻ phòng hiện ảnh **`object-contain`** trong khung 16:10. Thẻ **không tự chạy**; **rê chuột vào
  thẻ** (hoặc Tab vào nút chấm) thì thẻ chuyển **2 giây/ảnh**, **rời chuột thì dừng và về ảnh chính**
  (chốt 15/12/2026), tab bị ẩn thì không chạy, máy bật “giảm chuyển động” thì đổi ảnh tức thì (bỏ
  fade). Có bộ đếm `2/7` + **chấm vị trí** ở đáy ảnh (bấm chấm để nhảy ảnh); ảnh tiện nghi có nhãn
  riêng ở góc trên phải. Mỗi thẻ chỉ gán `src`
  cho **ảnh đang xem + ảnh kế/cũ**, ảnh khác chờ nên trang nhiều thẻ vẫn nhẹ. Ảnh vẫn bấm được để
  sang trang chi tiết.
- **Bảng giá — chọn khung giờ (chuẩn bị đặt phòng, `PhongLichGiaCongKhai`)**: mỗi **dòng là một
  ngày**, mỗi **cột là một khung giờ đã có giá** (BE đã lọc khung chưa từng đặt giá; tên +
  `checkin–checkout` ở đầu cột). Bảng nằm trong **khung
  cuộn riêng** (`max-h-[65dvh]`, `overflow-auto`, `role="region"` + `tabIndex=0`
  để cuộn/đọc được bằng bàn phím): **hàng tiêu đề ghim ở mép trên** khi cuộn dọc, **cột “Ngày” ghim
  trái** khi cuộn ngang, nền tiêu đề đục nên dòng dữ liệu không lộ qua. Hai cột nhãn **tách
  riêng**: **“Ngày”** (`DD/MM`, dính trái khi cuộn ngang, co theo nội dung `w-[1%] whitespace-nowrap`)
  và **“Thứ”** (`Thứ hai` … `Chủ nhật`, tính theo lịch địa phương); hôm nay tô `primary` và thêm chữ
  “hôm nay” dưới thứ. **Hết tuần** có **dòng phân cách** nền `surface-container-low` ghi
  `Tuần DD/MM – DD/MM` (tuần tính **thứ hai → chủ nhật**) để khách thấy ngay chỗ sang tuần mới.
  Cột khung giờ **luôn xếp tăng dần theo giờ nhận phòng** (`kg_checkin`): API đã `ORDER BY kg_checkin
  ASC, kg_ma ASC`, giao diện **sắp lại lần nữa** (`cotKhungGio`) để thêm khung giờ mới vẫn chen đúng
  chỗ, không nằm cuối bảng; khung qua đêm (`18:00–06:00`) đứng cuối vì xét theo giờ nhận phòng, giờ
  hỏng (`null`) xuống cuối. Mỗi ô là một **nút chọn** (`button` + `aria-pressed`) **bo tròn 4 góc**
  (`rounded-xl`, các ô cách nhau `p-1`):
  - Mọi ô **chưa chọn** dùng **cùng một nền** `surface-container-lowest` — đã bỏ sọc chẵn/lẻ và nền
    `primary/5` của dòng hôm nay; chỉ ô **đã chọn** đổi màu.
  - Ô **đã chọn**: nền `primary/10`, viền trong `primary`, icon `check_circle`; bấm lại để bỏ chọn.
  - Chọn **nhiều ô, nhiều ngày**; dòng tạm tính nằm trong `KhoiDatPhong` (ngay dưới khối dịch vụ) và cộng
    **cả tiền phòng lẫn tiền dịch vụ đã chọn** — chi tiết ở `UC-KH-DATPHONG-01`.
  - Ô **đã qua** (ngày < hôm nay, hoặc hôm nay mà giờ trả phòng đã qua; khung qua đêm `checkout <= checkin`
    vẫn tính là chưa qua) ⇒ khoá, chữ mờ, icon `block`, tooltip “Khung giờ đã qua”.
  - Ô **chưa có giá** (`gia = null`) ⇒ khoá, hiện “Chưa có giá”, tooltip “Khách sạn chưa đặt giá”.
  - Mỗi ô có giá ghi thêm **`còn N`** ngay dưới giá — tồn khách thấy, tính bằng
    `min(trần bảng giá, số phòng vật lý) − đã bán`; **`còn 0`** ⇒ nhãn **“Hết”**, gạch giá và khoá.
  - Bấm ô ⇒ chọn **1 phòng** của ô đó; ô chọn nhiều phòng hiện nhãn **`×N`** ở góc. Đổi số phòng trong
    khối **Khung giờ đã chọn** dưới bảng (trần = `còn N`) — chi tiết ở `UC-KH-DATPHONG-01`.
  - Giá vẫn hiện trong ô (để khách thấy trước khi chọn); **chưa** gọi API đặt phòng ở màn này.
- `khungGio` = các khung giờ của khách sạn **đã có giá cho phòng này** (chốt 15/12/2026), **chỉ
  đọc**, sắp `kg_checkin ASC, kg_ma ASC` (giới hạn 50 khung). Model `getKhungGioCoGia` chỉ trả khung
  có ít nhất một dòng `gia_phong` `MẶC ĐỊNH` với `gp_giathue > 0` (**bất kỳ ngày**), nên khung khách
  sạn chưa từng đặt giá **không hiện thành cột** ở trang khách. Khung có giá nhưng ngoài `soNgay` ngày
  đang xem vẫn trả về ⇒ các ô trong cửa sổ hiện “Chưa có giá” (đúng lựa chọn “không có dòng giá nào”).
  Không còn khung nào ⇒ bảng thay bằng dòng “Khách sạn chưa đặt giá cho khung giờ nào của phòng này.”.
  Đợt giá đặc biệt không tính vì bảng giá khách chỉ đọc đợt `MẶC ĐỊNH`. Giao diện sắp lại cùng quy
  tắc trước khi vẽ cột để không phụ thuộc thứ tự response.
- `anhPhong` sắp ảnh chính trước (xem §9 `getAnhPhong`). Thư viện ảnh ở đầu trang chi tiết
  (`PhongGallery`): khung ngoài **16:10 cố định** bo `rounded-3xl`, viền `outline-variant/70`, nền
  chuyển sắc rất nhẹ (`surface-container-low → surface-container`) làm mat và `shadow-sm`; ảnh bên
  trong `object-contain` + `rounded-xl` nên **luôn đúng tỉ lệ gốc**, phần thừa nằm trong mat (không
  phải mảng xám đậm). Khung cố định nên tự chuyển ảnh không làm trang nhảy. Fade 500ms, **tự chuyển
  sau 4 giây** (dừng khi tab bị ẩn), có nút ◀ ▶, nút tạm dừng/tiếp tục, bộ đếm `x / n`, chấm vị trí
  và dải ảnh nhỏ (bấm ảnh nhỏ hoặc nút thì đồng hồ 4 giây đếm lại từ đầu, dải ảnh tự cuộn để ảnh đang
  xem nằm giữa). Ảnh nhỏ: `h-16 w-24`, viền `outline-variant/50`, ảnh đang xem viền `primary`.
  Ảnh lớn bấm mở ảnh gốc ở tab mới; phòng chưa có ảnh ⇒ ô giữ chỗ “Phòng chưa có ảnh”.
  **Thư viện gộp ảnh tiện nghi (chốt 15/12/2026)**: `PhongGallery` nhận **toàn bộ** ảnh — ảnh phòng
  (`anhPhong`, ảnh chính trước) rồi ảnh của **từng tiện nghi** theo thứ tự tiện nghi
  (`tienNghi[].anh_list`), **bỏ ảnh trùng đường dẫn**; ảnh của tiện nghi mang nhãn
  `Tiện nghi: <tn_ten>` ở góc trên phải thay cho “Ảnh phòng / Ảnh chính”. Bấm một **chip tiện nghi
  có ảnh** ⇒ thư viện chuyển sang **đúng bộ ảnh của tiện nghi đó** (thanh nhãn “Ảnh tiện nghi: …
  · n ảnh” + nút **“Xem tất cả ảnh phòng”** ngay trên khung ảnh); bấm lại chip đang chọn hoặc nút
  đó ⇒ về bộ ảnh đầy đủ. Đổi bộ ảnh thì thư viện dựng lại (ảnh đầu, đồng hồ 4 giây đếm lại). Trên
  màn hẹp (chip nằm dưới ảnh) bấm chip tự cuộn thư viện lên **ngay dưới thanh menu + header phụ**
  (tính theo chiều cao thật của cả hai khối ghim ⇒ thanh nhãn không bị che).
- **Bố cục trang chi tiết — header phụ (chốt 16/12/2026)**: ngay dưới đường dẫn có **header phụ**
  `ThanhGiaLienHe` chứa **toàn bộ** nội dung ô “Giá thấp nhất hôm nay” trước đây ở cột phải:
  giá thấp nhất + “Giá theo từng khung giờ, chưa gồm phụ thu và giảm giá”, khách sạn kèm **đánh giá
  khách sạn** (`★` + `ks_danhgia` dạng `4,5/5`, bằng 0 thì “Chưa có đánh giá”), điện thoại (`tel:`),
  địa chỉ, “Xem bản đồ” (ẩn khi `map_url = null`) và ghi chú **“Chọn khung giờ (và dịch vụ nếu cần)
  rồi bấm ‘Đặt phòng’. Đơn đặt phòng hiện lại trong mục ‘Tài khoản của tôi’; giá đã gồm phí sàn,
  chưa gồm phụ thu và giảm giá.”** (thay câu “chức năng đang được hoàn thiện” trước đây —
  đặt phòng trực tuyến đã có ở UC-KH-DATPHONG-03). Khối **ghim ngay dưới thanh menu**: `position: sticky`, `z-30`,
  `top: var(--app-header-h, 60px)`; `--app-header-h` do `CustomerLayout` đo **chiều cao thật** của
  header bằng `ResizeObserver` (menu xuống 2–3 hàng ở màn hẹp nên không hard-code được).
- **Bố cục 2 cột (chốt 16/12/2026)**: ô giá ở cột phải **đã bỏ**; trang xếp lại thành **hai cột** ở
  `lg` trở lên (7/5, từ `2xl` là 6/6) để ảnh không phình to: **cột trái** = tên phòng + nhãn **trên
  cùng**, rồi thư viện ảnh; **cột phải** = tiện nghi → dịch vụ chọn thêm → khung giờ; **lịch giá**
  nằm dưới, full chiều ngang. Dưới `lg` xếp một cột theo đúng thứ tự đó. Ở khung 1920px ảnh lớn còn
  **885×553** (~58% chiều cao màn hình) thay vì 1811×1132 như khi để một cột.
  Ba dòng **trùng lặp** dưới tên phòng (tên khách sạn, đánh giá, địa chỉ) **đã bỏ** vì header phụ đã có.
- **Tỉ lệ ảnh (mọi ảnh khách nhìn thấy)**: luôn hiện **đúng tỉ lệ gốc**, không cắt, không kéo giãn.
  Ảnh trong khung cố định (thẻ phòng ở danh sách, ảnh tiện nghi, ảnh dịch vụ, ảnh nhỏ trong thư viện)
  dùng `object-contain` trên nền `surface-container-low` (nền mat rất nhẹ, không dùng
  `surface-container-high` vì thành mảng xám) để phần thừa hoà vào nền. Ảnh dịch vụ dùng khung
  `aspect-video` thay cho chiều cao cứng `h-32` (khung `h-32` bóp ảnh 3:2). **Cấm** `object-cover` và
  hiệu ứng phóng to cắt mép ảnh ở màn khách.
- `tienNghi`: mỗi tiện nghi **một mục** dù tiện nghi đó có nhiều ảnh (`tiennghi_phong` có PK
  `(tn_ma, phong_ma, pha_ma)` nên một tiện nghi nhiều ảnh là nhiều dòng); model trả rows thô, service
  gộp bằng `groupTienNghi` (`shared/utils/tienNghiCongKhai.js`):
  - `anh_list` = **toàn bộ** ảnh của tiện nghi, ảnh chính đứng đầu (`pha_anhchinh = true` trước, rồi
    `pha_sothutu`, rồi `pha_ma`), mỗi phần tử `{ pha_ma, link, mota, anhchinh, sothutu }`, bỏ ảnh
    trùng đường dẫn; tiện nghi chưa có ảnh ⇒ `[]`.
  - `anh` = `anh_list[0].link` (ảnh chính) để nơi khác dùng nhanh, không có ảnh ⇒ `null`.
  - Thứ tự mục theo `tn_sothutu` rồi tên tiện nghi. Giao diện **chỉ hiện tên** (chốt 15/12/2026):
    mỗi tiện nghi là một **chip** icon 18px + tên 14px, xếp ngang `flex-wrap`; **không** hiện ảnh,
    không thẻ ảnh, không badge số ảnh (ảnh đã gom vào thư viện ảnh của phòng — xem §5).
    - Tiện nghi **có ảnh** là **nút** (`button` + `aria-pressed`) kèm icon `photo_library` 16px,
      bấm để thư viện ảnh của phòng đổi sang bộ ảnh của tiện nghi đó (`onChon`); tiện nghi **không
      có ảnh** là chip tĩnh, không bấm được.
    - Mô tả (`tn_mota`) nằm trong `title` và `sr-only` để vẫn đọc được mà không tốn chiều cao.
    - Dưới tiêu đề khối có dòng gợi ý nhỏ “Bấm tiện nghi có biểu tượng ảnh để xem ảnh của tiện nghi
      đó.” — chỉ hiện khi phòng có ít nhất một tiện nghi có ảnh.
- `khachSan.map_url` = `dia_chi.dc_gps` của khách sạn (link bản đồ khách sạn tự nhập ở hồ sơ), đã
  chuẩn hoá bằng `normalizeMapUrl`: chỉ nhận `http:`/`https:`, thiếu hoặc sai scheme ⇒ `null` và giao
  diện **ẩn** dòng “Bản đồ”. Không trả `dc_gps` thô ngoài trường này.
- Không trả `ks_email`, `ks_hashpass`, `kh_*`.
- Chi tiết phòng trả thêm `khu` + `dichVu` (dịch vụ khu đó cung cấp) theo `UC-KH-PHONG-02` §5.
- **Khối “Đánh giá & nhận xét” (chốt 20/12/2026)** — thay khối “Nhận xét về phòng” cũ ở cuối trang,
  dùng **hai endpoint công khai sẵn có**, không thêm route:
  - Tóm tắt **4 tiêu chí của khách sạn** lấy từ `meta` của `GET /api/cong-khai/khachsan/:ksMa/danh-gia`
    (`diem_trung_binh` = `ks_danhgia`, trung bình sao **phòng** của toàn khách sạn; `diem_dichvu`,
    `diem_vesinh`, `diem_phucvu`; `so_danh_gia_phong/dichvu/vesinh/phucvu`), kèm khối riêng
    **“Phòng này: x,x/5 · n”** lấy từ `meta` của `GET /api/cong-khai/phong/:phongMa/danh-gia`;
    điểm 0/`null` hiện “Chưa có”.
  - **Hai tab** dạng nút `aria-pressed`: “Phòng này (n)” (chỉ nhận xét của đúng phòng) và
    “Toàn khách sạn (N)” (cả 4 loại phòng/dịch vụ/vệ sinh/phục vụ; mỗi thẻ có nhãn loại). Endpoint
    khách sạn không trả mã đối tượng nên tab này **không** gắn nhãn riêng cho phòng đang xem; muốn xem
    nhận xét của phòng thì dùng tab “Phòng này”.
  - **Bấm thẻ tiêu chí để lọc (chốt 20/12/2026)**: mỗi thẻ trong 4 tiêu chí là **nút** (`aria-pressed`);
    bấm ⇒ tự chuyển tab “Toàn khách sạn” và lọc danh sách theo `?loai=phong|dichvu|vesinh|phucvu`
    (**phía server**, đếm lại `total`, phân trang đúng); bấm lại thẻ đang chọn hoặc nút **“Bỏ lọc”**
    ⇒ xem cả 4 loại. Thẻ đang lọc có viền/nền nổi + chữ “Đang xem”; tiêu chí **chưa có nhận xét**
    không bấm được. Về tab “Phòng này” thì bỏ lọc. Điểm 4 tiêu chí vẫn là điểm **toàn khách sạn**.
  - Mỗi tab **phân trang phía server** (`FE-PAG-01..14`, cỡ trang mặc định 20) và giữ trang riêng;
    cả hai danh sách tải một lần khi mở trang để tóm tắt 4 tiêu chí hiện ngay, đổi tab không gọi lại;
    đổi bộ lọc tiêu chí thì về trang 1 và gọi lại đúng một lần.
  - Tên khách hiện **họ tên đầy đủ** (`tenKhachCongKhai`, `DG-08` chốt 20/12/2026), rỗng ⇒ “Khách”.
  - Trạng thái: skeleton khi tải · “Phòng này chưa có nhận xét nào.” / “Khách sạn chưa có nhận xét nào.”
    / khi lọc: “Chưa có nhận xét về <tiêu chí>.” · lỗi có nút “Thử lại”. Bố cục 320px → 3440px: tóm tắt
    1→2→4 cột, chip tab + chip lọc xuống dòng, không cuộn ngang trang; tên dài `truncate` + `title`.

## §6. Luồng chính

1. Khách mở `/phong`; trang gọi API danh sách với `page=1&pageSize=20`.
2. Model lọc phòng đại diện/độc lập + duyệt `TTDP03`, join `tang → khu → khachsan`, join ảnh chính, join giá đang hiệu lực; đếm `total` bằng query riêng; lấy thêm **thư viện ảnh của cả trang** (ảnh phòng + ảnh tiện nghi, hai truy vấn) để dựng `anh_list`.
3. Trả `data` + `meta`; giao diện hiện lưới thẻ phòng (ảnh chuyển 2 giây/ảnh khi rê chuột vào thẻ, tên, khách sạn, giá từ, số khung giờ).
4. Khách bấm một thẻ ⇒ `/phong/:phongMa`; trang gọi API chi tiết với `soNgay=14`.
5. API kiểm phòng có công khai không; trả `phong`, `khachSan`, `anhPhong`, `tienNghi`, `khungGio`, `lichGia`.
6. Giao diện hiện **header phụ** (giá thấp nhất + liên hệ khách sạn, ghim dưới thanh menu), thư viện
   ảnh (**ảnh phòng + ảnh tiện nghi gộp chung**), khối tiện nghi **chỉ tên** (bấm tiện nghi có ảnh để
   đổi bộ ảnh của thư viện), bảng giá theo khung giờ và lịch 14 ngày (tái dùng cách vẽ của
   `PhongLichGia.jsx`).

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | `q` không khớp phòng nào | `200`, `data: []`, `meta.total = 0`; giao diện hiện trạng thái rỗng kèm nút xoá bộ lọc |
| A2 | Lọc theo `tinh` mà khách sạn chưa có `dc_ma` | Khách sạn đó bị loại khỏi kết quả (hiện `KS00000002` đang `dc_ma = NULL`) |
| A3 | Phòng chưa duyệt, hoặc phòng vật lý của một nhóm còn phòng đại diện | Chi tiết trả `404` như phòng không tồn tại (không lộ phòng chưa duyệt) |
| A4 | Phòng chưa có dòng giá nào | Vẫn trả chi tiết, `gia_tu = null`, `lichGia` toàn `null` |
| A5 | Có `nhan`/`tra` mà một ngày trong khoảng không còn suất nào | Phòng bị loại khỏi danh sách (`total` giảm); xem `UC-KH-TIMKIEM-01` §5 |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | `q` > 50 ký tự, `tinh` > 10 ký tự | `Từ khoá tối đa 50 ký tự` · `Mã tỉnh không hợp lệ` |
| E2 | 422 | `VALIDATION_ERROR` | `soNgay` ngoài 1–30 | `Số ngày xem lịch phải từ 1 đến 30` |
| E3 | 422 | `VALIDATION_ERROR` | `phongMa` sai định dạng/quá 10 ký tự | `Mã phòng không hợp lệ` |
| E4 | 404 | `NOT_FOUND` | Phòng không tồn tại hoặc không công khai | `Không tìm thấy phòng` |
| E5 | 422 | `VALIDATION_ERROR` | Ngày/số người/số phòng sai (chi tiết ở `UC-KH-TIMKIEM-01` §8) | `Ngày trả phòng phải sau hoặc bằng ngày nhận` · `Khoảng ngày tối đa 30 ngày` · … |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachhang/congKhaiRoutes.js` (gắn `/api/cong-khai`), `GET /phong`, `GET /phong/:phongMa` |
| Controller | `backend/src/controllers/khachhang/congKhaiController.js` — `getDanhSachPhong`, `getChiTietPhong` |
| Service | `backend/src/services/khachhang/phongCongKhaiService.js` — `getDanhSachPhong`, `getChiTietPhong` (dựng `lichGia`, chọn `gia_tu`) |
| Model | `backend/src/models/khachhang/phongCongKhaiModel.js` — `listCongKhai`, `findCongKhai`, `getAnhPhong`, `getAnhPhongTheoDanhSach`, `getAnhTienNghiTheoDanhSach`, `getTienNghi`, `getKhungGioCoGia`, `getGiaMacDinh`, `getDichVuTheoKhu` |
| Validator | `backend/src/validators/khachhang/congKhaiValidator.js` (+ `.test.js`) |
| Shared | `backend/src/shared/utils/paging.js` (`parsePaging`, `buildMeta`), `search.js` (`likePattern`), `dateOnly.js`, `lichGiaCongKhai.js`, `phongCongKhai.js` (quy tắc phòng bán được, dùng chung với `phongModel.js` + `duyetPhongModel.js`), `phongVohieu.js` (loại phòng đang vô hiệu — `VH-03`), `mapLink.js` (`normalizeMapUrl` — chỉ nhận link `http(s)`), `tienNghiCongKhai.js` (`groupTienNghi` — gộp tiện nghi theo `tn_ma`, giữ đủ `anh_list`), `thuVienAnhPhong.js` (`gopThuVienAnhPhong` cho một phòng, `gomThuVienTheoPhong` cho cả trang danh sách), `danhGia.js` (`tenKhachCongKhai` — tên khách hiện đầy đủ, `DG-08`) (+ `.test.js` mỗi file) |
| Frontend | `frontend/src/pages/khachhang/DanhSachPhong.jsx`, `ChiTietPhong.jsx` (`ThanhGiaLienHe` — header phụ ghim dưới menu), `frontend/src/hooks/useChiTietPhongCongKhai.js`, `frontend/src/hooks/usePagedList.js` (dùng lại cho danh sách), `frontend/src/services/khachhang/congKhaiService.js`, `frontend/src/components/khachhang/{PhongCard,PhongGallery,PhongLichGiaCongKhai,KhoiDatPhong,ChonDichVu,TienNghiPhongCongKhai}.jsx`, `frontend/src/components/khachhang/{phongLichGia,datPhong}.js`, `frontend/src/layouts/CustomerLayout.jsx` (đo header → biến CSS `--app-header-h`), `frontend/src/routes/AppRoutes.jsx` · khối đánh giá: `frontend/src/components/danhgia/KhoiDanhGiaPhong.jsx`, `TomTatDanhGia.jsx`, `DanhSachNhanXet.jsx`, `DanhSachDanhGia.jsx` (trang khách sạn), `frontend/src/hooks/useDanhGiaCongKhai.js`, `frontend/src/services/khachhang/danhGiaService.js` |

> **Màn khách không hiển thị số phòng vật lý** (`phong_so`): API công khai vẫn trả `phong_so` cho
> công cụ nội bộ, nhưng thẻ phòng ở danh sách và trang chi tiết chỉ dùng `phong_ten` (chốt 15/12/2026).

> **Thư viện ảnh gộp cả ảnh tiện nghi** (chốt 15/12/2026): `ChiTietPhong.jsx` dựng danh sách ảnh gộp
> (`anhPhong` + `tienNghi[].anh_list`, bỏ trùng theo `link`, ảnh phòng đứng trước) và giữ trạng thái
> “đang xem ảnh tiện nghi”; `PhongGallery` nhận thêm `nhanDangXem` + `onXemTatCa` để dựng thanh nhãn
> và nút “Xem tất cả ảnh phòng”. Khối `TienNghiPhongCongKhai` chỉ còn chip tên.

> **Thẻ danh sách cũng chạy thư viện ảnh** (chốt 15/12/2026): BE dựng `anh_list` cho từng phòng bằng
> `thuVienAnhPhong.gomThuVienTheoPhong` (cùng quy tắc gộp với trang chi tiết), `PhongCard.jsx`
> **không tự chạy** — rê chuột vào thẻ (hoặc Tab vào chấm) thì chuyển **2 giây/ảnh**, rời chuột thì
> dừng và về ảnh chính; có bộ đếm + chấm vị trí; chỉ ảnh đang xem và ảnh kế/cũ được gán `src`.
> Không đổi endpoint hay tham số nào — chỉ thêm trường `anh_list` vào response danh sách.

> Tên service FE là `congKhaiService.js` (không phải `phongService.js`) để không trùng tên với
> `frontend/src/services/khachsan/phongService.js`.

> **Khối đánh giá 2 tab** (chốt 20/12/2026): page `ChiTietPhong.jsx` gọi **hai** lần
> `useDanhGiaCongKhai` (`phong` + `khachsan`, mã khách sạn lấy từ `data.khachSan.ks_ma` của API chi
> tiết phòng) rồi truyền xuống `KhoiDanhGiaPhong`; `TomTatDanhGia` chỉ đọc `meta` nên **không** phát
> sinh request riêng. `DanhSachNhanXet` là phần danh sách dùng chung với trang khách sạn.

## §10. Tiêu chí nghiệm thu

- [x] Given phòng có `phong_so` khác `phong_ten`, Then thẻ phòng ở danh sách công khai và trang chi tiết **chỉ hiện
  `phong_ten`**, không hiện số phòng vật lý ở bất kỳ vị trí nào (chốt 15/12/2026: khách hàng không được thấy).
- [x] Given DB hiện tại, When gọi danh sách, Then trả đúng 6 phòng đại diện **hoặc** độc lập có trạng thái mới nhất
  `TTDP03` (`P0000131`, `P0000132`, `P0000136`, `P0000137`, `P0000139`, `P0000140`), `total = 6`.
- [x] Given phòng vật lý `P0000141`–`P0000145` (thuộc nhóm có đại diện `P0000140`), When gọi danh sách/chi tiết,
  Then không xuất hiện (`total` không tăng) và chi tiết trả `404`.
- [x] Given ảnh phòng 1280×853 (tỉ lệ 1,5) hiện trong khung 16:10, When mở trang chi tiết, Then ảnh
  **giữ đúng tỉ lệ gốc** (`object-fit: contain`, không cắt, không kéo giãn — thừa chỗ thì để trống);
  ảnh tiện nghi, ảnh dịch vụ, ảnh nhỏ trong thư viện và thẻ phòng ở danh sách cũng dùng `contain`,
  không còn `object-cover` ở màn khách.
- [x] Given ảnh dọc 576×768 (tỉ lệ 0,75) trong `P0000136`, When xem thư viện ảnh, Then ảnh hiện đủ,
  không méo; khung ngoài vẫn 16:10 với viền `outline-variant/70` + nền mat chuyển sắc, phần thừa
  nằm trong mat chứ không thành mảng xám đậm.
- [x] Given phòng `P0000140` (7 ảnh phòng), `P0000136/137/138` (5 ảnh) và `P0000131` (3 ảnh tiện nghi),
  When mở `/phong`, Then thẻ **đứng yên ở ảnh chính** (không tự chạy) với bộ đếm `1 / n`, nhãn
  `Ảnh chính` / `Tiện nghi: <tên>`; **rê chuột vào thẻ** thì chuyển **2 giây/ảnh**, **rời chuột** thì
  dừng và về `1 / n`; bấm chấm thì nhảy ảnh; mỗi thẻ chỉ gán `src` cho ảnh đang xem + ảnh kế/cũ.
- [x] Given trang chi tiết phòng (`P0000140`) ở 1280px, When cuộn xuống 1.200px, Then **header phụ**
  (“Giá thấp nhất hôm nay”, khách sạn, điện thoại, địa chỉ, “Xem bản đồ”, ghi chú đặt phòng) **ghim sát
  dưới thanh menu**: `position: sticky`, `top` = đáy header = **62px** (`--app-header-h` = `62px`), cao
  **116px**, danh sách liên hệ **4 cột**; ô giá cột phải **đã bỏ** (`aside` = 0). Ở 320px (iframe, vw 317):
  header 3 hàng cao **150px**, khối ghim đúng `top` **150px**, cao **241px**, `scrollWidth = clientWidth
  = 302` (không tràn ngang), **0** lỗi console.
- [x] Given trang chi tiết phòng ở 1920px (`P0000139`), When mở trang, Then bố cục **2 cột** `906/906`:
  tên phòng **trên** ảnh (h1 ở `top 286`), ảnh lớn **885×553** (~58% màn hình; trước là 1811×1132);
  cột phải là tiện nghi (chip chữ **14px**, icon **18px**; thẻ có ảnh tiêu đề **16px**) → dịch vụ →
  khung giờ; header phụ hiện `★ Chưa có đánh giá` cạnh tên khách sạn; ba dòng khách sạn/đánh giá/địa
  chỉ dưới tên phòng **đã bỏ**; `scrollWidth = clientWidth = 1909`; **0** lỗi console.
- [x] Given các khung 1280 / 885 / 320px trên `P0000139`, Then cột **688/485** → **một cột 818** →
  **269**; ảnh **663×414** / **793×495** / **251×157**; `scrollWidth = clientWidth` ở cả ba (1261 /
  866 / 301); header phụ vẫn ghim sát đáy menu (62px) và bảng giá vẫn ghim tiêu đề khi cuộn.
- [x] Given bảng giá 5 khung giờ × 14 ngày, When khách bấm 3 ô ở 2 ngày khác nhau, Then cả 3 ô hiện
  trạng thái đã chọn (nền `primary/10` + viền + `check_circle`), dòng tổng hiện “Đã chọn 3 khung giờ”
  và “Tạm tính” đúng bằng tổng 3 giá; bấm lại một ô thì bỏ chọn; bấm “Bỏ chọn” thì về 0.
- [x] Given khách sạn có nhiều khung giờ trả về **lộn thứ tự** (08:00, 18:00, 12:00), When mở bảng giá,
  Then cột hiện **tăng dần theo giờ nhận phòng** (08:00 → 12:00 → 18:00), khung qua đêm đứng cuối.
- [x] Given ô của ngày trước hôm nay hoặc ô hôm nay có giờ trả phòng đã qua, When bấm, Then ô bị khoá
  (`disabled`, không đổi lựa chọn, icon `block`, tooltip “Khung giờ đã qua”); khung qua đêm
  (`21:00–07:00`) của hôm nay vẫn chọn được.
- [x] Given ô có `gia = null`, Then ô hiện “Chưa có giá”, bị khoá và không cộng vào “Tạm tính”.
- [x] Given bảng giá 14 ngày mở ở khung 885px (kiểm trên `P0000140`, dữ liệu hiện tại), Then có **6
  cột**: “Ngày” (`15/12`), “Thứ” (`Thứ ba` + “hôm nay”), 4 khung giờ; **3 dòng phân cách** tuần
  (`Tuần 14/12 – 20/12`, `21/12 – 27/12`, `28/12 – 03/01`, nền `rgb(242,243,255)`, cao 33px); **mọi**
  nút chưa chọn cùng nền `rgb(255,255,255)` (không sọc chẵn/lẻ, không nền `primary/5` cho dòng hôm
  nay), `border-radius: 12px`; ô đã chọn nền `rgba(53,37,205,0.1)` + ring 2px `primary` và “Tạm tính”
  cộng đúng. Ở 320px (iframe, vw 305): `scrollWidth = clientWidth = 305`, bảng rộng **468px** trong
  khung `overflow-auto` (273px), cuộn ngang **trong khung** 212px, trang không cuộn ngang; phòng chỉ
  còn **1 cột** (`P0000132`) thì bảng rộng **256px**, **vừa** khung 273px nên không phải cuộn ngang
  (bảng bỏ `min-w-[720px]`, dùng `min-w-full`); cột “Ngày” dính trái khi cuộn ngang, hàng khung giờ
  dính trên khi cuộn dọc, **0** phần tử tràn ngoài khung, **0** lỗi console.
- [x] Given bảng giá 14 ngày (nội dung cao 1.026px), When cuộn dọc trong khung bảng, Then khung cuộn
  riêng cao tối đa **65dvh** (`max-h-[65dvh]`, đo được 451px ở khung 885×694) và **hàng tiêu đề
  (Ngày, Thứ + 4 khung giờ) ghim ở mép trên** suốt lúc cuộn (`position: sticky`, `top` = mép khung);
  nền tiêu đề đục `rgb(242,243,255)` che dòng dữ liệu chạy bên dưới; cột “Ngày” vẫn ghim trái khi
  cuộn ngang; trang không phát sinh cuộn ngang (`scrollWidth = clientWidth`).
- [x] Given phòng có ≥ 2 ảnh (`P0000140` có 7 ảnh), When mở trang chi tiết và không bấm gì, Then
  thư viện ảnh tự chuyển sang ảnh kế sau **4 giây**, bộ đếm đổi `1 / 7 → 2 / 7`; bấm ◀ ▶ hoặc ảnh nhỏ
  thì chuyển đúng ảnh và đồng hồ 4 giây đếm lại; bấm nút tạm dừng thì ảnh đứng yên.
- [x] Given tiện nghi có nhiều ảnh (`P0000131` / `TNP020` có 3 ảnh) và phòng **không** có ảnh riêng,
  When mở trang chi tiết, Then `tienNghi` có đúng **1** mục `TNP020` với `anh_list` **3 ảnh** (ảnh
  `pha_anhchinh = true` đứng đầu); thư viện ảnh mặc định hiện **đúng 3 ảnh đó** (nhãn
  “Tiện nghi: Ban công / Cửa sổ Panorama”), khối tiện nghi chỉ có **1 chip tên**, không có ảnh;
  bấm chip ⇒ thanh “Ảnh tiện nghi: … · 3 ảnh” + nút “Xem tất cả ảnh phòng”, chip đổi
  `aria-pressed`; bấm lại chip ⇒ về bộ ảnh đầy đủ.
- [x] Given tiện nghi không có ảnh (`P0000140`), When mở trang chi tiết, Then `anh_list = []`,
  `anh = null` và mỗi tiện nghi hiện thành **chip** icon + tên, xếp ngang `flex-wrap` — không có ảnh,
  không badge số ảnh; chip **không** bấm được (không phải `button`), không có ảnh vỡ.
- [x] Given một phòng có **cả ảnh phòng lẫn ảnh tiện nghi** (kiểm bằng cách chặn phản hồi API phía
  trình duyệt cho `P0000139` thêm 2 ảnh vào một tiện nghi — **không ghi CSDL**), Then thư viện mặc
  định gộp **3 ảnh phòng + 2 ảnh tiện nghi = 5 ảnh** (ảnh phòng đứng trước, ảnh tiện nghi mang nhãn
  `Tiện nghi: …`); bấm chip tiện nghi đó ⇒ thư viện còn **2 ảnh** của tiện nghi; bấm “Xem tất cả ảnh
  phòng” ⇒ về 5 ảnh; không còn cảnh báo trùng `key`.
- [x] Given 10 tiện nghi không có ảnh (`P0000136`), Then danh sách chip (đo 15/12/2026) cao **117px /
  3 dòng** ở khung 885px (10 chip, chip rộng nhất 260px, không chip nào chiếm hết dòng); ở bề rộng
  320px danh sách cao **408px / 10 dòng**, chip rộng nhất 260px ≤ khối, `scrollWidth = clientWidth`,
  **0** phần tử tràn ngang; mọi chip không ảnh đều **không** phải `button`.
- [x] Given khách sạn có `dia_chi.dc_gps` là link Google Maps, When gọi chi tiết, Then `khachSan.map_url`
  đúng link đó và thẻ liên hệ hiện “Xem bản đồ” mở tab mới (`rel="noopener noreferrer"`);
  When `dc_gps` rỗng hoặc không phải `http(s)`, Then `map_url = null` và dòng “Bản đồ” bị ẩn.
- [ ] Given `pageSize=1000`, Then `meta.pageSize = 100` (kẹp theo `MAX_PAGE_SIZE`).
- [ ] Given phòng `P0000001` (TTDP01, chưa gửi duyệt), When gọi chi tiết, Then `404`.
- [x] Given `P0000132` có 2 khung giờ của khách sạn nhưng chỉ `KG00000001` (08:30–10:30) có giá, When mở
  `/phong/P0000132`, Then bảng chỉ còn **3 cột** (Ngày, Thứ, `08:30 – 10:30`); khung `11:00 – 13:50`
  **không còn trong toàn trang**; khối “Khung giờ nhận / trả phòng” cũng chỉ còn khung đó. Thẻ phòng ở
  `/phong` đếm `so_khung_gio` theo khung có giá: `P0000136/137/139/140` = 4, `P0000138/131/132` = 1;
  bằng 0 thì **không hiện** dòng “x khung giờ”. Màn sàn (`GET /api/duyet-phong/:id/chi-tiet`) vẫn trả
  **đủ** khung: `P0000132` = 2, `P0000138` = 4.
- [ ] Given phòng **không khung giờ nào có giá**, Then bảng giá và khối “Khung giờ nhận / trả phòng”
  hiện “Khách sạn chưa đặt giá cho khung giờ nào của phòng này.” — **chưa kiểm được trên dữ liệu thật**:
  `P0000134/135` (0/2 khung có giá theo SQL) đều trả `404` vì chưa duyệt, các phòng công khai còn lại
  đều có ít nhất 1 khung có giá.
- [x] Given `soNgay=14`, Then `lichGia` có đúng 14 ngày × số khung giờ **đã có giá**, ngày bắt đầu là hôm nay, định dạng `YYYY-MM-DD`, không lệch ngày do UTC.
- [x] Given `P0000138` chỉ có khung “Qua đêm” (18:00–06:00) là có giá, Then bảng còn **1 cột khung giờ**
  “Qua đêm 18:00 – 6:00” (không bị cắt giờ), khối “Khung giờ nhận / trả phòng” ghi “Nhận 18:00 – trả
  6:00”; ô ngày đầu tiên hiện `878.900 đ`.
- [ ] Given màn hình 320px, Then không cuộn ngang; ảnh `loading="lazy"`; lưới tăng số cột theo breakpoint tới 3440px.
- [ ] Given mạng chậm/lỗi, Then trang có skeleton, trạng thái rỗng và trạng thái lỗi riêng (không màn hình trắng).
- [ ] Không trả `ks_email`/`ks_hashpass`; không ghi bảng nào; `npm test`, eslint, `npm run build` qua.
- [ ] Given khách sạn **vô hiệu phòng đại diện** trên màn tra cứu (`UC-KS-VOHIEU-01`), Then phòng đó
  không còn trong `GET /api/cong-khai/phong`, chi tiết trả `404` (`VH-03`); mở lại ⇒ hiện lại.
- [ ] Given **mọi phòng vật lý** của một nhóm vô hiệu nhưng phòng đại diện chưa vô hiệu, Then phòng vẫn
  hiện với mọi ô `con_lai = 0` và giao diện ghi “Hết” (`VH-05`).
- [ ] Given khách sạn **vô hiệu một khung giờ** của phòng, Then phòng vẫn hiện, `con_lai` của đúng khung
  giờ đó bằng `0` (“Hết”), các khung giờ khác giữ nguyên; chỉ khi **mọi** khung giờ vô hiệu thì phòng
  mới biến khỏi danh sách (`VH-09`, `VH-11`).
- [ ] Given phòng thuộc `KS0000001` (1 nhận xét phòng 4★, vệ sinh 5★, phục vụ 5★, dịch vụ 0), When mở
  trang chi tiết, Then tóm tắt hiện **4 tiêu chí**: phòng `4.0/5 · 1`, dịch vụ `Chưa có · 0`,
  vệ sinh `5.0/5 · 1`, phục vụ `5.0/5 · 1`; khối “Phòng này” `4.0/5 · 1`; tab
  “Toàn khách sạn (3)” liệt kê **3** nhận xét có nhãn loại, tab “Phòng này (1)” có **1**.
- [ ] Given đổi giữa hai tab, Then danh sách đổi đúng nguồn, mỗi tab giữ trang riêng, không gọi lại API
  của tab kia; tab “Toàn khách sạn” có nhãn loại trên từng nhận xét.
- [ ] Given bấm thẻ **Vệ sinh** trên tóm tắt, Then tự chuyển tab “Toàn khách sạn”, gọi
  `GET /api/cong-khai/khachsan/KS0000001/danh-gia?loai=vesinh` và chỉ hiện **1** nhận xét vệ sinh
  (tổng `1`, không phải 3); thẻ Vệ sinh nổi viền + “Đang xem”, chip “Đang lọc: vệ sinh · Bỏ lọc” hiện.
- [ ] Given bấm lại thẻ đang chọn hoặc “Bỏ lọc”, Then gọi lại **không** kèm `loai`, hiện đủ **3** nhận xét,
  thẻ trở về trạng thái thường.
- [ ] Given bấm thẻ **Dịch vụ** (0 nhận xét), Then thẻ không bấm được (không có `aria-pressed`/`button`),
  không phát sinh request lọc rỗng.
- [ ] Given đang lọc Vệ sinh rồi chuyển tab “Phòng này”, Then bộ lọc được bỏ, tab khách sạn trở lại đủ 4 loại
  khi quay lại; `loai` sai (vd `abc`) trả `422 VALIDATION_ERROR`.
- [ ] Given khách `Luu Van Muoc` đánh giá, Then tên hiện **đầy đủ** `Luu Van Muoc` (không còn
  `Luu V.M.`), không lộ `kh_ma`/email/sđt/mã đơn (`DG-08` chốt 20/12/2026).
- [ ] Given khách sạn chưa có nhận xét (`KS00000002`), Then tóm tắt ghi “Chưa có” và mỗi tab hiện
  “Phòng này chưa có nhận xét nào.” / “Khách sạn chưa có nhận xét nào.” — không bảng trắng, không lỗi.
- [ ] Given 320 / 768 / 1280 / 1920 / 2560px, Then tóm tắt 1→2→4 cột, chip tab xuống dòng, tên khách dài
  `truncate`, không cuộn ngang trang (`scrollWidth = clientWidth`); đổi trang giữ dữ liệu cũ + overlay.
- [ ] Given API đánh giá lỗi, Then hiện thông báo + “Thử lại” tại chỗ, không làm hỏng phần còn lại của
  trang; danh sách đánh giá phân trang phía server, `pageSize` mặc định 20.

## §11. Chênh lệch với code hiện tại

- Chưa có endpoint công khai nào: mọi route phòng hiện đều `verifyToken + requireRole('hotel')`.
- Chưa có layout/route cho khách; `Home.jsx` chỉ là trang chọn vai trò.
- **Tồn theo ô đã có** (chốt 17/12/2026): `GET /api/cong-khai/phong/:phongMa` trả
  `lichGia[].mucGia[].con_lai = tranBanThucTe(trần bảng giá, số phòng mở bán, tổng số phòng vật lý) − ptn_daban`;
  giao diện ghi `còn N` / “Hết” và khoá ô hết. UC này chỉ hiện giá + chọn ô; đặt phòng thật ở
  `UC-KH-DATPHONG-03`.
- **Số phòng mở bán** (chốt 20/12/2026, `VH-05`, `VH-09`): từ khi có trạng thái **Vô hiệu**, trần bán kẹp
  theo **số phòng vật lý đang mở bán của đúng (khung giờ × ngày)** (`soPhongMoBanSql(ngày, kgExpr)`
  trong `phongCongKhaiModel`), không phải tổng phòng vật lý. Tất cả phòng vật lý vô hiệu nhưng phòng
  đại diện chưa vô hiệu ⇒ phòng **vẫn hiện** với `con_lai = 0` (“Hết”), không ẩn và không báo lỗi cấu
  hình oan. Danh sách `GET /api/cong-khai/phong` chỉ loại phòng vô hiệu **toàn bộ** (`VH-03`, `VH-10`).
- **Dữ liệu thử khung giờ**: `KS00000002` chỉ có 1 khung giờ (`KG00000003` “Qua đêm” 18:00–06:00),
  `KS0000001` có 2 (`KG00000001` 08:30–10:30, `KG00000002` 11:00–13:30, tên còn kèm chữ “2T”).
  Để thử bảng nhiều cột, file `backend/db/migrations/008_them_khung_gio_test_ks0000002.sql` thêm 3
  khung giờ (08:00–12:00, 12:00–16:00, 16:00–18:00) + giá mặc định cho `P0000136/137/139/140` —
  **chờ người dùng chạy**, AI không ghi CSDL (`DB-RO-01..07`). Giá đặt ≥ giá thấp nhất hiện có để
  “Giá từ” ở danh sách không đổi; **lưu ý**: từ 15/12/2026 “Giá từ” là **giá khách trả** (đã gồm
  phí sàn — `GIA-01..08`), nên con số hiển thị là `giaKhachTra(giá nhỏ nhất, phí)` chứ không còn
  đúng bằng `gp_giathue` (`P0000136/137` 799.000 → 878.900; `P0000139/140` 500.000 → 550.000 với
  phí 10%).
- **Dữ liệu thử tiện nghi có ảnh**: `backend/db/migrations/009_anh_tien_nghi_test.sql` gán ảnh (dùng
  lại tệp đã có trong `uploads/tiennghi_phong/`, không tạo tệp mới) cho 4 tiện nghi của `P0000140` —
  `TNP016` (mini-bar), `TNP017` (bàn làm việc), `TNP019` (rèm cửa), `TNP015` (ấm siêu tốc) — để một
  phòng có **cả hai tầng** tiện nghi. **Chờ người dùng chạy**, AI không ghi CSDL (`DB-RO-01..07`).
- Chưa có slug cho phòng/khách sạn nên URL dùng mã (`/phong/P0000140`); muốn URL đẹp như localhome phải thêm cột slug (việc riêng).
- Dữ liệu hiện rất mỏng: 6 phòng đủ điều kiện công khai (4 của `KS00000002`, 2 của `KS0000001`),
  0 ảnh khách sạn, `KS00000002` chưa có địa chỉ; `P0000131`/`P0000132` chưa có ảnh phòng
  nên thẻ hiện ảnh giữ chỗ. Đánh giá (20/12/2026): `KS0000001` có 1 nhận xét phòng + 1 vệ sinh +
  1 phục vụ, `KS00000002` **0** nhận xét — dùng cho trạng thái rỗng.
- API đã nhận lọc `tinh` nhưng **giao diện chưa có ô chọn tỉnh**: dữ liệu demo chưa có địa chỉ nên lọc luôn ra rỗng;
  khi khách sạn nhập địa chỉ thì thêm ô chọn (dùng `GET /api/tinh/lookup` công khai).
- Chi tiết phòng trả thêm `khu` + danh sách dịch vụ của khu (`UC-KH-PHONG-02`); danh sách phòng không đổi.
- Chốt 20/12/2026: khối đánh giá cuối trang chi tiết phòng hiện **4 điểm tiêu chí khách sạn + 2 tab**
  bằng hai endpoint công khai sẵn có; tên khách hiện **đầy đủ** (`DG-08` sửa cùng ngày). Không đổi CSDL,
  không thêm thư viện.
- Chốt 20/12/2026 (yêu cầu “bấm tiêu chí để xem đánh giá của tiêu chí đó, tránh rối”): 4 thẻ tiêu chí
  thành **nút lọc**, thêm tham số `loai` cho endpoint công khai khách sạn (lọc + đếm phía server);
  không tạo endpoint mới.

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
- Chốt 15/12/2026: **thẻ phòng ở danh sách có thư viện ảnh** (gộp ảnh phòng + ảnh tiện nghi) nhưng
  **không tự chạy**; rê chuột vào thẻ (hoặc Tab vào chấm) thì chuyển **2 giây/ảnh**, rời chuột thì
  dừng và **về ảnh chính**; bấm ảnh vẫn sang trang chi tiết. API danh sách thêm `anh_list`, không
  đổi endpoint.
- Chốt 15/12/2026: trang chi tiết phòng hiện **toàn bộ ảnh** của từng tiện nghi ở cỡ lớn (API trả
  `anh_list`), không chỉ ảnh chính; gộp tiện nghi bằng `shared/utils/tienNghiCongKhai.js`.
- Chốt 16/12/2026 (yêu cầu “tiện nghi gọn lại”): mỗi tiện nghi **không có ảnh** trước đây chiếm cả dòng
  nên trang dài; nay tách `TienNghiPhongCongKhai` — tiện nghi **có ảnh** giữ thẻ ảnh, tiện nghi **không
  ảnh** gom thành **chip** icon + tên (mô tả trong `title` + `sr-only`), có cả hai loại thì chip nằm dưới
  tiêu đề phụ “Tiện nghi khác (N)”. Không đổi API.
- Chốt 15/12/2026: thư viện ảnh phòng (`PhongGallery`) tự chuyển ảnh **mỗi 4 giây** (chỉ dừng khi tab
  ẩn hoặc người dùng bấm tạm dừng), có nút ◀ ▶, chấm vị trí, dải ảnh nhỏ và bộ đếm `x / n`.
- Chốt 15/12/2026: **mọi ảnh khách nhìn thấy đều đúng tỉ lệ gốc** — ảnh lớn của thư viện và ảnh trong
  khung cố định đổi `object-cover` → `object-contain` (nhỏ hơn/để trống chỗ nhưng không cắt, không méo).
- Chốt 15/12/2026: khung ảnh phải **thẩm mĩ** — khung ngoài `rounded-3xl` viền `outline-variant/70` +
  nền mat chuyển sắc + `shadow-sm`; nền `surface-container-high` (xám đậm) đổi thành
  `surface-container-low`; ảnh dịch vụ đổi `h-32` → `aspect-video` để không bóp ảnh 3:2.
- Chốt 15/12/2026: bảng giá đổi thành **bảng chọn** cho chức năng đặt phòng — khung giờ là **cột**,
  ngày là **hàng**, mỗi ô là nút chọn (giữ giá trong ô để khách thấy, không xoá), chọn **nhiều ô nhiều
  ngày**, có “Tạm tính” và “Bỏ chọn”; ô đã qua và ô chưa có giá bị khoá. Phần chọn dịch vụ (checkbox +
  số lượng) và dòng tạm tính chung nằm ở `UC-KH-DATPHONG-01`; **chưa gọi API đặt phòng**.
- Chốt 15/12/2026: cột khung giờ **tự xếp tăng dần theo giờ nhận phòng** ở cả API
  (`ORDER BY kg_checkin ASC, kg_ma ASC`) và giao diện; thêm khung giờ mới thì chen đúng vị trí, không
  nằm cuối bảng. Cột “Ngày” co theo nội dung để không chiếm nửa bảng.
- Chốt 15/12/2026: khối dịch vụ của khu **gộp xuống dưới bảng giá** thành dạng chọn được (checkbox +
  số lượng, mặc định 1); tiền dịch vụ = đơn giá × số lượng, cộng chung **một** dòng tạm tính với tiền
  phòng — `UC-KH-DATPHONG-01`. Khối chỉ-xem `DichVuTheoKhu` không còn.
- Chốt 16/12/2026 (yêu cầu tách ngày/thứ, bo góc, phân tuần): bảng giá tách **“Ngày”** và **“Thứ”**
  thành hai cột, chèn **dòng phân cách tuần** (thứ hai → chủ nhật), mọi ô chưa chọn dùng **cùng một
  nền**; ô chọn bo tròn 4 góc. Thêm `009_anh_tien_nghi_test.sql` gán ảnh cho 4 tiện nghi của
  `P0000140` để xem cả thẻ ảnh lẫn chip trên cùng phòng (chờ người dùng chạy).
- Chốt 16/12/2026 (yêu cầu “đưa ô giá thành header phụ”): ô “Giá thấp nhất hôm nay” ở cột phải **bỏ**,
  toàn bộ nội dung (giá + ghi chú giá, khách sạn, điện thoại, địa chỉ, bản đồ, ghi chú đặt phòng) lên
  **header phụ** `ThanhGiaLienHe` đầu trang, **ghim dưới thanh menu** khi cuộn; trang còn **một cột**.
  Không đổi API. `CustomerLayout` đo chiều cao header thật → biến CSS `--app-header-h` để khối ghim
  không bị menu (2–3 hàng ở màn hẹp) che.
- Chốt 16/12/2026 (yêu cầu bảng giá có thanh cuộn, ghim khung giờ): bảng giá bỏ `overflow-x-auto`
  (chỉ cuộn ngang) → **khung cuộn riêng** `max-h-[65dvh] overflow-auto`, `role="region"` + `tabIndex=0`;
  **hàng tiêu đề ghim trên** (`sticky top-0`, cột “Ngày” `z-30` để không bị ô tiêu đề khác đè), cột
  “Ngày” ghim trái; dòng phân cách tuần vẫn cuộn theo dữ liệu; không đặt `overscroll-contain` để cuộn
  hết bảng vẫn kéo tiếp được trang trên điện thoại.
- Chốt 16/12/2026 (yêu cầu “ảnh quá to, tên tiện nghi quá nhỏ, thông tin khách sạn dưới tên phòng bị
  thừa, đưa đánh giá lên header phụ”): trang chi tiết đổi sang **2 cột** (7/5, từ `2xl` 6/6) — tên
  phòng **trên** ảnh, cột phải là tiện nghi → dịch vụ → khung giờ, lịch giá full ngang; chip tiện nghi
  12→14px (icon 16→18px), thẻ có ảnh tiêu đề 16px; bỏ 3 dòng khách sạn/đánh giá/địa chỉ dưới tên phòng;
  **đánh giá khách sạn** (`ks_danhgia`) chuyển vào header phụ cạnh tên khách sạn. Không đổi API.
- Chốt 15/12/2026: trang khách **không hiện cột khung giờ mà khách sạn chưa từng đặt giá** cho phòng đó
  (không có dòng `gia_phong` `MẶC ĐỊNH` với `gp_giathue > 0`, xét **bất kỳ ngày**); khung có giá nhưng
  ngoài `soNgay` vẫn hiện cột (ô trong cửa sổ là “Chưa có giá”); không còn khung nào thì hiện thông báo.
  `so_khung_gio` ở thẻ danh sách đếm theo khung có giá. Màn khách sạn/sàn **giữ đủ** khung để còn nhập giá.
- Chốt 20/12/2026: trang chi tiết phòng hiện **điểm 4 tiêu chí của khách sạn** + **toàn bộ nhận xét của
  khách sạn** (tab “Toàn khách sạn”) ngay trên trang phòng, tên khách **đầy đủ**; không làm trang đánh
  giá riêng, không thêm bộ lọc theo tiêu chí (dùng endpoint không tham số).
- Cần chốt sau (không chặn): có hiện `luotxem`/`luotthich` không; có cần trang theo tỉnh (`/tinh/:ma`) không; có thêm slug cho URL không.
