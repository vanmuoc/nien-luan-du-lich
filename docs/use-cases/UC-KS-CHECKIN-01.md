# UC-KS-CHECKIN-01 — Khách sạn nhận phòng thực tế của khách theo từng suất phòng

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-CHECKIN-01` |
| Actor | `khachsan` (role `hotel`) |
| API | `GET /api/le-tan`, `POST /api/dat-phong-ks/:hdksMa/checkin`, `PUT /api/dat-phong-ks/:hdksMa/checkin/:donVi/khach`, `DELETE /api/dat-phong-ks/:hdksMa/checkin/:donVi` |
| Màn hình | `/hotel/le-tan` — nhóm menu **Quản lý kinh doanh**; khối **Nhận phòng** + **Khách lưu trú** trong `/hotel/dat-phong/:hdksMa`; khối nhận phòng trong chi tiết ô của `/hotel/tra-cuu-phong` |
| Quy tắc liên quan | `CI-01..CI-25` (§7.19), `TT-03` (§7.21), `TON-04`, `TON-06`, `TON-08`, `TON-13`, `BE-AUTH-10`, `BE-SQL-04`, `BE-SQL-05`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `E2E-01..07`, `DB-RO-02..07` |
| Trạng thái | `implemented` (đã kiểm đầy đủ trên DB dev 18/12/2026, gồm cả phần **khách lưu trú**; trả phòng tách sang `UC-KS-TRAPHONG-01`) |

## §1. Mục tiêu

Lễ tân mở **một** màn và trả lời được ngay: **phòng vật lý nào thật sự có khách, suất nào khách đã tới với bao nhiêu người và khách là ai, suất nào quá giờ chưa tới** — rồi bấm nhận phòng cho một hay nhiều suất trong cùng một lượt.

Đơn vị nhận phòng là **suất** = `(hoadonkhachsan.hdks_ma, phong_da_dat.pdd_donvi)` = một phòng vật lý giữ nguyên cho mọi ngày/khung giờ của đơn (`TON-04`, `TON-06`). Không nhận phòng theo đầu đơn.

Mỗi khách lưu trú được khai **đủ thông tin lưu trú** ngay khi nhận phòng (họ tên, loại + số giấy tờ, ngày sinh, giới tính, quốc tịch, quê quán, thường trú) và sửa lại được khi suất còn đang ở (`CI-21..CI-24`).

## §2. Tiền điều kiện

- Đăng nhập role `hotel`; `ks_ma` lấy từ token (`getHotelId`), **không** nhận từ client (`BE-AUTH-10`).
- Đã chạy migration `backend/db/migrations/036_checkin_hdks.sql` (DB dev: 18/12/2026), `037_checkout_hdks.sql` (cột `cko_*`, do `UC-KS-TRAPHONG-01` dùng) và `039_checkin_khach.sql` (bảng khách lưu trú — người dùng chạy cùng ngày, đã xác minh bảng/ràng buộc/index). **AI không tự chạy** (`DB-RO-03..05`); môi trường chưa chạy `036`/`039` thì endpoint tương ứng trả lỗi CSDL.
- Đơn đã có dòng `phong_da_dat` (`029_phong_da_dat.sql`). Đơn tạo trước `029` hoặc đơn bị huỷ không có dòng gán ⇒ không nhận phòng được (`409`, `CI-01`).
- Đơn `hoadonkhachsan.hdks_trangthai_tt = 'DA_THANH_TOAN'` và trạng thái **mới nhất** trong `chitiettrangthai_hdks` khác `TTD02`.
- Khách sạn có khung giờ trong `phong_khung_gio` để tính giờ nhận/giờ trả của từng suất.

## §3. Hậu điều kiện

- **Nhận phòng** (`POST`): mỗi suất được chọn có **đúng một** dòng `checkin_hdks (hdks_ma, pdd_donvi, cki_luc = now(), cki_so_khach, cki_ghi_chu, cki_ks_ma)` và **đúng N dòng** `checkin_khach` cho N khách đã khai (`ckk_stt` 1..N theo thứ tự gửi lên), ghi trong **một transaction** — suất/khách nào lỗi thì **không** suất nào được ghi (`CI-11`, `CI-23`). `cki_so_khach` = **số khách đã khai**, server tự đặt (`CI-21`).
- **Sửa khách** (`PUT`): toàn bộ khách cũ của suất bị xoá và ghi lại danh sách mới; `cki_so_khach` cập nhật theo số khách mới, `cki_capnhat = now()` (`CI-24`). Chỉ suất **đang ở** (đã nhận, chưa trả) mới sửa được.
- **Huỷ nhận phòng** (`DELETE`): dòng `checkin_hdks` của đúng suất bị **xoá**, khách của suất bị xoá theo FK `ON DELETE CASCADE` (`CI-23`); suất trở lại trạng thái suy ra từ dữ liệu đơn (`CHO_NHAN` / `QUA_GIO` / `GIU_CHO`).
- Không đổi `hoadonkhachsan`, `chitiettrangthai_hdks`, `phong_da_dat`, `phong_ton_ngay`, `chitiethd_phong`, `chitiethd_dvks`: nhận phòng **không** trừ tồn, **không** hoàn tiền, **không** thêm trạng thái đơn (`CI-07`, `CI-12`). Trả phòng (UC riêng) cũng vậy (`CI-20`).
- Màn khách (`UC-KH-TAIKHOAN-03`, `UC-KH-DATPHONG-03`) **không** thấy dữ liệu nhận phòng **và khách lưu trú**: API khách giữ nguyên payload, `toDonChiTiet(..., { anThongTinNoiBo: true })` không trả `phongVatLy`/`checkin`/khách (`CI-12`, `CI-25`).
- Đơn của khách sạn khác trả `404` như không tồn tại (không lộ mã đơn).

## §4. Dữ liệu vào

### 4.1. `GET /api/le-tan` — danh sách suất phòng của một ngày

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `ngay` | `YYYY-MM-DD` | Không | mặc định **hôm nay**; từ **hôm qua** đến **hôm nay + 30** (`CI_SO_NGAY_TRUOC`, `CI_SO_NGAY_SAU`); sai định dạng/ngoài khoảng ⇒ `422` |
| `kg_ma` | chuỗi | Không | `^[A-Za-z0-9_]{1,10}$`; lọc suất có khung giờ này trong ngày xem |
| `trang_thai` | chuỗi | Không | một trong `DA_TRA`, `DANG_O`, `CHO_NHAN`, `QUA_GIO`, `GIU_CHO`; giá trị khác ⇒ `422` |
| `tre_gio` | `1` | Không | chỉ lấy suất còn đang ở mà đã quá giờ trả (`CI-18`); giá trị lạ ⇒ `422` |
| `q` | chuỗi | Không | ≤ 50 ký tự — tìm theo mã đơn, tên khách, SĐT, số phòng, tên phòng |
| `page` | số | Không | ≥ 1, mặc định 1 |
| `pageSize` | số | Không | 20 (mặc định) / 50 / 100; tối đa 100 (`FE-PAG-04`) |

### 4.2. `POST /api/dat-phong-ks/:hdksMa/checkin` — nhận phòng một hay nhiều suất

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `suat` | mảng | Có | 1..20 phần tử (`CI_SO_SUAT_TOI_DA`); mỗi phần tử `{ donVi, khach[] }`; `donVi` không trùng nhau |
| `suat[].donVi` | số | Có | số nguyên ≥ 1, phải là `pdd_donvi` của **chính đơn** đó |
| `suat[].khach` | mảng | Có | **1..20** khách (`CI_SO_KHACH_TOI_DA`); mỗi phần tử theo bảng 4.3; **không** trùng `soGiayTo` trong cùng suất (`CI-22`) |
| `ghiChu` | chuỗi | Không | ≤ 500 ký tự sau trim; áp cho mọi suất lưu cùng lượt |

`soKhach` **không** còn là trường vào: server đặt `cki_so_khach` = `suat[].khach.length` (`CI-21`). Gửi kèm `soKhach` cũng bị bỏ qua.

Thời điểm nhận **không** gửi từ client: server so **giờ server** với cửa sổ `[nhan_tu, nhan_den)` của từng suất; ngoài cửa sổ ⇒ `409` (E19, `CI-30`).

`hdksMa` trên URL: `^[A-Za-z0-9_]{1,10}$` (`validateHdksMa` đang có).

### 4.3. Một khách lưu trú (`suat[].khach[]`, `PUT .../khach`)

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `hoTen` | chuỗi | Có | ≤ 50 ký tự sau trim (`CI_HOTEN_TOI_DA`) |
| `loaiGiayTo` | chuỗi | Không | `CCCD` (mặc định) \| `HOCHIEU` \| `KHAC` |
| `soGiayTo` | chuỗi | Có | ≤ 20 ký tự; `CCCD` đúng 12 chữ số; `HOCHIEU` 6–12 chữ/số; `KHAC` ≥ 3 ký tự |
| `ngaySinh` | `YYYY-MM-DD` | Có | ngày có thật, **không ở tương lai** |
| `gioiTinh` | chuỗi | Có | `NAM` \| `NU` \| `KHAC` |
| `quocTich` | chuỗi | Không | ≤ 50 ký tự; mặc định `Việt Nam` |
| `queQuan` | chuỗi | Có | ≤ 200 ký tự (nhập tay) |
| `thuongTru` | chuỗi | Có | ≤ 200 ký tự (nhập tay) |

Nhận cả camelCase và snake_case ở biên validator; payload trả về luôn camelCase trong `phongVatLy`… xem §5.

### 4.4. `PUT /api/dat-phong-ks/:hdksMa/checkin/:donVi/khach` — sửa khách của suất đang ở

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `hdksMa` | chuỗi | Có | `^[A-Za-z0-9_]{1,10}$` |
| `donVi` | số | Có | số nguyên ≥ 1, suất của **chính đơn** đó |
| `khach` | mảng | Có | **1..20** khách; cùng ràng buộc §4.3; thay **toàn bộ** khách cũ (`CI-24`) |

### 4.5. `DELETE /api/dat-phong-ks/:hdksMa/checkin/:donVi`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `hdksMa` | chuỗi | Có | `^[A-Za-z0-9_]{1,10}$` |
| `donVi` | số | Có | số nguyên ≥ 1 |

## §5. Dữ liệu ra

### 5.1. `GET /api/le-tan`

`data` = mảng suất của **trang hiện tại**; `meta` = phân trang + ngày + giờ server + khung giờ + tổng quan.

```json
{
  "data": [
    {
      "hdks_ma": "HD00000012",
      "don_vi": 1,
      "phong_ma": "P0000045",
      "phong_so": "AA.104",
      "phong_ten": "Studio Hướng Biển 2 Giường Đơn",
      "phong_succhua": 2,
      "hdks_tenkhach": "Lưu Văn Mược",
      "hdks_sdt": "0912345678",
      "hdks_trangthai_tt": "DA_THANH_TOAN",
      "trang_thai": "DANG_O",
      "co_hom_nay": true,
      "bat_dau": "2026-12-18T06:30:00.000Z",
      "gio_tra": "2026-12-18T08:30:00.000Z",
      "nhan_tu": "2026-12-18T06:30:00.000Z",
      "nhan_den": "2026-12-18T08:30:00.000Z",
      "nhan_duoc": true,
      "ly_do_khoa": null,
      "tre_gio": 0,
      "khung_gio": [
        {
          "kg_ma": "KG00000007",
          "kg_ten": "Sáng 1",
          "ngay": "2026-12-18",
          "gio_vao": "06:30",
          "gio_ra": "08:30",
          "qua_dem": false
        }
      ],
      "checkin": {
        "luc": "2026-12-18T07:02:11.000Z",
        "so_khach": 2,
        "ghi_chu": null,
        "khach_dai_dien": "Nguyễn Văn A",
        "da_khai_khach": true
      },
      "checkout": null,
      "canh_bao": []
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1,
    "ngay": "2026-12-18",
    "gio_server": "2026-12-18T07:15:00.000Z",
    "khung_gio": [
      { "kg_ma": "KG00000007", "kg_ten": "Sáng 1", "gio": "06:30–08:30", "qua_dem": false }
    ],
    "tong_quan": {
      "tong_suat": 1,
      "da_nhan": 1,
      "cho_nhan": 0,
      "qua_gio": 0,
      "giu_cho": 0,
      "da_tra": 0,
      "tre_gio": 0,
      "tong_khach": 2
    }
  }
}
```

Quy ước:

- `trang_thai` ∈ `DA_TRA` (đã trả phòng — ưu tiên cao nhất) | `DANG_O` (đã có dòng nhận phòng, chưa trả) | `GIU_CHO` (chưa thanh toán) | `QUA_GIO` (quá `CI_QUA_GIO_PHUT = 30` phút sau giờ nhận mà chưa nhận phòng) | `CHO_NHAN` (`CI-06`). Tính **trong SQL** bằng giờ server nên lọc/sắp xếp/phân trang cùng một nguồn.
- `checkin = null` khi chưa nhận phòng; ngược lại `{ luc, so_khach, ghi_chu, khach_dai_dien, da_khai_khach }`. **Không** trả số giấy tờ/ngày sinh/địa chỉ ở danh sách (`CI-25`): `khach_dai_dien` = họ tên khách #1, `da_khai_khach = false` với suất nhận trước migration `039`.
- `checkout = null` khi chưa trả phòng; ngược lại `{ luc, ghi_chu }` (`CI-13`, chi tiết `UC-KS-TRAPHONG-01`).
- `khung_gio` là **mọi** khung giờ/ngày của suất trong ngày xem (kể cả khung qua đêm của hôm qua còn trong phòng — `CI-08`), sắp theo `ngay`, `gio_vao`.
- `bat_dau` = mốc sớm nhất trong các khung giờ trên (dùng để xếp hạng + hiện giờ hẹn); `null` khi suất chỉ còn phần qua đêm của hôm qua mà không có khung giờ nào hôm nay.
- `gio_tra` = mốc trả muộn nhất `MAX(pdd_ngay + kg_checkout)`, khung qua đêm cộng 1 ngày; `tre_gio` = số phút đã quá `gio_tra` khi suất còn `DANG_O` (0 khi chưa tới giờ hoặc đã trả) — `CI-18`.
- `nhan_tu` / `nhan_den` = **cửa sổ nhận phòng** của suất (`CI-30`), khoảng nửa mở `[nhan_tu, nhan_den)`, tính trên **mọi dòng** của suất (đơn nhiều đêm lấy mốc đêm đầu → đêm cuối nên không bị khoá sớm ở đêm giữa); suất gói trong một ngày thì trùng `bat_dau`/`gio_tra`. `nhan_duoc` = giờ server đang nằm trong cửa sổ; `ly_do_khoa` ∈ `CHUA_TOI` (chưa tới `nhan_tu`) | `QUA_GIO_RA` (đã bằng/quá `nhan_den`) | `null` (nhận được). Bốn trường **chỉ để khoá nút + nêu lý do**, không đổi `trang_thai` (`CI-06`) nên nhãn/màu trên bảng giữ nguyên.
- `canh_bao` của dòng (chỉ để hiển thị): `QUA_GIO` (quá giờ chưa tới), `TRE_GIO` (quá giờ trả), `VUOT_SUC_CHUA` (`so_khach > phong_succhua`), `[]` khi bình thường.
- `tong_quan` tính trên **toàn bộ** suất sau bộ lọc, không chỉ trang hiện tại; `tong_khach` cộng `checkin.so_khach` của suất đã nhận, kể cả suất đã trả; `da_tra`/`tre_gio` đếm suất đã trả / suất trễ giờ trả.
- Thứ tự: `QUA_GIO` → `CHO_NHAN` → `GIU_CHO` → `DANG_O` → `DA_TRA`, trong nhóm theo `bat_dau` tăng dần rồi `phong_so`, `hdks_ma`, `don_vi`.
- Không trả ảnh, giấy tờ, hay bất kỳ trường nào của khách ngoài `hdks_tenkhach` + `hdks_sdt` + `checkin.khach_dai_dien` (đúng phạm vi `CI-25`).

### 5.2. `POST /api/dat-phong-ks/:hdksMa/checkin`

```json
{
  "data": {
    "hdks_ma": "HD00000012",
    "checkin": [
      {
        "don_vi": 1,
        "so_khach": 2,
        "luc": "2026-12-18T07:02:11.000Z",
        "ghi_chu": "Khách tới muộn",
        "khach": [
          {
            "stt": 1,
            "ho_ten": "Nguyễn Văn A",
            "loai_giay_to": "CCCD",
            "so_giay_to": "079123456789",
            "ngay_sinh": "1990-01-01",
            "gioi_tinh": "NAM",
            "quoc_tich": "Việt Nam",
            "que_quan": "Cần Thơ",
            "thuong_tru": "Ninh Kiều, Cần Thơ"
          }
        ]
      }
    ],
    "canh_bao": [
      { "don_vi": 1, "loai": "QUA_GIO", "so_phut": 12 }
    ]
  },
  "message": "Đã nhận phòng 1 suất"
}
```

- `canh_bao` của lượt: `QUA_GIO` (quá 30 phút sau `kg_checkin` nhưng vẫn trong cửa sổ nhận phòng, kèm `so_phut`), `VUOT_SUC_CHUA` (kèm `so_khach`, `suc_chua`) — tính theo **số khách đã khai**, chỉ cảnh báo, **không** chặn (`CI-09`). `SOM_GIO` **không còn** vì lượt nhận sớm đã bị `409` (`CI-30`).
- `luc` là giờ **server** (`now()`), không nhận từ client (`CI-04`).

### 5.3. `DELETE /api/dat-phong-ks/:hdksMa/checkin/:donVi`

```json
{ "data": { "hdks_ma": "HD00000012", "don_vi": 1, "da_xoa": true }, "message": "Đã huỷ nhận phòng" }
```

Khách lưu trú của suất bị xoá theo FK (`CI-23`); không trả lại danh sách khách đã xoá.

### 5.4. Chi tiết đơn của khách sạn (`GET /api/dat-phong-ks/:hdksMa`)

Thêm **một** khoá `phongVatLy` (chỉ màn khách sạn), mỗi suất kèm `khach`:

```json
{
  "phongVatLy": [
    {
      "don_vi": 1,
      "phong_ma": "P0000045",
      "phong_so": "AA.104",
      "phong_ten": "AA.104",
      "phong_succhua": 2,
      "khung_gio": [
        { "kg_ma": "KG00000007", "kg_ten": "Sáng 1", "ngay": "2026-12-18", "gio_vao": "06:30", "gio_ra": "08:30", "qua_dem": false }
      ],
      "checkin": { "luc": "2026-12-18T07:02:11.000Z", "so_khach": 2, "ghi_chu": null },
      "checkout": null,
      "khach": [
        {
          "stt": 1,
          "ho_ten": "Nguyễn Văn A",
          "loai_giay_to": "CCCD",
          "so_giay_to": "079123456789",
          "ngay_sinh": "1990-01-01",
          "gioi_tinh": "NAM",
          "quoc_tich": "Việt Nam",
          "que_quan": "Cần Thơ",
          "thuong_tru": "Ninh Kiều, Cần Thơ"
        }
      ]
    }
  ]
}
```

`don.checkin` = `null` khi suất chưa nhận phòng; `don.checkout` = `null` khi chưa trả phòng (`UC-KS-TRAPHONG-01`); `khach = []` khi chưa khai/suất nhận trước `039`. API khách **không** có các khoá này (`CI-12`).

### 5.5. Chi tiết ô tra cứu (`GET /api/ton-phong-ks/chi-tiet`)

`don` có thêm `checkin` của **đúng suất** đang xem: `{ luc, so_khach, ghi_chu, khach_dai_dien, da_khai_khach }` hoặc `null`; và `don_vi` để FE hiện “Suất 2”. Ô tra cứu **không** trả danh sách đầy đủ (`CI-25`) — muốn xem/sửa thì mở chi tiết đơn.

`don` còn có **cửa sổ nhận phòng** của suất (`CI-30`, `TON-26`): `nhan_tu` (mốc sớm nhất), `nhan_den` (mốc muộn nhất), `nhan_duoc` (giờ server đang trong cửa sổ), `ly_do_khoa` ∈ `CHUA_TOI` | `QUA_GIO_RA` | `null` — tính trên **mọi khung giờ của suất** (min giờ vào → max giờ trả, khung qua đêm cộng 1 ngày), không phải chỉ khung giờ của ô đang xem. Panel dùng bốn trường này để **khoá nút Nhận phòng** + nêu lý do; `nhan_trang_thai`/`tre_phut` giữ nguyên.

### 5.6. `PUT /api/dat-phong-ks/:hdksMa/checkin/:donVi/khach`

```json
{
  "data": {
    "hdks_ma": "HD00000012",
    "don_vi": 1,
    "so_khach": 3,
    "luc_cap_nhat": "2026-12-18T08:10:02.000Z",
    "khach": [
      {
        "stt": 1,
        "ho_ten": "Nguyễn Văn A",
        "loai_giay_to": "CCCD",
        "so_giay_to": "079123456789",
        "ngay_sinh": "1990-01-01",
        "gioi_tinh": "NAM",
        "quoc_tich": "Việt Nam",
        "que_quan": "Cần Thơ",
        "thuong_tru": "Ninh Kiều, Cần Thơ"
      }
    ]
  },
  "message": "Đã lưu 3 khách của suất 1"
}
```

## §6. Luồng chính

1. Lễ tân mở **Lễ tân** (`/hotel/le-tan`): route lazy + skeleton; ngày mặc định hôm nay, đọc `ngay`, `kg_ma`, `trang_thai`, `q`, `page`, `pageSize` từ URL.
   Cùng bộ hộp thoại + handler này còn dùng ở `/hotel/tra-cuu-phong` (`UC-KS-TRACUU-01`, `TON-22`/`TON-23`): chế độ **Danh sách suất** và khối **Thao tác lễ tân** trong panel chi tiết ô mở nhận/trả ngay tại đó, cùng gọi `GET /api/le-tan` và bốn endpoint ghi bên dưới. **Hai màn chạy song song**, sửa một màn không được đổi giao diện màn kia.
2. FE gọi `GET /api/le-tan`. BE: quét đơn quá hạn (`huyDonQuaHan`, lỗi chỉ `console.warn`) → dựng danh sách suất của ngày (gồm suất qua đêm của hôm qua còn trong phòng) → suy trạng thái bằng giờ server → lọc → đếm + tổng quan → phân trang.
3. FE vẽ thẻ tổng quan (tổng suất, đã nhận, chờ nhận, quá giờ, tổng khách), bộ lọc (ngày, khung giờ, trạng thái, tìm kiếm) và bảng suất: phòng, khách + SĐT, khung giờ, số khách thực tế / sức chứa **kèm tên người đại diện**, trạng thái **kèm hai dòng giờ `Nhận HH:MM` / `Trả HH:MM`**, giờ hẹn. Dòng **đã nhận phòng** bấm được để xem khách lưu trú (`CI-29`).
4. Lễ tân tick các suất **chưa nhận phòng và đang trong cửa sổ nhận phòng** (`CI-30`) rồi bấm **Nhận phòng**: suất ngoài cửa sổ vẫn hiện nút nhưng **xám, bấm không được**, kèm câu lý do ngay dưới nút (“Chưa tới giờ nhận phòng (từ …)” / “Đã quá giờ trả phòng (…)”) — không bị ẩn hay rơi sang nhánh “Chờ thanh toán”. Hộp thoại nổi giữa vùng nội dung; mỗi suất một danh sách **biểu mẫu khách** (mặc định 1 biểu mẫu trống), nút **Thêm khách** tới `MIN(sức chứa phòng, 20)` — đủ sức chứa thì nút tắt, nhãn `(tối đa N)` (`CI-26`) — mỗi khách một nút **Xoá** (giữ tối thiểu 1); ô **ghi chú** dùng chung; dịch vụ của đơn hiện **chỉ đọc** (không sửa được ở đây). Đầu mỗi suất hiện **cửa sổ nhận phòng**; nếu vì dữ liệu đã cũ mà có suất ra ngoài cửa sổ thì hộp thoại liệt kê suất đó + lý do và **tắt nút Xác nhận**. Panel chi tiết ô ở `/hotel/tra-cuu-phong` hiện cùng cửa sổ và khoá nút **Nhận phòng** theo đúng bốn trường `nhan_tu`/`nhan_den`/`nhan_duoc`/`ly_do_khoa`.
5. Bấm **Xác nhận** → FE kiểm nhanh trường bắt buộc (báo ngay khách nào còn thiếu) **và lỗi định dạng** (CCCD 12 chữ số, hộ chiếu 6–12 chữ/số, giấy tờ khác ≥ 3 ký tự, ngày sinh không ở tương lai — `CI-27`: viền đỏ + câu báo dưới ô, không gửi request), kiểm lại cửa sổ nhận phòng của từng suất (**ra ngoài cửa sổ trong lúc hộp thoại mở ⇒ không gửi**, báo lý do) rồi mỗi **đơn** trong số suất đã chọn gửi **một** `POST /api/dat-phong-ks/:hdksMa/checkin` (`CI-11`: cùng transaction, một suất/khách lỗi thì cả đơn không ghi; ngoài cửa sổ ⇒ `409` — `CI-30`, server là nơi chặn cuối). Chọn suất của nhiều đơn thì FE gửi lần lượt từng đơn và báo lỗi riêng từng đơn; đơn nào `422` thì hiện đủ `errors[]` kèm vị trí (`Suất 1 · khách 2: …` — `CI-28`), không chỉ “Dữ liệu không hợp lệ”. Thành công: đóng hộp thoại, tải lại danh sách, hiện cảnh báo (nếu có) bằng dải thông báo nhỏ trên bảng. Hộp thoại đóng **ngay** khi đơn cuối cùng ghi xong (hiệu ứng mờ 200ms; tiêu đề giữ nguyên số suất tới khi mờ hết) và toast `Đã nhận phòng N suất` — có đơn lỗi thì `Đã nhận N suất, M đơn lỗi`.
6. Suất đã nhận phòng hiện `Đang ở · 2 khách · Nguyễn Văn A · 07:02` + nút **Huỷ nhận phòng** (hỏi lại, nói rõ khách đã khai sẽ mất) → `DELETE /api/dat-phong-ks/:hdksMa/checkin/:donVi`.
7. Đổi ngày/bộ lọc/trang: ghi lên URL, về trang 1 khi đổi ngày hoặc bộ lọc; bỏ qua response cũ (cờ `ignore`) để trang nhanh không ghi đè số mới (`FE-PAG-11`).
8. Trang tự làm mới **20 giây** khi tab đang hiện (`useLamMoiTongDong`… `useLamMoiTuDong`), dừng khi tab ẩn; có nút **Cập nhật ngay** + nhãn giờ cập nhật; mất mạng khi tự làm mới thì **giữ số cũ** + nhãn “Mất kết nối, đang thử lại”.
9. Chi tiết đơn (`/hotel/dat-phong/:hdksMa`) có khối **Phòng vật lý & nhận phòng** + khối **Khách lưu trú** đọc từ `phongVatLy`; chi tiết ô tra cứu có thêm dòng `Nhận phòng` + `Khách lưu trú` (tên đại diện).
10. Suất **đang ở** trong chi tiết đơn có nút **Sửa khách**: mở hộp thoại nạp khách đã khai (chưa khai thì một biểu mẫu trống), thêm/xoá/sửa rồi **Lưu khách** → `PUT .../checkin/:donVi/khach`; lưu xong tải lại đơn, thấy số khách mới. Hộp thoại này cũng dừng **Thêm khách** ở sức chứa phòng (`CI-26`), báo đỏ tại ô khi sai định dạng (`CI-27`) và hiện đủ `errors[]` khi `422` (`CI-28`). Suất đã trả phòng không hiện nút (phải huỷ trả trước — `CI-19`).
11. Bấm vào một dòng **đã nhận phòng** trên bảng lễ tân (bất kỳ chỗ nào trừ ô tick, SĐT và cột **Thao tác**) mở hộp thoại **Khách lưu trú của suất** (`CI-29`): giờ nhận thực tế, giờ trả (thực tế hoặc dự kiến), giờ hẹn, số khách/sức chứa, ghi chú nhận/trả ở đầu; mỗi khách một thẻ đủ 8 trường. FE tải `GET /api/dat-phong-ks/:hdksMa` khi mở rồi lấy đúng `phongVatLy` của suất — đang tải thì khung xương, lỗi thì nút **Thử lại**, suất chưa khai khách thì “Chưa khai báo khách”. Dòng **chưa nhận phòng** không bấm được; dòng bấm được bằng `Tab` + `Enter`/`Space`.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Ngày không có suất nào | Trạng thái rỗng “Không có suất phòng nào trong ngày này” + nút **Về hôm nay** |
| A2 | Bộ lọc không khớp | Rỗng + “Không có suất phù hợp bộ lọc” + nút **Xoá bộ lọc** |
| A3 | Suất chưa thanh toán còn hạn | **Không** có trong danh sách lễ tân: đơn tạm `CHUA_THANH_TOAN` bị ẩn hoàn toàn (`TT-03`), và bị xoá khi khách đóng hộp thoại QR hoặc hết 2 phút. Trạng thái suất `GIU_CHO` (`CI-06`) chỉ còn dùng cho dữ liệu cũ |
| A4 | Phiên giữ chỗ quá **2 phút** (hoặc khách đóng hộp thoại) | Đơn tạm bị xoá, dòng gán bị xoá ⇒ suất không bao giờ xuất hiện ở lễ tân (`TT-04`, `TT-05`) |
| A5 | Khách tới **trước** giờ nhận phòng | **Không** nhận phòng được: `409` “Suất N của đơn …: chưa tới giờ nhận phòng (từ HH:MM DD/MM/YYYY)” (`CI-30`). Giao diện khoá nút + nêu lý do trước khi bấm; cửa sổ tính trên **mọi khung giờ của suất** nên suất nhiều khung cách quãng (Sáng 1 + Sáng 2) vẫn nhận được trong khoảng giữa. Phòng bị đơn khác chiếm chồng giờ thì vẫn `409` (`CI-05`) |
| A6 | Quá 30 phút chưa tới | `QUA_GIO` + nhãn “Quá giờ chưa tới”; **không** tự huỷ, **không** nhả tồn; vẫn nhận phòng được **miễn còn trong cửa sổ nhận phòng** (`CI-30`) |
| A7 | Suất đã nhận phòng | Nút **Nhận phòng** tắt cho suất đó; bấm lại qua API ⇒ `409` |
| A8 | Tổng khách đã khai > `phong_succhua` | Giao diện **không** cho thêm khách quá sức chứa (`CI-26`); dữ liệu gửi ngoài giao diện vẫn lưu được + trả `VUOT_SUC_CHUA` + dòng cảnh báo trên bảng (`CI-09`) |
| A9 | Đơn không có `phong_da_dat` (dữ liệu trước `029`) | `409`, message hướng dẫn nhận phòng theo đơn/liên hệ kỹ thuật; **không** tự sinh dòng gán |
| A10 | Suất qua đêm hôm qua, chưa tới 06:00 | Vẫn nằm trong danh sách **hôm nay** (`CI-08`); qua giờ trả mà **chưa** trả phòng thì cũng biến khỏi danh sách hôm sau, còn **đã** trả phòng thì hết `DANG_O` (`DA_TRA`) |
| A11 | Hai lễ tân bấm nhận cùng một suất | `FOR UPDATE` trên đơn + PK `(hdks_ma, pdd_donvi)` ⇒ người sau nhận `409` |
| A12 | Huỷ nhận phòng nhầm rồi tải lại | Suất về `CHO_NHAN`/`QUA_GIO`; khách + ghi chú cũ **mất hẳn** (không lưu lịch sử, khách xoá theo FK). Suất **đã trả phòng** thì phải huỷ trả trước, nếu không ⇒ `409` (`CI-19`) |
| A13 | Tab ẩn 60 giây | Không phát request tự làm mới; hiện lại làm mới **một** lần |
| A14 | Mở đồng thời 2 tab | Hai tab tự làm mới độc lập; request ghi vẫn tuần tự theo transaction |
| A15 | Khách còn thiếu trường bắt buộc / sai định dạng | FE báo ngay trong hộp thoại (“Suất 1 · khách 2: thiếu ngày sinh”, “Suất 1 · khách 1: CCCD phải gồm đúng 12 chữ số” — `CI-27`); nếu vẫn gửi ⇒ `422` kèm `errors[].field`, FE dịch thành “Suất 1 · khách 1: …” (`CI-28`) |
| A16 | Hai khách cùng số giấy tờ trong một suất | `422` (UNIQUE + validator); sửa số rồi lưu lại |
| A17 | Sửa khách khi suất **đã trả phòng** | `409` “Suất 1 đã trả phòng, huỷ trả phòng trước khi sửa khách”; FE ẩn nút **Sửa khách** |
| A18 | Suất nhận trước migration `039` (không có khách) | Bảng ghi “Chưa khai báo khách”; mở **Sửa khách** để khai bổ sung (`CI-25`) |
| A19 | Gửi `khach[]` rỗng khi sửa | `422` — mỗi suất phải còn ít nhất một khách; muốn bỏ khách thì huỷ nhận phòng |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/hết hạn token | `Vui lòng đăng nhập` |
| E2 | 403 | `FORBIDDEN` | Role khác `hotel` | `Bạn không có quyền thực hiện` |
| E3 | 422 | `VALIDATION_ERROR` | `ngay` sai định dạng/ngoài khoảng; `trang_thai` lạ; `q` > 50; `pageSize` > 100 | `Dữ liệu không hợp lệ` |
| E4 | 422 | `VALIDATION_ERROR` | `suat` rỗng/quá 20 phần tử/trùng `donVi`; `king`… `ghiChu` > 500 | `Dữ liệu không hợp lệ` |
| E5 | 422 | `VALIDATION_ERROR` | `donVi` không thuộc đơn | `Suất phòng không thuộc đơn này` |
| E6 | 404 | `NOT_FOUND` | Mã đơn không tồn tại hoặc của khách sạn khác | `Không tìm thấy đơn` |
| E7 | 404 | `NOT_FOUND` | Huỷ nhận phòng của suất chưa nhận | `Suất phòng chưa nhận phòng` |
| E8 | 409 | `CONFLICT` | Đơn chưa thanh toán | `Đơn chưa thanh toán nên chưa nhận phòng được` |
| E9 | 409 | `CONFLICT` | Đơn đã huỷ | `Đơn đã huỷ, không nhận phòng được` |
| E10 | 409 | `CONFLICT` | Đơn đã hoàn tiền (`HOAN_TIEN`) | `Đơn đã hoàn tiền, không nhận phòng được` |
| E11 | 409 | `CONFLICT` | Đơn không có dòng `phong_da_dat` | `Đơn chưa được gán phòng vật lý, không nhận phòng được` |
| E12 | 409 | `CONFLICT` | Suất đã nhận phòng | `Suất 1 của đơn HD00000012 đã nhận phòng` |
| E13 | 409 | `CONFLICT` | Phòng vật lý đang bị đơn khác chiếm giờ chồng lấn | `Phòng AA.104 đang có đơn HD00000013 dùng lúc 06:30–08:30` |
| E14 | 500 | `INTERNAL_ERROR` | Lỗi DB (kể cả chưa chạy migration `036`/`039`) | `Đã có lỗi xảy ra, vui lòng thử lại` (chi tiết chỉ ghi log) |
| E15 | 422 | `VALIDATION_ERROR` | Khách thiếu trường bắt buộc, sai định dạng giấy tờ/ngày sinh/giới tính, quá 20 khách/suất, trùng số giấy tờ trong suất | `Dữ liệu không hợp lệ` |
| E16 | 409 | `CONFLICT` | Sửa khách của suất chưa nhận phòng | `Suất 1 chưa nhận phòng nên chưa sửa khách được` |
| E17 | 409 | `CONFLICT` | Sửa khách của suất đã trả phòng | `Suất 1 đã trả phòng, huỷ trả phòng trước khi sửa khách` |
| E18 | 409 | `CONFLICT` | Sửa khách của đơn đã huỷ / đã hoàn tiền | `Đơn đã huỷ, không sửa khách được` / `Đơn đã hoàn tiền, không sửa khách được` |
| E19 | 409 | `CONFLICT` | Nhận phòng **ngoài cửa sổ** của suất (`CI-30`): sớm hơn `nhan_tu` hoặc đã bằng/quá `nhan_den` | `Suất 1 của đơn HD00000012: chưa tới giờ nhận phòng (từ 06:30 19/12/2026)` / `Suất 1 của đơn HD00000012: đã quá giờ trả phòng (11:00 19/12/2026), không nhận phòng được` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Migration | `backend/db/migrations/036_checkin_hdks.sql`, `037_checkout_hdks.sql`, `039_checkin_khach.sql` (+ `.down.sql`; cả ba **đã chạy** trên DB dev 18/12/2026 — AI chỉ đưa file, người dùng tự chạy DDL) |
| Hằng số | `backend/src/shared/constants/checkin.js` — `CI_QUA_GIO_PHUT`, `CI_SO_KHACH_TOI_DA`, `CI_SO_SUAT_TOI_DA`, `CI_SO_NGAY_TRUOC/SAU`, `CI_HOTEN_TOI_DA`, `CI_GIAYTO_TOI_DA`, `CI_QUOCTICH_TOI_DA`, `CI_DIACHI_TOI_DA`, `LOAI_GIAY_TO`, `GIOI_TINH`, `TRANG_THAI_SUAT`, `CANH_BAO_SUAT` |
| Hàm thuần | `backend/src/shared/utils/checkin.js` — `mocKhungGio`, `chongNhau`, `canhBaoThoiGian`, `trangThaiCuaSo`, `cuaSoNhanPhong`, `moTaMoc`, `toKhachItem`, `gomPhongVatLy` |
| Model (mới) | `backend/src/models/khachsan/checkinKSModel.js` — `getSuatPage`, `countSuat`, `getTongQuan`, `khoaDon`, `getSuatCuaDon`, `getCheckinCuaDon`, `getKhachCuaDon`, `getCheckinCuaSuat`, `getSuatTrungPhong`, `insertNhieu`, `insertKhach`, `xoaKhachCuaSuat`, `thayKhach`, `xoaCheckin` |
| Service (mới) | `backend/src/services/khachsan/checkinKSService.js` — `getPage`, `checkin`, `suaKhach`, `huyCheckin` |
| Validator (mới) | `backend/src/validators/khachsan/checkinKSValidator.js` — `validateLeTanQuery`, `validateCheckinBody`, `validateKhachBody`, `validateDonViParam`, `docDsKhach` |
| Controller (mới) | `backend/src/controllers/khachsan/checkinKSController.js` — `getPage`, `checkin`, `suaKhach`, `huyCheckin` |
| Route (mới) | `backend/src/routes/khachsan/leTanRoutes.js` (mount `/api/le-tan`); `datPhongKSRoutes.js` thêm `POST /:hdksMa/checkin`, `PUT /:hdksMa/checkin/:donVi/khach`, `DELETE /:hdksMa/checkin/:donVi`, mount trong `backend/server.js` |
| Model (sửa) | `backend/src/models/khachhang/datPhongModel.js` — `getChiTietDayDu` đọc thêm suất + `checkin_hdks` + `getKhachCuaDon` |
| Shared (sửa) | `backend/src/shared/utils/donDatPhong.js` — `toDonChiTiet` trả `phongVatLy` (kèm `khach`) khi `anThongTinNoiBo = false` |
| Model (sửa) | `backend/src/models/khachsan/checkinKSModel.js` — `CTE_SUAT` trả thêm `nhan_tu`/`nhan_den` (correlated min/max trên **mọi** dòng của suất) để suy `nhan_duoc`/`ly_do_khoa` (`CI-30`) |
| Model (sửa) | `backend/src/models/khachsan/tonPhongKSModel.js` — `getDonCuaO` trả `pdd_donvi` + `checkin` + tên đại diện/số khách + `nhan_tu`/`nhan_den` (LATERAL min/max trên mọi khung giờ của suất) |
| Service (sửa) | `backend/src/services/khachsan/tonPhongKSService.js` — `getChiTietO` trả `don.checkin` (kèm `khach_dai_dien`, `da_khai_khach`) + `nhan_tu`/`nhan_den`/`nhan_duoc`/`ly_do_khoa` (`CI-30`, `TON-26`) |
| FE Service (mới) | `frontend/src/services/khachsan/checkinService.js` — `getPage`, `checkin`, `thayKhach`, `huyCheckin` |
| FE Hook (mới) | `frontend/src/hooks/useLeTan.js` (phân trang URL + tự làm mới 20 giây), `frontend/src/hooks/useSuaKhach.js` (biểu mẫu sửa khách + gọi `thayKhach`), `frontend/src/hooks/useKhachSuat.js` (nạp khách của suất cho hộp thoại `CI-29`) |
| FE Hàm thuần (mới) | `frontend/src/utils/leTan.js` — nhãn/màu trạng thái, `dsKhungGioSuat`, `gomTheoDon`, mô tả cảnh báo, `taoKhachTrong`, `khachTuDuLieu`, `khachGuiLen`, `truongKhachThieu`, `moTaKhachSuat`, `soKhachToiDaSuat` (`CI-26`), `loiDinhDangKhach` (`CI-27`), `moTaLoiCheckin`/`moTaLoiKhach` (`CI-28`) |
| FE Page (mới) | `frontend/src/pages/hotel/LeTan.jsx`, `frontend/src/pages/hotel/ChiTietDatPhong.jsx` (nối hook sửa khách) |
| FE Component (mới) | `frontend/src/components/letan/BangSuatPhong.jsx` (hai dòng giờ + dòng bấm được), `HopThoaiCheckin.jsx`, `HopThoaiKhachSuat.jsx` (hộp thoại khách lưu trú của suất — `CI-29`), `FormKhach.jsx`; `frontend/src/components/datphong/HopThoaiSuaKhach.jsx`; dùng lại `CenterModal`, `Pagination`, `useConfirm`, `ToastNotification` |
| FE sửa | `frontend/src/components/datphong/ChiTietDon.jsx` (khối phòng vật lý + khối khách lưu trú + nút **Sửa khách**), `frontend/src/components/hotel/tracuuphong/PanelChiTietO.jsx` (dòng nhận phòng + khách lưu trú + khối **Thao tác lễ tân**) |
| FE dùng lại (tra cứu) | `frontend/src/pages/hotel/TraCuuPhong.jsx` nối đúng `HopThoaiCheckin`/`HopThoaiTraPhong`/`HopThoaiKhachSuat` + `useKhachSuat` + `useConfirm`; `frontend/src/components/hotel/tracuuphong/CheDoDanhSach.jsx` (8 thẻ tổng quan + bảng suất + tick hàng loạt); `frontend/src/hooks/useNghiepVuSuat.js` (`timSuat` gọi `GET /api/le-tan?q=<hdks_ma>&ngay=<ngày>` rồi khớp `don_vi`); `frontend/src/hooks/useLeTan.js` thêm `{ prefix }` để dùng khoá `s_*` (`TON-22`) |
| FE Route + menu | `frontend/src/routes/HotelRoutes.jsx` (`<Route path="le-tan">`), `frontend/src/pages/hotel/Dashboard.jsx` (`HOTEL_MENU` → **Quản lý kinh doanh**) |
| Test | `backend/src/validators/khachsan/checkinKSValidator.test.js`, `backend/src/shared/utils/checkin.test.js` (`node:test`) |

## §10. Tiêu chí nghiệm thu

- [ ] Bảng `checkin_hdks` tồn tại sau migration `036`: PK `(hdks_ma, pdd_donvi)`, 2 FK (`hoadonkhachsan` CASCADE, `khachsan` SET NULL), 2 CHECK, 1 index cho `cki_ks_ma`.
- [ ] Bảng `checkin_khach` tồn tại sau migration `039`: PK `(hdks_ma, pdd_donvi, ckk_stt)`, 3 CHECK, UNIQUE `(hdks_ma, pdd_donvi, ckk_sogiayto)`, FK composite CASCADE, index `idx_checkin_khach_sogiayto`.
- [ ] Given đơn `DA_THANH_TOAN` của `KS00000002` có 2 suất, When nhận phòng suất 1 với 2 khách (đủ 8 trường), Then có đúng 1 dòng `checkin_hdks` (`cki_so_khach = 2`) + 2 dòng `checkin_khach` (`ckk_stt = 1,2`), suất 2 vẫn `CHO_NHAN`.
- [ ] Given suất đã nhận phòng, When `POST` lại cùng `donVi`, Then `409` và **không** thêm dòng `checkin_hdks`/`checkin_khach` nào.
- [ ] Given một suất gửi 2 khách mà khách thứ 2 thiếu `ngaySinh`, Then `422` và **không** suất nào/khách nào được ghi (rollback).
- [ ] Given khai 3 khách với phòng sức chứa 2, Then lưu thành công + cảnh báo `VUOT_SUC_CHUA` (3/2).
- [ ] Given khách tới sớm 25 phút so với `nhan_tu`, Then `409` (E19) và **không** ghi dòng `checkin_hdks`/`checkin_khach` nào; đúng giờ `nhan_tu` hoặc trong khoảng thì `200`.
- [ ] Given suất Sáng 1 (06:30–08:30) + Sáng 2 (09:00–11:00) cùng ngày, When nhận lúc 08:45, Then `200` (cửa sổ là min…max của **suất**, không phải của khung đang xem); lúc 06:29 ⇒ `409` “chưa tới giờ nhận phòng”; lúc 11:00 ⇒ `409` “đã quá giờ trả phòng”.
- [ ] Given suất qua đêm 18:00–06:00 ngày 19, When nhận lúc 05:00 ngày 20, Then `200`; lúc 06:00 ngày 20 ⇒ `409`.
- [ ] Given `GET /api/le-tan` và `GET /api/ton-phong-ks/chi-tiet`, Then có `nhan_tu`, `nhan_den`, `nhan_duoc`, `ly_do_khoa` đúng cửa sổ; `trang_thai`/`nhan_trang_thai` **không** đổi so với trước.
- [ ] Given suất ngoài cửa sổ, When xem `/hotel/le-tan`, chế độ **Danh sách suất** và panel chi tiết ô ở `/hotel/tra-cuu-phong`, Then nút **Nhận phòng** xám + câu lý do; hộp thoại nhận phòng liệt kê suất bị khoá và tắt **Xác nhận**; gọi thẳng API vẫn `409` (server chặn cuối).
- [ ] Given quá 30 phút sau `kg_checkin` chưa nhận, Then dòng có `trang_thai = QUA_GIO` và `canh_bao` chứa `QUA_GIO`; đơn **không** đổi trạng thái, `phong_ton_ngay` **không** đổi.
- [ ] Given suất qua đêm hôm qua đã nhận phòng, When xem danh sách **hôm nay** lúc 05:00, Then suất đó vẫn xuất hiện; sau 06:00 thì không còn.
- [ ] Given phòng vật lý đang bị đơn khác chiếm giờ chồng lấn, Then `409` (E13); chạm mép (08:30 = 08:30) **không** bị chặn.
- [ ] Given huỷ nhận phòng, Then dòng `checkin_hdks` **và** mọi dòng `checkin_khach` của suất bị xoá; suất về `CHO_NHAN`/`QUA_GIO`; huỷ lần hai ⇒ `404`.
- [ ] Given suất đang ở có 2 khách, When `PUT .../khach` với 3 khách hợp lệ, Then `checkin_hdks.cki_so_khach = 3`, đúng 3 dòng `checkin_khach` (thứ tự mới), `cki_capnhat` đổi.
- [ ] Given `PUT .../khach` với 2 khách trùng số giấy tờ, Then `422`, danh sách cũ **giữ nguyên**.
- [ ] Given `PUT .../khach` của suất chưa nhận / đã trả phòng, Then `409` (E16/E17).
- [ ] Given `GET /api/le-tan`, Then `checkin` chỉ có `so_khach`, `khach_dai_dien`, `da_khai_khach` — **không** có số giấy tờ/ngày sinh/địa chỉ.
- [ ] Given đơn của khách sạn khác, Then `404` cho `GET` chi tiết, `POST`, `PUT .../khach` và `DELETE`.
- [ ] Given `GET /api/auth/customer/orders/:hdksMa`, Then payload **không** có `phongVatLy`, `checkin`, và **không** có bất kỳ trường khách lưu trú nào.
- [ ] Given `GET /api/le-tan?trang_thai=QUA_GIO`, Then chỉ trả suất quá giờ; `meta.tong_quan` tính trên tập đã lọc, còn `meta.total` khớp số suất của trang.
- [ ] Given `pageSize=100` và 101 suất, Then `totalPages = 2`, trang 2 có 1 dòng (phân trang **phía server**).
- [ ] Given phòng sức chứa 2, When mở hộp thoại nhận phòng và khai 2 khách, Then nút **Thêm khách** tắt + nhãn `(tối đa 2)`; bấm lại (kể cả qua bàn phím) **không** thêm biểu mẫu thứ 3.
- [ ] Given nhập CCCD 10 chữ số / hộ chiếu 4 ký tự / ngày sinh ở tương lai, When bấm **Xác nhận**, Then ô đó viền đỏ + câu báo dưới ô, **không** có request nào được gửi; sửa đúng thì lỗi biến mất.
- [ ] Given server trả `422` với `errors[].field = "suat[0].khach[0].soGiayTo"`, Then hộp thoại hiện `Suất 1 · khách 1: CCCD phải gồm đúng 12 chữ số` (không chỉ “Dữ liệu không hợp lệ”); nhánh `PUT .../khach` hiện `Khách 1: …`.
- [ ] Given suất đã nhận phòng lúc 14:58 và chưa trả, Then dòng hiện `Nhận 14:58` + `Trả 15:30 (dự kiến)`; sau khi trả lúc 15:20 thì thành `Trả 15:20`; dòng chưa nhận phòng **không** hiện hai dòng giờ này.
- [ ] Given bấm vào dòng đã nhận phòng, Then mở hộp thoại **Khách phòng …** nạp đúng `phongVatLy[].khach` của suất (đủ 8 trường), kèm giờ nhận, giờ trả, giờ hẹn, ghi chú; ô tick / SĐT / nút **Trả phòng** **không** mở hộp thoại; dòng chưa nhận phòng **không** bấm được và không có `tabIndex`.
- [ ] Given mở `/hotel/tra-cuu-phong`, chế độ **Danh sách suất**, Then bảng suất, 8 thẻ tổng quan và các nút Nhận/Trả/Huỷ hoạt động **đúng như màn lễ tân** (cùng component, cùng API); bộ lọc ghi khoá `s_*` nên không đổi `page` của lưới.
- [ ] Given bấm **Nhận phòng** trong panel chi tiết ô `DA_BAN`, Then FE gọi `GET /api/le-tan?q=<hdks_ma>&ngay=<ngày>` để lấy suất khớp `don_vi` rồi mở hộp thoại nhận phòng; ngoài cửa sổ `ngay` của validator lễ tân (−1..+30) thì báo lỗi rõ, **không** mở hộp thoại rỗng.
- [ ] Màn `/hotel/le-tan` dùng được 320→3440px, không cuộn ngang; route lazy + skeleton; hộp thoại nhận phòng và hộp thoại sửa khách nổi giữa vùng nội dung, cao theo nội dung, trần 80dvh.
- [ ] `npm test` (backend) và `npm run build` (frontend) qua; eslint các file FE đã sửa exit 0.
- [ ] Dữ liệu kiểm thử (đơn + `checkin_hdks` + `checkin_khach`) dọn sạch sau khi kiểm (`DB-RO-02`, `DB-RO-07`).

## §11. Chênh lệch với code hiện tại

- Đã có: nhận/trả phòng theo suất (`036`, `037`), màn lễ tân, chi tiết đơn của khách sạn.
- **Mới trong lần này**: bảng `checkin_khach` (`039`), khai N khách mỗi suất lúc nhận phòng, endpoint `PUT .../khach` sửa khách khi đang ở, khối **Khách lưu trú** ở chi tiết đơn, tên người đại diện trên bảng lễ tân và ô tra cứu.
- Bỏ trường `soKhach` khỏi payload `POST .../checkin`: số khách suy ra từ danh sách khách đã khai (`CI-21`).
- Chưa làm (giai đoạn sau): đánh dấu “khách không đến”, nhả tồn/hoàn tiền, báo cáo công suất và no-show, ảnh giấy tờ, xuất danh sách khách cho công an, đối chiếu CSDL dân cư.
- Mọi dữ liệu kiểm thử phải dọn sau khi kiểm (`DB-RO-02`, `DB-RO-07`).
- Chốt 18/12/2026 (`TT-03`): danh sách lễ tân **chỉ** lấy suất của đơn đã thanh toán; đơn tạm `CHUA_THANH_TOAN` không hiện (và bị xoá sau 2 phút), nên trạng thái suất `GIU_CHO` chỉ còn là nhánh dự phòng cho dữ liệu cũ.
- Bổ sung 18/12/2026 (theo ảnh chụp người dùng): dòng suất hiện rõ **hai dòng giờ** `Nhận 14:59` / `Trả 06:00 (dự kiến)` — đã trả thì `Trả 14:59` — và **bấm cả dòng** mở hộp thoại khách của phòng (`CI-29`). Đã kiểm trên Chromium với đơn `HD00000001` (phòng AA.301, sức chứa 2, 1 khách): hộp thoại `Khách phòng AA.301` nạp đúng khách (CCCD `093205004390`, Hậu Giang, thường trú `TK1`) kèm `Nhận 18/12/2026 14:59`, `Trả 06:00 (dự kiến)`; bấm ô tick và nút **Trả phòng** **không** mở hộp thoại khách; `Tab` + `Enter` trên dòng mở được, `Space` trên ô tick không mở; dòng chưa nhận phòng không có `tabIndex`/`title`, bấm không mở; `Esc` đóng. Đo 320 / 375 / 768 / 2560 / 3440px khi hộp thoại đang mở: cuộn ngang trang 0, hộp thoại 293 / 344 / 601 / 704 / 704px (trần `44rem`), 0 phần tử tràn ngang, bảng vẫn cuộn trong khung `overflow-x-auto`. Không đổi API/CSDL; dữ liệu kiểm thử được khôi phục đúng từng cột (`cki_luc`, `cko_luc`, `ckk_*`) sau khi kiểm.
- Kiểm API 18/12/2026 (sau khi chạy `039`) phát hiện `PUT .../checkin/:donVi/khach` với `donVi` **không thuộc đơn** trả `409` (“Suất 9 chưa nhận phòng…”) thay vì `422` E5 như hợp đồng §8. Đã sửa `checkinKSService.suaKhach`: kiểm `donVi` thuộc đơn trước (`getSuatCuaDon`), không thuộc ⇒ `422 VALIDATION_ERROR` `Suất phòng không thuộc đơn này` (field `donVi`); suất thuộc đơn nhưng chưa nhận phòng vẫn là `409` E16. Kiểm lại: `donVi 9` ⇒ `422`, `donVi` chưa nhận ⇒ `409`, `donVi` đang ở ⇒ `200`.
- Kiểm UI 18/12/2026 (Chromium, đăng nhập `KS00000002`): hộp thoại **Nhận phòng** mở đúng suất đang chọn, chặn khai thiếu (`Suất 1 · khách 1: thiếu họ tên, số giấy tờ, ngày sinh, quê quán, thường trú`) mà **không** gửi `POST`; khai đủ rồi xác nhận thì ghi thật (giữ đúng tiếng Việt) và **hộp thoại tự đóng** kèm toast `Đã nhận phòng 1 suất`, lưới lễ tân nhảy ngay `Đang ở 1`. Bản đầu xoá ảnh chụp suất cùng lúc đóng nên trong 200ms fade-out tiêu đề nhảy về “0 suất · 0 khách”; đã sửa `pages/hotel/LeTan.jsx`: giữ ảnh chụp tới lần mở sau (chỉ `onClose` mới xoá) và chặn `submit` khi hộp thoại đã đóng.
- Kiểm responsive cùng ngày bằng iframe đúng bề rộng: `/hotel/le-tan`, `/hotel/dat-phong/:hdksMa`, `/hotel/chuyen-tien-tre` ở **320 / 375 / 768 / 1024 / 1920 / 2560 / 3440px** — `documentElement.scrollWidth = clientWidth` (không cuộn ngang) ở mọi mức; thẻ tổng quan **2 cột** (320–375) → 3 (768) → 4 (1024) → **8** (≥1920) trong khi cỡ chữ giữ 16/18px; bảng nằm trong khung `overflow-x-auto` rộng 241px (320) → 3072px (3440) và **không** tràn khỏi viewport; hộp thoại nhận phòng rộng 280px (320, ≈92% vùng nội dung), 302px (375), 474px (3440, trần `44rem`), cao 383px < trần `80dvh`, nổi giữa vùng nội dung, không phần tử nào tràn ngang.
- Sửa lỗi 18/12/2026 (ảnh chụp người dùng gửi): hộp thoại nhận phòng chỉ hiện **“Dữ liệu không hợp lệ”** dù server trả `422` kèm `errors[0].message = "CCCD phải gồm đúng 12 chữ số"` — FE cũ chỉ đọc `message` chung và **nuốt** `errors[]` (`LeTan.jsx`, `useSuaKhach.js`). Đã sửa: `CI-28` dịch `errors[]` thành `Suất 1 · khách 1: …` / `Khách 1: …`; `CI-27` kiểm định dạng tại ô (CCCD 12 số, hộ chiếu 6–12 chữ/số, giấy tờ khác ≥ 3, ngày sinh ≤ hôm nay) để phần lớn lỗi bị chặn trước khi gửi; `CI-26` tắt **Thêm khách** khi đủ sức chứa phòng. **Không** đổi API/CSDL: `422` vốn không ghi gì vào DB, đã kiểm `checkin_hdks = 0`, `checkin_khach = 0` sau khi huỷ lượt kiểm thử.
- Kiểm lại sau khi sửa cùng ngày (Chromium, `KS00000002`): suất **sức chứa 2** ⇒ bấm **Thêm khách** ra biểu mẫu thứ 2 rồi nút tắt + nhãn `(tối đa 2)`, bấm tiếp **không** thêm; CCCD `0798239093` (10 số) ⇒ viền đỏ `rgb(186, 26, 26)` + `aria-invalid="true"` + câu báo dưới ô, **không** phát request nào, console 0 lỗi; sửa đủ 12 số ⇒ lỗi biến mất ngay không cần bấm lại; hai khách trùng số ⇒ server `422` và FE hiện `Đơn HD00000001: Suất 1 · khách 2: Số giấy tờ bị trùng trong cùng suất`. Hộp thoại **Sửa khách** (tạo một lượt nhận phòng thật rồi huỷ): tiêu đề `Suất 1 · AA.301 · 2 khách`, nút Thêm tắt `(tối đa 2)`, CCCD `12345` ⇒ `Khách 1: CCCD phải gồm đúng 12 chữ số` + viền đỏ, **không** gửi `PUT`. Đo lại **320 / 2560 / 3440px** khi lỗi đang hiện: cuộn ngang trang 0, hộp thoại 293px (320) và 704px (2560/3440, trần `44rem`), 0 phần tử tràn ngang.
- `frontend/src/utils/leTan.js` chạy 14 assert (nạp qua `vite.ssrLoadModule`): `soKhachToiDaSuat` (2 / 20 / 20 / 20), `loiDinhDangKhach` (CCCD, hộ chiếu, giấy tờ khác, ngày sinh tương lai, trường trống), `moTaLoiCheckin`/`moTaLoiKhach` (map `suat[i].khach[j]`, `suat[i]`, `khach[j]`, fallback `message`).
- Chốt 18/12/2026: nhận/trả phòng **không còn chỉ** ở `/hotel/le-tan` — trang tra cứu (`UC-KS-TRACUU-01`, `TON-22`/`TON-23`) đảm nhận luôn nghiệp vụ này qua chế độ **Danh sách suất** và panel chi tiết ô. Trang lễ tân **giữ nguyên giao diện**, chỉ dùng chung component/hook/service; không thêm endpoint nào (`GET /api/le-tan` + bốn endpoint ghi cũ là đủ).
- Chốt 18/12/2026 (`CI-30`): **chặn nhận phòng ngoài cửa sổ**. Trước đây khách tới sớm vẫn nhận được (chỉ cảnh báo `SOM_GIO`); nay BE chặn `409` khi sớm hơn `nhan_tu` hoặc đã bằng/quá `nhan_den`, cảnh báo `SOM_GIO` **không còn sinh ra**. Không đổi CSDL/route: cửa sổ suy ra từ `phong_da_dat` + `phong_khung_gio` sẵn có. `GET /api/le-tan` và chi tiết ô trả thêm 4 trường để FE khoá nút + nêu lý do ở **ba nơi** (panel chi tiết ô, bảng + hộp thoại của chế độ danh sách, `/hotel/le-tan`); `trang_thai`/`nhan_trang_thai` giữ nguyên nên lưới không đổi nhãn/màu.

## §12. Câu hỏi mở

- Không có. Đã chốt 18/12/2026: đầu đơn vị là **suất** (`pdd_donvi`); mỗi suất khai **N khách = N biểu mẫu**, số khách do server đặt; 8 trường bắt buộc (5 trường định danh + giới tính + quốc tịch + 2 địa chỉ); giấy tờ `CCCD/HOCHIEU/KHAC`; quê quán/thường trú nhập tay; sửa khách khi suất đang ở; khách không thấy dữ liệu này.
- Đã kiểm API trên DB dev **18/12/2026** sau khi chạy `039` (chi tiết §11): nhận 2 suất trong một lượt với 2 + 1 khách, sửa khách thay toàn bộ danh sách, huỷ nhận phòng (khách xoá theo CASCADE), trả phòng rồi huỷ trả phòng — tất cả `200`; các nhánh lỗi `422`/`409` đúng bảng §8. Dữ liệu kiểm thử đã dọn.
