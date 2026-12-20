# UC-KS-TRACUU-01 — Khách sạn tra cứu phòng vật lý trống và tồn dịch vụ theo ngày

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-TRACUU-01` |
| Actor | `khachsan` (role `hotel`) |
| API | Đọc: `GET /api/ton-phong-ks`, `GET /api/ton-phong-ks/chi-tiet`, `GET /api/ton-dich-vu-ks`, `GET /api/cong-khai/phong/:phongMa?soNgay=1` (thẻ xem trước phòng — `TON-27`); chi tiết dịch vụ (thẻ xem trước + hộp thoại — `TON-30`): `GET /api/dich-vu-ks/:id`, `GET /api/dich-vu-ks/:id/gia`, `GET /api/dich-vu-ks/:id/hinh-anh`, `GET /api/dich-vu-ks/:id/ton?soNgay=7`. Ghi: `POST /api/ton-phong-ks/vo-hieu`, `POST /api/ton-phong-ks/mo-lai` (`UC-KS-VOHIEU-01`); `POST /api/auth/customer/orders` (gán phòng), `POST /api/auth/customer/orders/:hdksMa/cancel` + webhook + quét quá hạn (nhả phòng) |
| Màn hình | `/hotel/tra-cuu-phong` — nhóm menu **Quản lý kinh doanh** |
| Quy tắc liên quan | `TON-01..TON-30` (§7.16), `VH-01..VH-12` (§7.16), `TT-03..TT-05` (§7.21), `BE-AUTH-10`, `BE-SQL-04`, `BE-SV-03`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `FE-CP-01`, `E2E-01..07`, `DB-RO-03..05` |
| Trạng thái | `draft` (chờ chạy migration `029` + `049` rồi mới code) |

## §1. Mục tiêu

Lễ tân / tư vấn viên của khách sạn mở **một** màn và trả lời được trong vài giây: **ngày nào, khung giờ nào, đúng phòng vật lý nào còn trống, phòng nào đang bị đơn nào chiếm, dịch vụ nào còn chỗ** — kèm bảng dịch vụ theo ngày và cơ chế tự làm mới 20 giây.

Đây là màn **tra cứu**. Việc ghi duy nhất là dòng gán phòng vật lý (`phong_da_dat`) do **luồng đặt phòng / huỷ đơn hiện có** tạo và xoá, cộng hai thao tác của khách sạn trên chính panel chi tiết ô: **nhận/trả phòng** (`TON-23`) và **vô hiệu / mở lại phòng** (`UC-KS-VOHIEU-01`). Màn tra cứu **không** sửa giá, không đặt hộ, không có bảng “bảo trì” riêng — vô hiệu phòng dùng đúng mã `TTP04` của `chi_tiet_tt_phong` (chốt 16/12/2026, mở rộng 20/12/2026).

## §2. Tiền điều kiện

- Đăng nhập role `hotel`; `ks_ma` lấy từ token (`getHotelId`), **không** nhận từ client (`BE-AUTH-10`).
- Đã chạy migration `backend/db/migrations/029_phong_da_dat.sql` (bảng `phong_da_dat` + backfill). **AI không tự chạy** (`DB-RO-03..05`); trước khi người dùng xác nhận, UC này chỉ ở trạng thái `draft`.
- Đã chạy migration **dữ liệu** `backend/db/migrations/049_trang_thai_vo_hieu.sql` để có mã `TTP04 "Vô Hiệu"` trong `trang_thai_phong` — chỉ DML, không DDL (**chờ người dùng chạy**).
- Khách sạn có ít nhất một **phòng vật lý** (`phong.is_dai_dien = FALSE`) thuộc `phong → tang → khu.ks_ma`.
- Khách sạn có khung giờ trong `phong_khung_gio` (`ks_ma`); khách sạn chưa có khung giờ thì lưới chỉ có thẻ tổng quan rỗng và thông báo.
- Phòng bán được (đại diện / độc lập) có dòng `gia_phong` phủ ngày; ngày không có dòng giá vẫn xem được, ô hiện `KHONG_BAN`.
- `phong_ton_ngay.ptn_daban` vẫn là nguồn “đã bán” theo `TON-10`; màn này **không** tính tồn bằng cách đếm `phong_da_dat`.

## §3. Hậu điều kiện

- **Màn tra cứu**: chỉ được gọi `ThanhToanService.huyDonQuaHan()` (quét lazy) trước khi đọc, đúng như luồng khách, để đơn quá hạn nhả phòng (`TON-11`); ngoài ra chỉ ghi qua nhận/trả phòng (`TON-23`) và vô hiệu/mở lại phòng (`VH-01..VH-12`). Lỗi quét chỉ `console.warn`, không làm hỏng trang.
- **Khi khách đặt phòng** (`UC-KH-DATPHONG-03`): trong **cùng transaction** với `phong_ton_ngay`, `phong_da_dat` có đúng `Σ cthd_phong_soluong` dòng của đơn; mỗi dòng là một phòng vật lý × khung giờ × ngày; cùng một `pdd_donvi` giữ **một** phòng xuyên các ngày của đơn (`TON-06`).
- **Khi huỷ đơn / quá hạn 2 phút / hoàn tiền** (`UC-KH-THANHTOAN-01`): mọi dòng `phong_da_dat` của đơn bị **xoá** trong cùng transaction hoàn tồn (`TON-09`). Với đơn tạm, đơn bị **xoá cứng** luôn (`TT-04`, `TT-05`) nên lưới trả ô về `TRONG` ngay lần đọc kế tiếp.
- **Khi xem**: mỗi ô (phòng vật lý × khung giờ) của ngày đang chọn có đúng một trạng thái `TRONG` / `DA_BAN` / `GIU_CHO` / `KHONG_BAN` / `LOI_CAU_HINH` / `VO_HIEU` (`TON-13`, `VH-05`); thẻ tổng quan và bảng dịch vụ 7 ngày khớp dữ liệu tại thời điểm trả về.
- **Vô hiệu phòng** (`UC-KS-VOHIEU-01`): `chi_tiet_tt_phong` có đúng một dòng `TTP04` cho mỗi khung giờ trên phòng được gọi, hiệu lực từ hôm nay; phòng đại diện bị vô hiệu kéo theo toàn bộ phòng con (kế thừa bằng truy vấn, không ghi dòng cho phòng con).
- Không thêm/sửa cột của `phong`, `phong_ton_ngay`, `chitiethd_phong`, `gia_phong`, `dichvuks`, `dichvutonngay`.

## §4. Dữ liệu vào

### 4.1. `GET /api/ton-phong-ks` — lưới phòng vật lý của một ngày

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `ngay` | `YYYY-MM-DD` | Không | mặc định **hôm nay**; từ hôm nay đến hôm nay + 59 (`TON-14`); sai định dạng/ngoài khoảng ⇒ `422` |
| `page` | số | Không | ≥ 1, mặc định 1 |
| `pageSize` | số | Không | **ngân sách dòng** mỗi trang: 20 (mặc định) hoặc 50/100, tối đa 100 (`FE-PAG`); trang nhận **trọn nhóm** nên có thể vượt vài dòng (`TON-29`) |
| `khu_ma` | chuỗi | Không | ≤ 10 ký tự, thuộc khách sạn |
| `tang_stt` | chuỗi | Không | ≤ 10 ký tự, thuộc khách sạn |
| `dmp_ma` | chuỗi | Không | ≤ 10 ký tự |
| `q` | chuỗi | Không | ≤ 50 ký tự; tìm không dấu theo `phong_ten`/`phong_so` (`likePattern`) |
| `sdt` | chuỗi | Không | SĐT **khách đặt** (`TON-31`): BE bỏ mọi ký tự không phải chữ số (bỏ cả tiền tố `84` của số quốc tế) rồi so **chứa**; 3–15 chữ số, vượt ⇒ `422`; không có chữ số nào ⇒ không lọc. `AND` với các bộ lọc còn lại |
| `chi_con_trong` | `0`/`1` | Không | `1` = chỉ phòng còn ≥ 1 ô `TRONG` trong ngày |
| `chi_da_duyet` | `0`/`1` | Không | `1` = chỉ phòng đã được duyệt (`TTDP03`); mặc định hiện cả phòng chưa duyệt (A8) |

### 4.2. `GET /api/ton-phong-ks/chi-tiet` — chi tiết một ô

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phong_ma` | chuỗi | Có | `^[A-Za-z0-9_]{1,10}$`, phòng **vật lý** thuộc khách sạn |
| `kg_ma` | chuỗi | Có | `^[A-Za-z0-9_]{1,10}$`, khung giờ thuộc khách sạn |
| `ngay` | `YYYY-MM-DD` | Có | trong khoảng `TON-14` |

### 4.3. `GET /api/ton-dich-vu-ks` — bảng dịch vụ × 7 ngày

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `tu_ngay` | `YYYY-MM-DD` | Không | mặc định hôm nay; trong khoảng `TON-14` |
| `so_ngay` | số | Không | 1..30, mặc định **7** (`TON-17`) |
| `khu_ma` | chuỗi | Không | lọc dịch vụ theo khu |

### 4.4. Luồng đặt phòng (không đổi hợp đồng, chỉ thêm lỗi)

`POST /api/auth/customer/orders` giữ nguyên body của `UC-KH-DATPHONG-03`. Điều kiện mới: khách sạn phải có **đủ phòng vật lý** cho mọi dòng của đơn (`TON-06`). Cấu hình bảng giá khai vượt số phòng vật lý (`TON-05`) chỉ còn **cảnh báo** ở màn tra cứu — trần bán bị kẹp về số phòng vật lý nên đơn không còn `409` cấu hình.

## §5. Dữ liệu ra

### 5.1. `GET /api/ton-phong-ks`

`data` = mảng phòng vật lý của **trang hiện tại**; `meta` = phân trang + ngày + khung giờ + tổng quan.

```json
{
  "data": [
    {
      "phong_ma": "P0000141",
      "phong_so": "AA.105",
      "phong_ten": "AA.105",
      "phong_succhua": 2,
      "phong_dientich": 42.5,
      "tang_stt": "TANG000016",
      "tang_ten": "AA-1",
      "khu_ma": "KHU0000002",
      "khu_ten": "Khu A",
      "phong_ban_ma": "P0000140",
      "phong_ban_ten": "Phòng Phổ Thông",
      "la_phong_con": true,
      "so_phong_vat_ly": 5,
      "da_duyet": true,
      "khop_loc": true,
      "o": [
        {
          "kg_ma": "KG00000003",
          "trang_thai": "DA_BAN",
          "tran": 5,
          "hdks_ma": "HD00000013",
          "ten_khach": "Nguyễn Văn A",
          "han_thanh_toan": null,
          "don_vi": 1,
          "checkin_luc": "2026-12-16T10:58:00.000Z",
          "checkout_luc": null,
          "so_khach": 2,
          "nhan_trang_thai": "DANG_O",
          "tre_phut": 0
        },
        {
          "kg_ma": "KG00000005",
          "trang_thai": "TRONG",
          "tran": 1,
          "hdks_ma": null,
          "ten_khach": null,
          "han_thanh_toan": null,
          "don_vi": null,
          "checkin_luc": null,
          "checkout_luc": null,
          "so_khach": null,
          "nhan_trang_thai": null,
          "tre_phut": 0
        }
      ]
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 9,
    "totalPages": 1,
    "so_nhom": 3,
    "ngay": "2026-12-16",
    "sdt": null,
    "ngay_co_don": [],
    "so_ngay_co_don": 0,
    "gio_server": "2026-12-16T11:05:00.000Z",
    "khung_gio": [
      { "kg_ma": "KG00000005", "kg_ten": "Buổi sáng", "gio": "08:00–12:00", "qua_dem": false },
      { "kg_ma": "KG00000003", "kg_ten": "Qua đêm", "gio": "18:00–06:00", "qua_dem": true }
    ],
    "tong_quan": {
      "tong_phong": 9,
      "phong_ban_duoc": 9,
      "phong_trong": 6,
      "phong_da_ban": 2,
      "phong_giu_cho": 1,
      "phong_khong_ban": 0,
      "phong_loi_cau_hinh": 0,
      "cong_suat": 33.3
    },
    "canh_bao": [
      {
        "loai": "loi_cau_hinh",
        "ban_ma": "P0000140",
        "ban_ten": "Phòng Phổ Thông",
        "tran": 6,
        "so_phong_vat_ly": 5
      }
    ]
  }
}
```

Quy ước:

- `o` là **mảng đủ** các khung giờ của khách sạn, cùng thứ tự với `meta.khung_gio`; thiếu một khung giờ là lỗi.
- **Phân trang theo nhóm phòng** (`TON-29`): `data` gồm **trọn** các nhóm phòng của trang. Nhóm chỉ cần
  **một** phòng khớp bộ lọc là vào trang, nhưng trang vẫn trả **đủ** phòng của nhóm; phòng không khớp
  bộ lọc có `khop_loc = false` (tiêu đề nhóm ghi `… · 3 phòng · AA.104–AA.106 · 1 khớp lọc`).
  `pageSize` là **ngân sách dòng**: trang nhận nhóm liên tiếp tới khi đủ `pageSize` rồi khép nhóm cuối
  nên có thể vượt vài dòng (nhóm 21 phòng ⇒ trang 21 dòng). `total` = số phòng **khớp bộ lọc**,
  `so_nhom` = số nhóm khớp, `totalPages` do server tính **theo nhóm** (không suy từ `total / pageSize`);
  `page` vượt `totalPages` ⇒ `data = []`.
- `tong_quan.phong_ban_duoc` = số phòng có **ít nhất một ô bán được** (trần ≥ 1) và **không** vô hiệu
  toàn bộ (còn ít nhất một khung giờ mở — `VH-10`) trong ngày; `tong_phong` = số phòng vật lý sau bộ lọc; `phong_khong_ban` = phòng không có ô bán được nào.
- `trang_thai` ∈ `TRONG` | `DA_BAN` | `GIU_CHO` | `KHONG_BAN` | `LOI_CAU_HINH` | `VO_HIEU` (`TON-13`, `VH-05`, `VH-09`).
- Cờ **theo đúng ô** (`VH-09`, `VH-11`): `vo_hieu` = ô (phòng, khung giờ) đang nghỉ, **kể cả** kế thừa phòng đại diện; `vo_hieu_rieng` = **chính phòng** có dòng `TTP04` của khung giờ đó; `nhom_vo_hieu` = phòng đại diện của nhóm có dòng `TTP04` của khung giờ đó.
- Cờ **theo phòng** (`VH-10`): `vo_hieu` ở cấp dòng phòng = **mọi** khung giờ đều đang vô hiệu; `vo_hieu_rieng` = phòng có **ít nhất một** khung giờ tự vô hiệu; `nhom_vo_hieu` = **mọi** khung giờ đều kế thừa từ phòng đại diện; `so_khung_gio` = số khung giờ của khách sạn, `so_khung_gio_vo_hieu` = số khung giờ đang nghỉ (nhãn “Nghỉ x/y khung giờ”). Đúng **khung giờ nào** đang nghỉ thì đọc cờ theo ô trong `o[]`; chi tiết một ô trả thêm mảng `kg_vo_hieu` (§5.2). `so_phong_vat_ly` = tổng phòng con của nhóm.
- `nhan_trang_thai` ∈ `CHUA_NHAN` | `QUA_GIO` | `DANG_O` | `DA_TRA` | `null` — trạng thái **nhận
  phòng** của ô `DA_BAN`, BE suy ra bằng **giờ server** (`TON-21`). `null` với ô không phải `DA_BAN`.
  `tre_phut` = số phút đã quá ngưỡng `CI_QUA_GIO_PHUT` (30) khi `QUA_GIO`, còn lại `0`.
- `don_vi`, `checkin_luc`, `checkout_luc`, `so_khach` chỉ có khi ô có đơn; panel dùng để biết
  suất thứ mấy và mở đúng hộp thoại nhận/trả (`TON-23`).
- **Lọc theo SĐT khách đặt** (`TON-31`): `sdt` đã chuẩn hoá (chỉ chữ số, bỏ tiền tố `84` của số
  quốc tế) hoặc `null`; chỉ phòng của
  đơn **trong đúng ngày đang xem** mới khớp (`phong_da_dat.pdd_ngay = ngày`), khớp **chứa** nên gõ
  `9093` cũng ra. `ngay_co_don` = các ngày **khác** trong cửa sổ `TON-14` có đơn của SĐT đó
  (`YYYY-MM-DD`, sớm → muộn, tối đa 6), **chỉ** tính khi có `sdt` **và** ngày đang xem không có phòng
  nào khớp; `so_ngay_co_don` = độ dài mảng. FE dùng để gợi ý “mở ngày 22/12”.
- `meta.gio_server` = giờ server lúc dựng lưới; FE hiển thị nhãn trạng thái theo dữ liệu này,
  **không** tự tính lại bằng giờ máy khách.
- `tran` = trần bán của phòng bán được ở ô đó (`gia_phong.so_luong` sau `tranPhong`); `null` khi `KHONG_BAN` do chưa có giá.
- `ten_khach` chỉ trả khi ô đã bán/giữ chỗ; danh sách không trả SĐT (SĐT chỉ ở chi tiết ô, tránh lộ dữ liệu khách qua payload danh sách).
- `tong_quan` tính trên **toàn bộ** phòng sau bộ lọc, không chỉ trang hiện tại (`TON-15`). Phòng được xếp **một** nhóm theo thứ tự ưu tiên `DA_BAN` → `GIU_CHO` → `VO_HIEU` → `TRONG`; phòng chỉ có ô `KHONG_BAN` vào `phong_khong_ban`, phòng có ô `LOI_CAU_HINH` vào `phong_loi_cau_hinh` (không tính vào `cong_suat`), phòng vô hiệu **toàn bộ** (mọi khung giờ) vào `phong_vo_hieu` (`VH-07`, `VH-10`). `cong_suat = round((phong_da_ban + phong_giu_cho) / (phong_da_ban + phong_giu_cho + phong_trong) × 100, 1)`, mẫu 0 ⇒ `0`.
- `canh_bao` là mảng cảnh báo cấu hình cho đầu trang, `[]` khi không có gì bất thường:
  - `loai = "loi_cau_hinh"`: nhóm có trần bảng giá ngày đang xem **lớn hơn** tổng số phòng vật lý (`A5`, `TON-05`).
    Chỉ **cảnh báo**: trần bán thực tế đã bị kẹp về số phòng **đang mở bán đúng khung giờ** (`tranBanThucTe`), khách không bị `409`;
  - `loai = "tat_ca_vo_hieu"`: nhóm **hết phòng ở mọi khung giờ** (`VH-10`), tách hai trường hợp bằng `dai_dien_vo_hieu`:
    phòng đại diện đang vô hiệu ⇒ khách **không thấy** nhóm (`VH-03`); chỉ **mọi** phòng vật lý vô hiệu ở mọi khung giờ
    (đại diện vẫn bật) ⇒ khách vẫn thấy nhóm với `con_lai = 0` (“Hết phòng”) — cảnh báo **cam**, không
    phải lỗi cấu hình (`VH-05`). Vô hiệu **một vài** khung giờ **không** sinh cảnh báo này;
  - `loai = "nhom_khong_phong"`: phòng đại diện không có phòng vật lý nào nên không xuất hiện trong lưới (`A7`, khi đó `tran = null`).
  Mọi cảnh báo kèm `ban_ma`, `ban_ten`, `tran`, `so_phong_vat_ly` để FE dựng câu cảnh báo; `tat_ca_vo_hieu` kèm `so_khung_gio` và `dai_dien_vo_hieu`.

### 5.2. `GET /api/ton-phong-ks/chi-tiet`

```json
{
  "data": {
    "phong": {
      "phong_ma": "P0000141",
      "phong_so": "AA.105",
      "phong_ten": "AA.105",
      "khu_ten": "Khu A",
      "tang_ten": "AA-1",
      "phong_ban_ma": "P0000140",
      "phong_ban_ten": "Phòng Phổ Thông"
    },
    "kg": { "kg_ma": "KG00000003", "kg_ten": "Qua đêm", "gio": "18:00–06:00", "qua_dem": true },
    "ngay": "2026-12-16",
    "trang_thai": "DA_BAN",
    "tran": 5,
    "so_phong_vat_ly": 5,
    "so_phong_mo_ban": 4,
    "vo_hieu": false,
    "vo_hieu_rieng": false,
    "nhom_vo_hieu": false,
    "ca_phong": false,
    "so_khung_gio": 5,
    "kg_vo_hieu": [],
    "kg_vo_hieu_rieng": [],
    "nhan_trang_thai": "DANG_O",
    "tre_phut": 0,
    "don": {
      "hdks_ma": "HD00000013",
      "don_vi": 1,
      "hdks_tenkhach": "Nguyễn Văn A",
      "hdks_sdt": "0912345678",
      "hdks_trangthai_tt": "DA_THANH_TOAN",
      "hdks_hanthanhtoan": "2026-12-16T09:45:00.000Z",
      "hdks_thoidiemlaphd": "2026-12-16T09:30:00.000Z",
      "so_phong_vat_ly_cua_don": 2,
      "so_phong_cua_don": 2,
      "nhan_tu": "2026-12-16T18:00:00.000Z",
      "nhan_den": "2026-12-17T06:00:00.000Z",
      "nhan_duoc": true,
      "ly_do_khoa": null,
      "checkin": {
        "luc": "2026-12-16T18:05:00.000Z",
        "so_khach": 2,
        "ghi_chu": null,
        "khach_dai_dien": "Nguyễn Văn A",
        "da_khai_khach": true,
        "khach": [
          {
            "stt": 1,
            "ho_ten": "Nguyễn Văn A",
            "loai_giay_to": "CCCD",
            "so_giay_to": "093205004390",
            "ngay_sinh": "2005-05-05",
            "gioi_tinh": "NAM",
            "quoc_tich": "Việt Nam",
            "que_quan": "Hậu Giang",
            "thuong_tru": "Xã Thạnh Hòa, Hậu Giang"
          },
          {
            "stt": 2,
            "ho_ten": "Trần Thị B",
            "loai_giay_to": "HOCHIEU",
            "so_giay_to": "B1234567",
            "ngay_sinh": "1995-05-05",
            "gioi_tinh": "NU",
            "quoc_tich": "Việt Nam",
            "que_quan": "Hà Nội",
            "thuong_tru": "Ba Đình, Hà Nội"
          }
        ]
      }
    }
  },
  "message": "OK"
}
```

- `don = null` khi ô `TRONG` / `KHONG_BAN` / `LOI_CAU_HINH` / `VO_HIEU`.
- `vo_hieu` / `vo_hieu_rieng` / `nhom_vo_hieu` (`VH-09`, `VH-11`): ô (phòng × khung giờ) đang vô hiệu — gồm kế thừa; **chính phòng** có dòng `TTP04` của khung giờ đó; **phòng đại diện** của nhóm có dòng `TTP04` của khung giờ đó. Panel dùng ba cờ này để hiện đúng nút **Mở lại khung giờ này** / **Mở lại khung giờ này (nhóm)** (`VH-06`).
- `ca_phong` = **mọi** khung giờ của phòng đều đang vô hiệu (`VH-10`); `so_khung_gio` = tổng khung giờ của khách sạn; `kg_vo_hieu` = mảng khung giờ đang nghỉ của phòng. `so_phong_mo_ban` = số phòng **đang mở bán của đúng khung giờ** đang xem.
- `so_phong_vat_ly_cua_don` = số **phòng vật lý khác nhau** của đơn (`count(DISTINCT phong_da_dat.phong_ma)`)
  — đơn 2 phòng × 2 đêm trả `2`. Lễ tân dùng số này để biết đơn chiếm bao nhiêu phòng.
- `so_phong_cua_don` = tổng `cthd_phong_soluong` của đơn (phòng × ngày) — đơn 2 phòng × 2 đêm trả `4`;
  giữ lại để biết đơn còn suất phòng khác ngoài ô đang xem.
- `don_vi` = `phong_da_dat.pdd_donvi` của **đúng ô** đang xem (suất thứ mấy của đơn), dùng để ghi
  “Suất 2” và để FE gọi nhận phòng/huỷ nhận phòng (`UC-KS-CHECKIN-01`).
- `checkin` = `{ luc, so_khach, ghi_chu, khach_dai_dien, da_khai_khach, khach[] }` khi khách **đã tới**
  (`checkin_hdks`), `null` khi chưa — tính theo **giờ server**. Đây là dữ liệu chỉ khách sạn thấy
  (`CI-12`); không ảnh hưởng `trang_thai` của ô (`TON-13` giữ nguyên 6 giá trị).
- `checkin.khach[]` = **khách lưu trú thực tế của đúng suất** (`checkin_khach`, `TON-28`): mỗi phần tử
  đủ 7 trường như lúc check-in (`CI-21`) — `stt`, `ho_ten`, `loai_giay_to` ∈ `CCCD` \| `HOCHIEU` \|
  `KHAC`, `so_giay_to`, `ngay_sinh` (`YYYY-MM-DD`), `gioi_tinh` ∈ `NAM` \| `NU` \| `KHAC`, `quoc_tich`,
  `que_quan`, `thuong_tru` — sắp theo `ckk_stt`, **khách #1 là người đại diện**. Suất nhận phòng trước
  migration `039` chưa khai khách ⇒ mảng rỗng, `da_khai_khach = false` (`CI-25`).
- `nhan_trang_thai` / `tre_phut` dùng **cùng quy tắc** với lưới (`TON-21`) và là nguồn duy nhất để
  panel quyết định hiện nút **Nhận phòng** / **Trả phòng** / **Huỷ nhận** / **Huỷ trả** (`TON-23`).
- `nhan_tu` / `nhan_den` = **cửa sổ nhận phòng** của suất: `MIN(pdd_ngay + kg_checkin)` tới
  `MAX(pdd_ngay + kg_checkout)` (khung qua đêm cộng 1 ngày) trên **mọi khung giờ của suất**, không
  phải chỉ khung giờ của ô đang xem (`TON-26`, `CI-30`). `nhan_duoc` = giờ server đang nằm trong
  cửa sổ; `ly_do_khoa` ∈ `CHUA_TOI` \| `QUA_GIO_RA` \| `null`. Panel dùng ba trường này để **khoá
  nút Nhận phòng + nêu lý do**; `nhan_trang_thai` **không** đổi nên nhãn/màu trên lưới giữ nguyên.
  Ô chưa bán (`don = null`) ⇒ cả bốn trường `null`.
- Chuỗi **Sao chép tình trạng** do FE dựng từ payload này, đúng một trong các dạng:
  - `AA.105 · Phòng Phổ Thông · 16/12/2026 · 18:00–06:00: còn trống.`
  - `AA.105 · Phòng Phổ Thông · 16/12/2026 · 18:00–06:00: đã bán (HD00000013 · chờ nhận).`
  - `AA.105 · Phòng Phổ Thông · 16/12/2026 · 18:00–06:00: đã bán (HD00000013 · đang ở 17:58).`
  - `AA.105 · Phòng Phổ Thông · 16/12/2026 · 18:00–06:00: đã bán (HD00000013 · đã trả 06:10).`
  - `AA.105 · Phòng Phổ Thông · 16/12/2026 · 18:00–06:00: đang giữ chỗ đến 16:45.`
  - `AA.105 · Phòng Phổ Thông · 16/12/2026 · 18:00–06:00: đang vô hiệu, không bán.` (`VH-05`, `VH-09`)

### 5.3. `GET /api/ton-dich-vu-ks`

```json
{
  "data": [
    {
      "dvks_ma": "DVS0000002",
      "dvks_ten": "Buffet sáng",
      "gio_phucvu": "06:00–09:00",
      "toi_da": 200,
      "ton_theo_ngay": [
        { "ngay": "2026-12-16", "toi_da": 200, "da_dung": 12, "con_lai": 188 }
      ]
    }
  ],
  "meta": { "tu_ngay": "2026-12-16", "den_ngay": "2026-12-22", "so_ngay": 7 }
}
```

- `ton_theo_ngay` dựng bằng `buildTonTheoNgay` + `gomTonTheoDichVu` (`shared/utils/tonDichVu.js`) để **khớp** màn tồn dịch vụ đang có: `con_lai = null` = không giới hạn (trần 0 dữ liệu cũ), `0` = hết suất.
- Bảng dịch vụ **không phân trang** (dưới 200 dòng/khách sạn) nhưng vẫn có `LIMIT 1000` cứng (§6.5); lọc `khu_ma` theo `dichvuks_khu`.
- Hợp đồng này **giữ nguyên** khi thêm thẻ xem trước + hộp thoại chi tiết (`TON-30`): bảng chỉ trả dữ liệu tồn; chi tiết đọc thêm 3 API hotel-only sẵn có — `GET /api/dich-vu-ks/:id` (tên, mô tả, giờ, trần/ngày, ngành/danh mục/loại, khu, ảnh chính, đánh giá, lượt xem/thích/mua), `/:id/gia` (mốc mới nhất trước), `/:id/hinh-anh` (thư viện ảnh) và `/:id/ton?soNgay=7` (tồn 7 ngày). Không thêm endpoint, không DDL.

## §6. Luồng chính

1. Lễ tân mở `/hotel/tra-cuu-phong`: route lazy + skeleton. Trang có **ba chế độ xem**
   (`xem=luoi` mặc định | `xem=danh-sach` | `xem=dich-vu`, `TON-22`); ngày dùng chung `ngay`
   (thiếu = hôm nay; riêng chế độ nhận dịch vụ tự quản ngày của tab dịch vụ).
2. **Chế độ lưới**: bộ lọc đọc từ URL (`khu_ma`, `tang_stt`, `dmp_ma`, `q`, `sdt`, `chi_con_trong`,
   `chi_da_duyet`, `page`, `pageSize`). FE gọi `GET /api/ton-phong-ks`. BE: quét đơn quá hạn
   (`TON-11`) → đọc **nhóm phòng** sau bộ lọc (đơn vị phân trang — `TON-29`) → cắt trang theo nhóm
   rồi đọc **trọn** phòng vật lý của các nhóm đó → đọc khung giờ của khách sạn → đọc dòng
   giá của **phòng bán được** cho ngày đang xem → đọc dòng gán `phong_da_dat` + `checkin_hdks` của
   đúng suất → dựng `trang_thai` (`TON-13`) và `nhan_trang_thai`/`tre_phut` (`TON-21`) → tính
   `tong_quan` trên toàn bộ phòng sau lọc. Có `sdt` thì bộ lọc thêm `EXISTS` sang `phong_da_dat` +
   `hoadonkhachsan` của **đúng ngày** (`TON-31`); ngày đó không có phòng nào khớp ⇒ BE đọc thêm
   `ngay_co_don` để FE gợi ý ngày khác có đơn của khách.
3. Lưới vẽ: dải ngày **Hôm nay / Ngày mai / +5 ngày** + ô chọn ngày; **6 thẻ tồn phòng**; bộ lọc
   khu → tầng → danh mục + ô tìm kiếm + ô **SĐT khách** + công tắc “Chỉ hiện còn trống”; bảng nhóm theo **Khu → Tầng**,
   dòng = phòng vật lý, cột = khung giờ. Khi bộ lọc chỉ khớp một phần nhóm, phòng khớp được **tô nổi** +
   nhãn “Khớp lọc” (`TON-29`, `TON-31`).
4. Ô hiển thị: `Trống` (xanh lá); `Chờ nhận` / `Quá giờ N′` (**nền hổ phách**), `Đang ở HH:MM`
   (**nền xanh dương**), `Đã trả HH:MM` (nền đỏ nhạt) — màu theo trạng thái con, `TON-25`;
   **không** ghi tên khách trên ô — tên chỉ có ở panel chi tiết (nhãn do BE suy ra — `TON-21`);
   `Giữ chỗ 14:35` (vàng); `—` (không bán); `Lỗi cấu hình` (đỏ viền đậm). Chú giải dưới lưới có
   6 mục **Trống / Chờ nhận / Đang ở / Đã trả / Giữ chỗ / Không bán**. **Không** hiện chữ
   “trần” trên ô (`TON-24`). Tiêu đề nhóm ghi `Phòng Phổ Thông · 5 phòng · AA.105–AA.109`.
   **Tên phòng** ở cột đầu là nút mở **thẻ xem trước** kiểu trang khách (`TON-27`): rê 400ms
   hoặc bấm để mở (bấm thì ghim thẻ), thẻ nổi cạnh tên phòng và hiện ảnh chính, loại phòng, số
   phòng + tên phòng, khu/tầng, sức chứa, diện tích, số khung giờ, 5 tiện nghi đầu (+N), giá từ;
   **bấm thẻ mở `/phong/:phongMa` ở tab mới**. Phòng chưa duyệt / chưa có trang công khai thì thẻ
   vẫn hiện thông tin sẵn có nhưng khoá đường dẫn + ghi lý do.
5. Bấm một ô → `GET /api/ton-phong-ks/chi-tiet` → popup chi tiết **nổi giữa vùng nội dung**; ở
   **≥ 2560px** hiện panel cạnh bảng, **kéo giãn được 300–720px** (mặc định 380px — `TON-25`);
   **cao theo nội dung, trần 80dvh**: phòng, khung giờ, ngày, trạng thái + trạng thái nhận phòng
   (dòng trạng thái **không** hiện số phòng vật lý, **không** ghi “trần” — `TON-24`), đơn đang chiếm
   (mã, khách, SĐT bấm gọi/sao chép, thanh toán hay giữ chỗ đến mấy giờ), số phòng vật lý **của đơn**,
   suất, giờ nhận/trả, **cửa sổ nhận phòng** (`nhan_tu → nhan_den`, chữ đỏ khi đang bị khoá),
   **khách lưu trú của suất** (mỗi khách một thẻ đủ 7 trường khai lúc check-in — `TON-28`), nút
   **Mở đơn** và **Sao chép tình trạng**.
6. Ô `DA_BAN` đã thanh toán: panel có khối **Thao tác lễ tân** — `CHUA_NHAN`/`QUA_GIO` hiện **Nhận
   phòng**; `DANG_O` hiện **Trả phòng** + **Huỷ nhận phòng**; `DA_TRA` hiện **Huỷ trả phòng**
   (`TON-23`). Nút **Nhận phòng** chỉ bấm được khi `nhan_duoc = true`; ra ngoài cửa sổ (`CHUA_TOI` /
   `QUA_GIO_RA`) thì nút **xám** + dải lý do ngay dưới (`CI-30`), bấm **không** mở hộp thoại. Panel chỉ có `hdks_ma` + `don_vi` nên FE hỏi `GET /api/le-tan?q=<hdks_ma>&ngay=<ngày>`,
   đối chiếu `don_vi` rồi mở hộp thoại nhận/trả dùng chung với màn lễ tân. Huỷ nhận/trả hỏi lại qua
   `useConfirm`; xong thì lưới, panel và bảng dịch vụ cùng nạp lại.
7. **Chế độ danh sách suất**: bộ lọc riêng (`s_kg_ma`, `s_trang_thai`, `s_tre_gio`, `s_q`,
   `s_page`, `s_pageSize`) gọi `GET /api/le-tan`; vẽ **8 thẻ tổng quan suất**, thanh tìm kiếm +
   khung giờ, nút trạng thái + “Trễ giờ trả”, bảng suất dùng chung `BangSuatPhong`, tick nhiều suất
   rồi **Nhận phòng** / **Trả phòng** hàng loạt. Hộp thoại, validate khách và toast dùng đúng logic
   của `UC-KS-CHECKIN-01` (cùng component, cùng service).
8. FE gọi `GET /api/ton-dich-vu-ks?so_ngay=7`: bảng dịch vụ × 7 ngày, ô `còn 188/200` /
   `Không giới hạn` / `Hết`; bấm ô (dịch vụ, ngày) xem nhanh đơn đã dùng dịch vụ ngày đó và nút
   **Mở đơn**. Bảng dịch vụ hiện ở **chế độ lưới và danh sách**; chế độ nhận dịch vụ ẩn bảng này.
9. **Tên dịch vụ** ở cột đầu là nút mở **thẻ xem trước** (`TON-30`, cùng kiểu `TON-27`): rê 400ms
   hiện thẻ nổi cạnh tên (ảnh chính, phân loại, tên, giờ phục vụ, trần/ngày, khu, đánh giá, **giá
   mới nhất**, dòng “Xem chi tiết”); bấm tên **ghim** thẻ, bấm lại tên / bấm ra ngoài / `Esc` để
   đóng. Bấm thẻ (hoặc `Enter`/`Space` khi focus tên) mở **hộp thoại chi tiết** `CenterModal`
   `size="lg"` ngay trong trang khách sạn: gallery ảnh + thumbnail, giá mới nhất, giờ phục vụ,
   trần/ngày, khu, phân loại, đánh giá + lượt xem/mua, mô tả, **bảng giá gần đây** (tối đa 10 mốc,
   ghi “và N mốc trước”), **tồn 7 ngày**; chân hộp thoại có nút mở `/hotel/dich-vu` ở tab mới.
   Dịch vụ thiếu ảnh/giá/mô tả thì ghi rõ “Chưa có ảnh”, “Chưa có giá”, “Chưa có mô tả” — không
   bịa, không vỡ bố cục. Dữ liệu chi tiết **cache theo `dvks_ma`** trong phiên nên rê qua lại không
   gọi lại API; ảnh/tồn lỗi riêng lẻ thì vẫn hiện phần còn lại + nút **Thử lại**.
10. FE bật tự làm mới **20 giây** khi tab đang hiện (`document.visibilityState`) cho cả lưới/danh
    sách + tổng quan; tab ẩn thì dừng, hiện lại thì làm mới ngay một lần rồi tiếp tục. Panel chi tiết
    đang mở cũng nạp lại mỗi 20 giây để trạng thái nhận phòng không cũ. Ô đổi trạng thái nháy nền
    2 giây. Có nút **Cập nhật ngay**; chế độ danh sách có nhãn `Cập nhật lúc HH:MM:SS`. Chốt
    20/12/2026: giao diện ẩn dòng “Đang xem: …” dưới dải ngày và dòng “N phòng vật lý · Cập nhật
    lúc …” ở chế độ lưới cho gọn — chỉ giữ nhãn `Đang cập nhật…` / `Mất kết nối, đang thử lại`
    khi thật sự cần; không đổi cách làm mới hay dữ liệu.
11. Đổi ngày/bộ lọc/trang: ghi lên URL; đổi ngày hoặc bộ lọc thì **cả hai** chế độ về trang 1
    (`page` và `s_page`); huỷ/bỏ qua response cũ (cờ `ignore`/`seq`) để trang nhanh không ghi đè số
    mới (`FE-PAG-11`). Chuyển chế độ **không** làm mất bộ lọc/trang của chế độ kia.
12. Mất mạng khi tự làm mới: **giữ nguyên** số cũ + nhãn `Mất kết nối, đang thử lại`; lần tải đầu
    lỗi thì hiện khối lỗi + nút **Thử lại**.
13. **Chế độ nhận dịch vụ** (`xem=dich-vu`, UC-KS-CHECKINDV-01): nhúng nguyên `KhuDichVu` của
    màn lễ tân — thẻ tổng quan, bộ lọc ngày/trạng thái/tìm kiếm, bảng dòng dịch vụ đã bán
    (đã dùng / còn lại / lý do khoá), tick nhiều dòng rồi **Nhận dịch vụ**, **Nhận 1** và **Huỷ**
    lượt nhận nhầm trong cùng ngày. Tab tự làm mới 20 giây và tự quản ngày; dải ngày, lưới/suất
    phòng và bảng tồn dịch vụ ẩn ở chế độ này. Chuyển chế độ qua lại không làm mất bộ lọc/trang
    của chế độ phòng.
14. **Vô hiệu / mở lại theo phạm vi** (`UC-KS-VOHIEU-01`, `VH-09..VH-12`): panel chi tiết ô có khối
    **Bán phòng** với **Vô hiệu khung giờ này**, **Vô hiệu cả phòng**, **Vô hiệu cả nhóm** (ô là
    phòng con); khi ô đang vô hiệu hiện **Mở lại khung giờ này** (thêm “(nhóm)” khi kế thừa phòng
    đại diện), **Mở lại cả phòng**, **Mở lại cả nhóm**. Thao tác vô hiệu hỏi lại bằng `useConfirm`
    (nêu rõ phạm vi), gọi `POST /api/ton-phong-ks/vo-hieu` hoặc `/mo-lai` với `{ phong_ma }` (cả
    phòng) hoặc `{ phong_ma, kg_ma }` (một khung giờ), hiện toast theo `message` của BE rồi làm mới
    lưới + panel. BE chặn khi còn đơn từ hôm nay (`VH-04`, `VH-12`: `409` kèm ngày + khung giờ + mã
    đơn, vô hiệu lẻ chỉ xét đơn của khung giờ đó) — FE hiện nguyên văn message. Ô đổi sang `VO_HIEU`;
    nhãn dòng phòng ghi **Vô hiệu** / **Vô hiệu theo nhóm** / **Nghỉ k/N khung giờ** (`VH-07`).

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Ngày chưa có dòng giá cho phòng bán được | Ô `KHONG_BAN` hiện `—`; phòng đó không vào `cong_suat` |
| A2 | Trần bảng giá = 0 | Như A1 (không bán được) |
| A3 | Đơn chưa thanh toán còn hạn | Ô `GIU_CHO`, chi tiết ghi hạn giữ chỗ (**tối đa 2 phút**); tự chuyển `DA_BAN` khi webhook xác nhận tiền. Đây là **nơi duy nhất** khách sạn thấy phiên giữ chỗ — đơn tạm không có trong **Đơn đặt phòng** (`TT-03`) |
| A4 | Phiên giữ chỗ quá 2 phút (hoặc khách đóng hộp thoại) | Đơn tạm bị xoá, dòng gán bị xoá, ô trở lại `TRONG` ngay lần đọc kế tiếp (`TT-04`, `TT-05`) |
| A5 | Nhóm có trần bảng giá **lớn hơn** số phòng vật lý (tự tăng `so_luong` một dòng giá để thử; dữ liệu hiện tại không còn nhóm vượt trần) | Ô `LOI_CAU_HINH`, cảnh báo đầu trang; trần bán kẹp về số phòng vật lý, khách chỉ mua được đúng số phòng vật lý và **không** bị `409` (`TON-05`) |
| A6 | Phòng độc lập có trần bảng giá > 1 | Như A5 — bán tối đa 1 (một phòng vật lý) |
| A7 | Phòng đại diện không có phòng vật lý nào | Nhóm không có dòng phòng; cảnh báo `Nhóm … chưa có phòng vật lý` |
| A8 | Phòng chưa được duyệt (`TTDP03` mới nhất khác) | Ô `KHONG_BAN` + nhãn `Chưa duyệt`; có công tắc **Hiện phòng chưa duyệt** (mặc định bật) |
| A9 | Khách sạn chưa có khung giờ | Lưới rỗng + thông báo `Chưa cấu hình khung giờ` + link `/hotel/khung-gio` |
| A10 | Không có phòng vật lý sau lọc | Trạng thái rỗng: `Không có phòng phù hợp bộ lọc` + nút **Xoá bộ lọc** |
| A11 | Khung giờ qua đêm | Cột hiện `18:00–06:00 (+1)`; gán tính theo **ngày nhận** (`TON-08`) |
| A12 | Hai khung giờ của cùng ngày xếp cùng một phòng | Cho phép nếu không giao giờ (08:00–12:00 và 12:00–16:00); giao giờ thì chặn (`TON-08`) |
| A13 | Dịch vụ trần 0 (dữ liệu cũ) | Ô hiện `Không giới hạn` (`con_lai: null`) |
| A14 | Dịch vụ đã hết suất ngày đó | Ô `Hết`, không bấm đặt được ở màn khách (dữ liệu chỉ để tra cứu) |
| A15 | Người dùng đổi trang/bộ lọc liên tục | Bỏ qua response cũ; panel chi tiết đóng nếu phòng không còn trong trang |
| A16 | Mở đồng thời 2 tab | Cả hai cùng tự làm mới độc lập; không ghi dữ liệu nên không xung đột |
| A17 | Vô hiệu **phòng đại diện** (`VH-02`, `VH-03`) | Mọi phòng con cùng nhóm lên ô `VO_HIEU` + nhãn `Vô hiệu theo nhóm`; khách không còn thấy nhóm (`GET /api/cong-khai/phong` không trả, chi tiết `404`, đặt đơn `404`) |
| A18 | Vô hiệu **phòng vật lý** (`VH-02`) | Chỉ ô của phòng đó `VO_HIEU`; các phòng khác của nhóm vẫn bán; `con_lai` bên khách giảm đúng 1 |
| A19 | Mọi phòng vật lý vô hiệu nhưng đại diện vẫn bật (`VH-05`) | Nhóm **vẫn hiện** với khách nhưng `con_lai = 0` (“Hết phòng”); lưới nội bộ có cảnh báo **cam** `tat_ca_vo_hieu`; đơn mới `409` |
| A20 | Mở lại phòng đại diện (`VH-06`) | Nhóm bán lại; phòng con **đang vô hiệu riêng** vẫn `VO_HIEU` |
| A21 | Còn đơn/giữ chỗ từ hôm nay (`VH-04`) | `409` kèm ngày + khung giờ + mã đơn; **không** ghi dòng `TTP04` nào |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/hết hạn token | `Vui lòng đăng nhập` |
| E2 | 403 | `FORBIDDEN` | Role khác `hotel` | `Bạn không có quyền truy cập` |
| E3 | 422 | `VALIDATION_ERROR` | `ngay` sai định dạng hoặc ngoài khoảng hôm nay..+59 | `Ngày xem không hợp lệ` |
| E4 | 422 | `VALIDATION_ERROR` | `pageSize` > 100, `so_ngay` > 30, `q` > 50 | `Dữ liệu không hợp lệ` |
| E5 | 404 | `NOT_FOUND` | `phong_ma`/`kg_ma` không thuộc khách sạn hoặc không phải phòng vật lý | `Không tìm thấy phòng` / `Không tìm thấy khung giờ` |
| E6 | 409 | `CONFLICT` | Cấu hình bảng giá vượt số phòng vật lý khi **đặt** (không phải khi xem) | `Phòng <tên> chưa cấu hình đúng: bảng giá khai <n> suất nhưng chỉ có <m> phòng vật lý. Vui lòng sửa bảng giá.` |
| E7 | 409 | `CONFLICT` | Hết phòng vật lý cho một dòng của đơn | `Ngày 20/12 khung giờ Qua đêm đã hết phòng` |
| E8 | 500 | `INTERNAL_ERROR` | Lỗi DB | `Đã có lỗi xảy ra, vui lòng thử lại` (chi tiết chỉ ghi log) |
| E9 | 409 | `CONFLICT` | Vô hiệu phòng khi còn đơn/giữ chỗ từ hôm nay (`VH-04`) | `Chưa vô hiệu được vì còn đơn từ hôm nay: 20/12/2026 · Qua đêm · HDKS00000123. Huỷ hoặc trả các đơn này trước.` (tối đa 3 suất, phần còn lại ghi “và N suất khác”) |
| E10 | 409 | `CONFLICT` | Mở lại phòng con khi phòng đại diện đang vô hiệu (`VH-06`) | `Phòng đại diện của nhóm đang vô hiệu — mở lại phòng đại diện trước rồi mới mở phòng này` |
| E11 | 422 | `VALIDATION_ERROR` | Khách sạn chưa cấu hình khung giờ nên không có dòng `TTP04` để ghi (`VH-01`) | `Khách sạn chưa cấu hình khung giờ nên chưa vô hiệu phòng được` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Migration | `backend/db/migrations/029_phong_da_dat.sql` + `029_phong_da_dat.down.sql` (đã soạn, **chờ người dùng chạy** — AI không tự chạy DDL) |
| Migration (dữ liệu, `UC-KS-VOHIEU-01`) | `backend/db/migrations/049_trang_thai_vo_hieu.sql` + `.down.sql` — `INSERT … ON CONFLICT DO NOTHING` mã `TTP04 "Vô Hiệu"` (chỉ DML, **chờ người dùng chạy**) |
| Route (sửa, `UC-KS-VOHIEU-01`) | `backend/src/routes/khachsan/tonPhongKSRoutes.js` — thêm `POST /vo-hieu`, `POST /mo-lai` (có `verifyToken` + `requireRole`) |
| Controller (mới, `UC-KS-VOHIEU-01`) | `backend/src/controllers/khachsan/phongVohieuController.js` — `voHieu`, `moLai` |
| Service / Model (mới, `UC-KS-VOHIEU-01`) | `backend/src/services/khachsan/phongVohieuService.js`, `backend/src/models/khachsan/phongVohieuModel.js` |
| Shared (mới, `UC-KS-VOHIEU-01`) | `backend/src/shared/utils/phongVohieu.js` — `TTP_VO_HIEU`, `NGAY_VO_HIEU_KET_THUC`, `dangVoHieu`, `khongVoHieu`, `tuVoHieu`, `moTaDonChan` |
| Validator (sửa, `UC-KS-VOHIEU-01`) | `backend/src/validators/khachsan/tonPhongKSValidator.js` — `validatePhongVohieuBody` |
| DML (dữ liệu) | `backend/db/migrations/030_sua_gia_phong_p0000140.sql` — hạ `gia_phong.so_luong` của P0000140 từ 6 về 5 (chỉ còn ý nghĩa với dữ liệu cũ; DB hiện tại không có phòng P0000140) |
| Model (mới) | `backend/src/models/khachsan/tonPhongKSModel.js` — `getNhomLoc` (nhóm phòng sau lọc + số phòng khớp — đơn vị phân trang, `TON-29`), `getPhongCuaNhom` (trọn phòng của các nhóm được chọn + cờ `khop_loc`), `getTongQuan`, `getCanhBao`, `getKhungGio`, `getKhungGioTheoMa`, `getGiaChonTheoNgay`, `getGanTheoNgay`, `getChiTietPhong`, `getDonCuaO` (trả thêm `pdd_donvi` + `checkin` của suất), `getKhachCuaSuat` (khách đã khai của đúng suất — `TON-28`), `getDichVu` |
| Model (mới) | `backend/src/models/shared/phongDaDatModel.js` — `insertNhieu`, `xoaTheoDon`, `getPhongVatLyTheoPhongBan`, `getDaGanTheoNgay`, `getLichSuDung` (đặt ở `shared` vì cả luồng khách đặt/huỷ và màn khách sạn cùng dùng, giống `shared/thanhToanModel.js`) |
| Service (mới) | `backend/src/services/khachsan/tonPhongKSService.js` — `getLuoi`, `getChiTietO`, `getTonDichVu` |
| Service (sửa) | `backend/src/services/khachhang/datPhongService.js` — `chonPhongChoDon` + `dungDongGan` gọi sau `tangTonPhong`; `backend/src/models/shared/thanhToanModel.js` — `hoanTonPhong` gọi `PhongDaDatModel.xoaTheoDon` (huỷ đơn / quá hạn / hoàn tiền) |
| Shared (mới) | `backend/src/shared/utils/chonPhongVatLy.js` — quy tắc hạt nhân + kề, sắp phòng; `backend/src/shared/constants/traCuuPhong.js` — trạng thái ô + cửa sổ ngày; dùng lại `tonPhong.js` (`trangThaiO`), `lichGiaCongKhai.js`, `dateOnly.js`, `tonDichVu.js`, `khungGioChongNhau.js` |
| Validator (mới) | `backend/src/validators/khachsan/tonPhongKSValidator.js` |
| Controller (mới) | `backend/src/controllers/khachsan/tonPhongKSController.js` |
| Route (mới) | `backend/src/routes/khachsan/tonPhongKSRoutes.js` + `tonDichVuKSRoutes.js`, mount `/api/ton-phong-ks` và `/api/ton-dich-vu-ks` trong `backend/server.js` |
| Model (sửa) | `backend/src/models/khachhang/datPhongModel.js` — thêm `getTatCaKhungGio` (so giao giờ khi gán) |
| FE Service (mới) | `frontend/src/services/khachsan/tonPhongKSService.js` (giữ `meta.ngay`/`khung_gio`/`tong_quan`/`canh_bao`, không dùng `unwrapPage`; thêm `voHieu`/`moLai` cho `UC-KS-VOHIEU-01`) |
| FE Hook (mới) | `frontend/src/hooks/useTraCuuPhong.js` (phân trang URL theo **nhóm phòng** + trả `soNhom`/`soPhongTrang`, làm mới im lặng), `useTonDichVuTraCuu.js`, `useLamMoiTuDong.js` (20 giây + `visibilitychange`), `useNghiepVuSuat.js` (hỏi `GET /api/le-tan?q=<hdks_ma>&ngay=<ngày>` để lấy đúng suất của ô — `TON-23`) |
| FE Hook (sửa) | `frontend/src/hooks/useLeTan.js` — thêm tham số `{ prefix }` (mặc định rỗng) để chế độ danh sách dùng khoá `s_page`/`s_kg_ma`/… mà không đụng lưới (`TON-22`); màn lễ tân giữ nguyên cách gọi cũ |
| FE Page (sửa) | `frontend/src/pages/hotel/TraCuuPhong.jsx` — shell ba chế độ (`xem=luoi\|danh-sach\|dich-vu`), dải ngày, nút **Cập nhật ngay**, toast/confirm và ba hộp thoại nhận/trả/khách dùng chung với lễ tân; chế độ `dich-vu` nhúng `KhuDichVu` (UC-KS-CHECKINDV-01). Từ `TON-28` khung trang thêm `4xl:overflow-y-visible` để `sticky` của panel chi tiết ô bám theo trang cuộn (khung này không tự cuộn vì cao theo nội dung). `UC-KS-VOHIEU-01` thêm `voHieuPhong`/`moLaiPhong` + `xuLyVoHieu` |
| FE Component (mới) | `frontend/src/components/hotel/tracuuphong/*` — `LuoiTonPhong`, `TheTonPhong` (thẻ **Vô hiệu** — `VH-07`), `PanelChiTietO` (khối **Bán phòng**: vô hiệu / mở lại — `VH-07`), `BangDichVuTheoNgay` (tên dịch vụ mở thẻ xem trước + hộp thoại chi tiết — `TON-30`), `DaiNgay`, `CheDoLuoi`, `CheDoDanhSach`, `XemTruocPhong` (thẻ xem trước phòng — `TON-27`), `XemTruocDichVu` + `HopThoaiChiTietDichVu` (`TON-30`); hàm thuần ở `frontend/src/utils/traCuuPhong.js` (`nhanO`, `nhanNhan`, `chuoiTinhTrang`, `gioCapNhat`, `lopO` — ô `DANG_O` nền xanh dương, `TON-25`; `TRANG_THAI_O.VO_HIEU` + `moTaCanhBao` cho `tat_ca_vo_hieu` — `VH-05`, `VH-07`) |
| FE Hook (mới) | `frontend/src/hooks/useChiTietDichVuKS.js` — `useXemTruocDichVu` (chi tiết + bảng giá, cache theo `dvks_ma`) và `useChiTietDichVuKS` (thêm thư viện ảnh + tồn 7 ngày khi mở hộp thoại) cho `TON-30`; dùng `dichVuKSService` hotel-only, **không** thêm endpoint |
| FE Hook (dùng lại) | `frontend/src/hooks/useChiTietPhongCongKhai.js` + `frontend/src/services/khachhang/congKhaiService.js` → `GET /api/cong-khai/phong/:phongMa?soNgay=1` cho thẻ xem trước (API của trang khách, **không thêm endpoint**); phòng con trong nhóm đọc theo `phong_ban_ma` (`TON-27`) |
| FE Hook (dùng lại) | `frontend/src/hooks/useColumnResize.js` — vách kéo giãn giữa lưới và panel chi tiết ở ≥ 2560px (`TON-25`); hook **không sửa**, chỉ truyền `min`/`max`/`initial`/`storageKey` riêng |
| BE Shared (sửa) | `backend/src/shared/utils/tonPhong.js` — `trangThaiNhan` + `phutQuaGio` (dùng `CI_QUA_GIO_PHUT`), `trangThaiO` thêm `voHieu`/`soPhongMoBan` và `tranBanThucTe(tran, soPhongMoBan, tongSoPhongVatLy)` (`VH-05`); `backend/src/shared/constants/traCuuPhong.js` — `TRANG_THAI_NHAN`, `TRANG_THAI_O.VO_HIEU` |
| BE Model/Service (sửa) | `backend/src/models/khachsan/tonPhongKSModel.js` — `CTE_PHONG` thêm cờ theo ô (`vo_hieu`/`vo_hieu_rieng`/`nhom_vo_hieu` cho từng khung giờ) và theo phòng (`kg_vo_hieu`/`kg_vo_hieu_rieng`/`kg_nhom_vo_hieu`/`so_khung_gio`/`so_khung_gio_vo_hieu`), `so_phong_mo_ban` thành object theo `kg_ma`, `getTongQuan.phong_vo_hieu`, `getCanhBao.tat_ca_vo_hieu` (kèm `so_khung_gio`), `getPhongCuaNhom`/`getChiTietPhong` trả cờ (`VH-02`, `VH-05`, `VH-07`, `VH-09..VH-11`); `getGanTheoNgay` join `checkin_hdks` + `phong_khung_gio`; `getDonCuaO` trả `bat_dau` + `nhan_tu`/`nhan_den` (LATERAL min/max trên mọi khung giờ của suất) — `backend/src/services/khachsan/tonPhongKSService.js` — `getLuoi`/`getChiTietO` trả `nhan_trang_thai`/`tre_phut`/`gio_server`, `nhan_tu`/`nhan_den`/`nhan_duoc`/`ly_do_khoa` (`TON-26`) và cờ `vo_hieu*` theo đúng ô + `ca_phong`/`so_khung_gio` |
| BE Shared (dùng lại) | `backend/src/shared/utils/checkin.js` — `toKhachItem` (dòng `checkin_khach` → payload 7 trường) dùng chung cho chi tiết đơn, chi tiết ô và phản hồi lưu khách (`CI-21`, `TON-28`); **không** thêm bảng/cột/endpoint, chỉ đọc `checkin_khach` |
| FE Route + menu | `frontend/src/routes/HotelRoutes.jsx` (`<Route path="tra-cuu-phong">`), `frontend/src/pages/hotel/Dashboard.jsx` (`HOTEL_MENU` → **Quản lý kinh doanh**) |
| Test | `backend/src/shared/utils/chonPhongVatLy.test.js`, `backend/src/shared/utils/paging.test.js` (thêm `chiaTrangTheoNhom` — `TON-29`), `backend/src/validators/khachsan/tonPhongKSValidator.test.js` (`node:test`) |

## §10. Tiêu chí nghiệm thu

- [ ] Bảng `phong_da_dat` tồn tại sau migration `029`, có PK `(phong_ma, kg_ma, pdd_ngay)`, UNIQUE `(hdks_ma, pdd_donvi, kg_ma, pdd_ngay)`, 3 FK và 1 index phụ `idx_phong_da_dat_kg_ma`.
- [ ] Backfill: mỗi dòng `chitiethd_phong` của đơn chưa huỷ có đúng `Σ soluong` dòng gán; 12 đơn hiện có (phòng độc lập P0000131–135) gán chính phòng đó, không dòng nào bị bỏ.
- [ ] Given `KS00000002`, nhóm “Phòng Phổ Thông” 5 phòng con, When khách đặt 2 phòng × 2 đêm, Then 4 dòng gán: cùng 2 phòng ở cả 2 đêm, `pdd_donvi` 1..2.
- [ ] Given phòng AA.107 lâu chưa dùng nhất và AA.108 kề nó, When đặt 2 phòng, Then gán AA.107 + AA.108 (không chọn AA.106 dù trống).
- [ ] Given phòng AA.105 đã bán 08:00–12:00, When đặt 11:00–13:30 cùng ngày, Then `409` (giao giờ) vì cùng phòng vật lý.
- [ ] Given phòng AA.105 đã bán 08:00–12:00, When đặt 12:00–16:00 cùng ngày, Then thành công (chạm mép không tính trùng).
- [ ] Given nhóm khai trần 6 nhưng có 5 phòng, When khách đặt 1 phòng, Then `409` với message nêu 6 và 5, **không** tạo đơn.
- [ ] Given bảng giá khai trần 3 nhưng có 5 phòng, When đặt 3 phòng, Then thành công; đặt phòng thứ 4 trong cùng khung/ngày ⇒ `409` hết phòng.
- [ ] Given đơn 2 phòng nhưng chỉ còn 1 phòng trống cho cả đêm, Then `409` và rollback (không có hoá đơn, không có dòng tồn thừa).
- [ ] Given huỷ đơn hoặc phiên giữ chỗ quá **2 phút**, Then mọi dòng `phong_da_dat` của đơn bị xoá trong cùng transaction; lưới trả ô về `TRONG` ở lần đọc sau.
- [ ] Given `GET /api/ton-phong-ks` với khách sạn KS0000001, Then chỉ trả 5 phòng vật lý của KS0000001 (không lẫn KS00000002), không trả phòng đại diện.
- [ ] Given ngày không có dòng giá, Then ô `KHONG_BAN`, `tran: null`, không tính vào công suất.
- [ ] Given đơn chưa thanh toán còn hạn, Then ô `GIU_CHO` kèm `han_thanh_toan`; chi tiết ô trả khách + SĐT + `so_phong_vat_ly_cua_don`.
- [ ] Given khách đã nhận phòng, Then chi tiết ô có `checkin` (giờ nhận, số khách, ghi chú) và `don_vi`; ô vẫn `DA_BAN` — nhận phòng **không** đổi trạng thái ô.
- [ ] Given suất đã check-in có 2 khách khai (`checkin_khach`), Then panel chi tiết ô hiện **2 thẻ khách**, mỗi thẻ đủ **7 trường** khai lúc check-in (loại giấy tờ, số giấy tờ, ngày sinh, giới tính, quốc tịch, quê quán, thường trú), đúng thứ tự `ckk_stt`, **khách #1 là người đại diện** (`TON-28`, `CI-21`); dữ liệu lấy từ `don.checkin.khach[]` của `GET /api/ton-phong-ks/chi-tiet`.
- [ ] Given khai nhận phòng 3 khách nhưng mới khai 2, Then panel có dải nhắc “Khai nhận phòng 3 khách nhưng mới khai báo 2”; suất chưa khai khách (nhận trước migration `039`) hiện “Suất này chưa khai báo khách lưu trú.”, không vỡ bố cục.
- [ ] Danh sách khách lưu trú đọc được ở **320→3440px**: thẻ khách co giãn theo cột (`auto-fit minmax(8.5rem, 1fr)`), không cuộn ngang trang, panel tự cuộn dọc khi nhiều khách.
- [ ] Ở **≥2560px** panel chi tiết ô là cột master–detail: `sticky` bám đỉnh khi cuộn trang, cao tối đa `calc(100dvh − 2rem)` và **cuộn trong panel**; cuộn tới cuối lưới thì panel dừng ở đáy khối, không tràn khỏi màn hình (`FE-RSP-02`).
- [ ] Given KS00000002 (24 phòng = 8 nhóm × 3), When mở lưới `pageSize=20`, Then trang 1 trả **21 dòng / 7 nhóm**, trang 2 trả 3 dòng / 1 nhóm; mọi tiêu đề nhóm đủ **3 phòng** (`AA.104–AA.106`…), `total = 24`, `so_nhom = 8`, `totalPages = 2` (`TON-29`).
- [ ] Given KS0000001 (73 phòng, 6 nhóm thứ tự 9/21/15/9/10/9), When `pageSize=20`, Then trang 1 = **30 dòng/2 nhóm**, trang 2 = **24 dòng/2 nhóm**, trang 3 = **19 dòng/2 nhóm**; `totalPages = 3`, `total = 73`, `so_nhom = 6` — **không nhóm nào bị cắt qua trang**.
- [ ] Given bật “Chỉ hiện còn trống” hoặc tìm `q=AA.105`, Then nhóm có ≥ 1 phòng khớp vẫn hiện **đủ** phòng của nhóm và tiêu đề ghi `… · 3 phòng · AA.104–AA.106 · 1 khớp lọc`; phòng không khớp có `khop_loc = false`.
- [ ] Given `GET /api/ton-phong-ks?ngay=2026-12-20&sdt=0798239093` của KS00000002, Then chỉ trả phòng của các đơn có SĐT đó **trong ngày 20/12** (3 phòng ở dữ liệu dev), `meta.sdt = "0798239093"`, `meta.ngay_co_don = []` (`TON-31`).
- [ ] Given `sdt` gõ `0798 239 093`, `+84 798-239-093` hay `9093`, Then cùng một kết quả (bỏ mọi ký tự không phải chữ số, khớp **chứa**); `sdt=abc` ⇒ không lọc; 16 chữ số ⇒ `422` “Số điện thoại phải có 3–15 chữ số” (`TON-31`).
- [ ] Given `ngay=2026-12-21&sdt=0798239093` (ngày không có đơn của khách), Then `data = []`, `meta.ngay_co_don` gồm các ngày **khác** có đơn của SĐT đó (tối đa 6, không chứa ngày đang xem); FE hiện empty state “Không có phòng của khách SĐT … trong ngày …”, nút mở từng ngày gợi ý và (nếu đang bật “Chỉ hiện còn trống”) câu giải thích vì sao phòng đã bán không hiện (`TON-31`).
- [ ] Hàng bộ lọc lưới có **hai ô riêng** — “Tìm phòng” (`q`) và “SĐT khách đặt” (`inputMode="tel"`, url `sdt`); “Xoá bộ lọc” xoá cả `sdt`; ô SĐT dùng được 320→3440px (320px xếp dọc, ≥768px hai ô cạnh nhau), không cuộn ngang, không đặt trần px (`TON-31`, `FE-RSP-02`).
- [ ] Footer lưới ghi số phòng + số nhóm **của trang đang xem** (vd `21 phòng · 7 nhóm`) + `Trang 1 / 2`, ô chọn ghi “Số dòng tối thiểu”; đổi `pageSize` quay về trang 1 (`FE-PAG-05`), URL còn `page` vượt số trang thì tự lùi về trang cuối.
- [ ] Given `pageSize=100`, đổi trang, đổi bộ lọc, Then URL giữ bộ lọc, huỷ response cũ không ghi đè.
- [ ] Given tab bị ẩn 60 giây, Then không có request tự làm mới; hiện lại tab ⇒ có đúng 1 request ngay.
- [ ] Given mất mạng khi tự làm mới, Then bảng giữ số cũ + nhãn `Mất kết nối, đang thử lại`, không xoá trắng.
- [ ] Bảng dịch vụ 7 ngày: `con_lai` khớp `GET /api/dich-vu-ks/:id/ton` của cùng dịch vụ/ngày; trần 0 hiện `Không giới hạn`.
- [ ] Given bảng “Dịch vụ còn chỗ” có 3 dòng, When rê tên dịch vụ 400ms, Then thẻ xem trước nổi cạnh tên hiện ảnh chính, phân loại, giờ phục vụ, trần/ngày, khu, **giá mới nhất** và dòng “Xem chi tiết”; bấm tên **ghim** thẻ, bấm lại tên / bấm ra ngoài / `Esc` đóng (`TON-30`).
- [ ] Given bấm thẻ xem trước (hoặc `Enter`/`Space` khi focus tên), Then mở **hộp thoại chi tiết** `CenterModal size="lg"` ngay trong `/hotel/tra-cuu-phong`: gallery ảnh + thumbnail, giá mới nhất, giờ, trần, khu, phân loại, đánh giá, lượt xem/mua, mô tả, **bảng giá gần đây** (tối đa 10 mốc + “và N mốc trước”), **tồn 7 ngày**; `Esc`/✕/bấm nền đóng (`TON-30`).
- [ ] Given dịch vụ `DVS0000005` của KS00000002 (mô tả `null`, đánh giá `null`, 1 ảnh, giá `70.000`), Then hộp thoại ghi **“Chưa có mô tả”**, “Chưa có đánh giá”, hiện đúng 1 ảnh và giá 70.000 đ; dịch vụ không có ảnh/giá ghi “Chưa có ảnh”/“Chưa có giá”, **không** bịa và không vỡ bố cục.
- [ ] Thẻ xem trước + hộp thoại chi tiết dịch vụ dùng được **320→3440px**, không làm trang cuộn ngang; hộp thoại nổi giữa vùng nội dung, cao theo nội dung, trần `80dvh`, cuộn trong thân (`FE-RSP-02`, `FE-RSP-22/23`).
- [ ] Nút **Sao chép tình trạng** cho ra đúng các dạng chuỗi ở §5.2 (kèm trạng thái nhận phòng).
- [ ] Given ô `DA_BAN` chưa nhận phòng, Then ô hiện `Chờ nhận` (hoặc `Quá giờ N′` khi quá `CI_QUA_GIO_PHUT`); đã nhận ⇒ `Đang ở HH:MM`; đã trả ⇒ `Đã trả HH:MM` (`TON-21`). BE là nguồn duy nhất của các nhãn này. Ô **không** ghi tên khách — tên chỉ có ở panel chi tiết.
- [ ] Given ô `DA_BAN` **chưa check-in** (`CHUA_NHAN`/`QUA_GIO`), Then ô nền **hổ phách**; đã nhận ⇒ nền **xanh dương**; đã trả ⇒ nền **đỏ nhạt**; ô `VO_HIEU` nền gạch ngang; chú giải dưới lưới có đủ **7 mục** Trống / Chờ nhận / Đang ở / Đã trả / Giữ chỗ / Không bán / **Vô hiệu** (`TON-25`, `VH-07`).
- [ ] Given panel chi tiết mở ở **≥ 2560px**, Then có vách kéo giãn giữa lưới và panel: kéo chuột/cảm ứng hoặc phím `←`/`→` đổi bề rộng trong 300–720px, double-click về 380px, tải lại trang nhớ đúng bề rộng; **dưới 2560px không có vách**, panel là popup nổi (`TON-25`).
- [ ] Panel chi tiết **không** hiện số phòng vật lý ở dòng trạng thái nhưng vẫn có dòng **Số phòng vật lý của đơn** và câu cảnh báo lỗi cấu hình (`TON-25`).
- [ ] Given mở panel ô `DA_BAN` chưa nhận, Then có nút **Nhận phòng**; bấm ⇒ hộp thoại nhận phòng mở đúng suất (hỏi `GET /api/le-tan?q=<hdks_ma>&ngay=<ngày>`, khớp `don_vi`); nhận xong ô đổi `Đang ở`, panel và bảng dịch vụ nạp lại.
- [ ] Given ô ở **ngoài cửa sổ nhận phòng** (`CHUA_TOI`/`QUA_GIO_RA`), Then panel hiện dòng **Cửa sổ nhận phòng** màu đỏ, nút **Nhận phòng** xám + câu lý do; nút **disabled** nên bấm không mở hộp thoại và không gọi API. Panel đọc `nhan_tu`/`nhan_den`/`nhan_duoc`/`ly_do_khoa` của `GET /api/ton-phong-ks/chi-tiet` (`TON-26`, `CI-30`); nhãn/màu ô lưới không đổi.
- [ ] Given panel ô `DANG_O`, Then **Trả phòng** + **Huỷ nhận phòng**; panel ô `DA_TRA` có **Huỷ trả phòng**; ô `TRONG`/`GIU_CHO`/`KHONG_BAN`/`LOI_CAU_HINH`/`VO_HIEU` **không** có nút thao tác lễ tân (ô `VO_HIEU` có khối **Bán phòng** riêng — `VH-07`).
- [ ] Given `xem=danh-sach`, Then trang vẽ 8 thẻ tổng quan suất, bộ lọc `s_*`, bảng suất và tick nhiều suất nhận/trả hàng loạt; chuyển về `xem=luoi` (hoặc bỏ `xem`) thì bộ lọc + trang của **lưới** vẫn như trước (`TON-22`).
- [ ] Given `xem=dich-vu`, Then trang chỉ vẽ tab **Nhận dịch vụ** (`KhuDichVu`): thẻ tổng quan, bảng dòng dịch vụ, **Nhận 1**/**Huỷ** và hộp thoại nhận nhiều lượt chạy đúng như `/hotel/le-tan`; không vẽ dải ngày, lưới/suất phòng hay bảng tồn dịch vụ. Chuyển về `xem=luoi`/`xem=danh-sach` vẫn giữ nguyên bộ lọc + trang của hai chế độ phòng.
- [ ] Ô lưới và panel chi tiết **không** hiện chữ “trần” nhưng dải cảnh báo cấu hình vẫn dựa trên `tran` (`TON-24`).
- [ ] Trang dùng được 320→3440px, không cuộn ngang trang; ≥ 2560px hiện 2 panel; route lazy + skeleton.
- [ ] Popup chi tiết ô **nổi giữa vùng nội dung** (dưới 2560px), cao **theo nội dung** (trần `80dvh`, mobile `88dvh`), không kéo hết chiều cao màn hình khi ô chỉ có 2 dòng; đóng bằng `Esc` và nút ✕.
- [ ] Given bấm tên phòng `AA.104` (phòng con của `P0000044`), Then thẻ xem trước hiện thông tin công khai của `P0000044` (ảnh chính, loại phòng, sức chứa, diện tích, tiện nghi, **giá từ**); bấm thẻ mở `/phong/P0000044` ở **tab mới** (`TON-27`). Rê chuột 400ms cũng mở thẻ nhưng tự đóng khi rời; bấm tên phòng thì **ghim** thẻ, đóng bằng bấm ra ngoài hoặc `Esc`.
- [ ] Given phòng **chưa duyệt** (hoặc phòng đại diện không có trang công khai ⇒ `404`), Then thẻ vẫn hiện thông tin có sẵn nhưng nút mở bị **khoá** + câu lý do, **không** điều hướng (`TON-27`).
- [ ] Thẻ xem trước nằm trọn trong màn hình 320→3440px (không tràn mép, cuộn trong thẻ), không làm trang cuộn ngang; lưới không đổi bố cục.
- [ ] Given vô hiệu **phòng đại diện** `P0000044` (cả phòng), Then mọi phòng con lên ô `VO_HIEU` ở **mọi** khung giờ + nhãn `Vô hiệu theo nhóm`, thẻ tổng quan tăng `phong_vo_hieu`, khách không còn thấy nhóm (`VH-02`, `VH-03`, `VH-07`).
- [ ] Given vô hiệu **một khung giờ** của phòng đại diện, Then chỉ các ô của đúng khung giờ đó `VO_HIEU` (cả nhóm), các khung giờ khác vẫn `TRONG`; dòng phòng ghi `Nghỉ 1/5 khung giờ` (`VH-09`, `VH-11`).
- [ ] Given vô hiệu **một phòng vật lý**, Then chỉ ô của phòng đó `VO_HIEU` ở đúng khung giờ đã chọn; panel ghi “Chỉ phòng … nghỉ khung giờ này; các khung giờ khác vẫn bán bình thường.”; các phòng khác vẫn `TRONG`.
- [ ] Given còn đơn từ hôm nay của đúng khung giờ định vô hiệu, When bấm **Vô hiệu khung giờ này**, Then `409` kèm ngày + khung giờ + mã đơn, toast hiện nguyên message; không dòng `TTP04` nào được ghi (`VH-04`, `VH-12`).
- [ ] Given vô hiệu lần hai cùng phạm vi, Then `200` + message “Khung giờ … đang ở trạng thái vô hiệu” / “Phòng đang ở trạng thái vô hiệu”, không nhân đôi dòng.
- [ ] Given mở lại phòng đại diện, Then nhóm bán lại nhưng phòng con đang vô hiệu **riêng** vẫn `VO_HIEU`; mở lại phòng con khi đại diện đang vô hiệu ⇒ `409` (`VH-06`). Mở lại **một khung giờ** chỉ mở đúng khung giờ đó.
- [ ] Given mọi phòng vật lý của nhóm vô hiệu ở **mọi** khung giờ nhưng đại diện vẫn bật, Then đầu trang lưới có cảnh báo **cam** `tat_ca_vo_hieu` “hết phòng ở cả N khung giờ”, không dùng dải đỏ của lỗi cấu hình; vô hiệu **một vài** khung giờ **không** sinh cảnh báo (`VH-05`, `VH-07`, `VH-10`).
- [ ] Nút **Vô hiệu** / **Mở lại** đủ 44px, xếp 1 cột ở 320px và 2 cột từ `sm`; không làm trang cuộn ngang 320→3440px.
- [ ] `npm test` (backend) và `npm run build` (frontend) qua; eslint các file FE đã sửa exit 0.

## §11. Chênh lệch với code hiện tại

- Hiện **chưa có** khái niệm phòng vật lý theo đơn: đơn chỉ trỏ phòng đại diện + `soluong`, `phong_ton_ngay` đếm trên đại diện. Bảng `phong_da_dat` + gán khi đặt là phần mới hoàn toàn.
- Chưa có màn tra cứu nào của khách sạn trả lời “phòng nào trống”; `UC-KS-PHONG-02` chỉ liệt kê phòng để quản lý.
- Chưa có API đọc nhiều dịch vụ cùng lúc (`/api/dich-vu-ks/:id/ton` chỉ một dịch vụ), nên thêm `GET /api/ton-dich-vu-ks`.
- `huyDonQuaHan` hiện chỉ hoàn `ptn_daban`; đợt này thêm xoá dòng gán phòng (không đổi hợp đồng API).
- Chốt 20/12/2026 (`UC-KS-VOHIEU-01`): màn tra cứu **không còn** “chỉ đọc” — thêm **vô hiệu / mở lại phòng** ngay trên panel chi tiết ô. `phong` không có cột trạng thái hoạt động nên dùng mã `TTP04` của `chi_tiet_tt_phong`; repo không có seed `trang_thai_phong` ⇒ cần migration **dữ liệu** `049` (chỉ DML). Không đổi cấu trúc CSDL, không đổi hình dạng hợp đồng `/api/ton-phong-ks`: lưới thêm `vo_hieu*` theo ô + `so_khung_gio*` ở dòng phòng, chi tiết ô thêm `ca_phong`, `kg_vo_hieu*` và `so_phong_mo_ban` = số phòng mở bán của **đúng khung giờ** đang xem (`VH-09..VH-11`).
- Trần bán tách **ba** con số (`VH-05`): tổng phòng vật lý (chỉ để phát hiện `LOI_CAU_HINH`), số phòng đang mở bán (trừ phòng vô hiệu), trần thực tế = `min(trần khai, số phòng mở bán)`.
- Dải ngày chọn theo cửa sổ 60 ngày của `UC-KH-DATPHONG-03` (hôm nay..+59), không xem được ngày quá khứ.
- Dòng tiêu đề nhóm **không** hiển thị “còn X/Y · giữ Z” như bản thảo ban đầu: mỗi khung giờ có số trống khác nhau nên con số đó gây hiểu nhầm; thay bằng tên nhóm + số phòng + dải số phòng.
- **Điều kiện dữ liệu trước khi kiểm**: từ 17/12/2026 mọi nhóm đều khai `so_luong` **≤** số phòng vật lý (`P0000019` đã sửa 11 → 10), nên màn tra cứu **không còn** cảnh báo `LOI_CAU_HINH`. Muốn kiểm cảnh báo / kẹp trần thì tạm tăng `so_luong` một dòng giá rồi dọn lại sau khi kiểm; AI không tự sửa dữ liệu thật ngoài phạm vi UC đã duyệt.
- Trước 18/12/2026 màn này **chỉ đọc** (`TON-19` bản cũ): muốn nhận/trả phòng phải mở `/hotel/le-tan` ở tab khác. Nay trang tra cứu đảm nhận luôn nghiệp vụ lễ tân (`TON-22`, `TON-23`); trang lễ tân **giữ nguyên** và chạy song song, không sửa giao diện.
- Ô `DA_BAN` trước chỉ hiện `Đã bán` + tên khách; nay hiện thêm **trạng thái nhận phòng** (`TON-21`). Payload `/api/ton-phong-ks` và `/chi-tiet` thêm trường nhưng **không bỏ** trường cũ — FE bản cũ vẫn đọc được.
- Bỏ chữ “trần” khỏi ô và panel (`TON-24`); `tran` vẫn nằm trong payload/query vì dải cảnh báo cấu hình dựa vào nó.
- Ô `DA_BAN` trước dùng chung nền hồng cho mọi trạng thái con; nay chia theo trạng thái: **chưa nhận / quá giờ = hổ phách**, **đang ở = xanh dương**, **đã trả = hồng**; chú giải dưới lưới tách thành 6 mục (`TON-25`) để lễ tân đọc nhanh tình trạng phòng.
- Tên khách **không** còn trên ô lưới (trước in bằng `rutGonTen`): tên chỉ có ở panel chi tiết; payload `ten_khach` vẫn giữ nên không phá hợp đồng API.
- Panel cạnh lưới ở ≥ 2560px trước **cố định 380px**; nay kéo giãn 300–720px và nhớ bề rộng bằng `localStorage` (`TON-25`), dùng lại `useColumnResize` sẵn có của màn Phòng – Tầng. Dưới 2560px vẫn là popup nổi `92vw × 88dvh`.
- Chốt 18/12/2026 (`TON-26`, `CI-30`): chi tiết ô trả thêm **cửa sổ nhận phòng** (`nhan_tu`, `nhan_den`, `nhan_duoc`, `ly_do_khoa`), panel hiện dòng **Cửa sổ nhận phòng** và **khoá nút Nhận phòng** khi ngoài cửa sổ. Chỉ thêm trường, không đổi `trang_thai`/`nhan_trang_thai`/`tre_phut` nên lưới giữ nguyên nhãn/màu; không đổi CSDL/route.
- Chốt 18/12/2026 (đợt 3 — `TON-27`): tên phòng trên lưới trước chỉ là chữ, nay là **nút mở thẻ xem trước** kiểu trang khách (ảnh, loại, sức chứa, diện tích, tiện nghi, giá từ) và **bấm thẻ mở `/phong/:phongMa` ở tab mới**. Không thêm endpoint/CSDL: thẻ dùng lại `GET /api/cong-khai/phong/:phongMa?soNgay=1` của trang khách, phòng con đọc theo `phong_ban_ma`.
- Chốt 18/12/2026 (đợt 3 — `TON-28`): panel chi tiết ô trước chỉ ghi **số khách + tên người đại diện**; nay hiện **từng khách lưu trú của đúng suất** với đủ 7 trường khai lúc check-in và cảnh báo khi số khai nhận phòng lớn hơn số đã khai. Chỉ **đọc thêm** bảng `checkin_khach` (đã có từ migration `039`) qua `toKhachItem`; **không** thêm bảng/cột/endpoint, không đổi `trang_thai`/`nhan_trang_thai`.

## §12. Câu hỏi mở

- Không có. Đã chốt 16/12/2026: phòng vật lý; đại diện không phải phòng vật lý; gán tự động khi đặt; chọn hạt nhân lâu chưa dùng + mở rộng kề (cùng tầng, số liền); đo “lâu chưa dùng” bằng ngày trả phòng gần nhất; bắt buộc cùng phòng suốt đơn; giao giờ ⇒ chặn; huỷ/quá hạn ⇒ xoá dòng gán; giữ `ptn_daban` làm nguồn “đã bán”; tự làm mới 20 giây; dùng chung role `hotel`.
- Chốt 17/12/2026: trần bảng giá **lớn hơn** số phòng vật lý chỉ còn **cảnh báo** (`LOI_CAU_HINH`); trần bán thực tế bị kẹp về số phòng vật lý nên đơn không còn `409` cấu hình.
- Chốt 18/12/2026 (`TT-03`): phiên giữ chỗ chỉ **2 phút** và **không** có trong **Đơn đặt phòng**; lưới tồn phòng là nơi duy nhất khách sạn thấy ô `GIU_CHO` đang giữ.
- Chốt 18/12/2026: trang tra cứu có **hai chế độ xem** (lưới mặc định | danh sách suất) và **đảm nhận luôn nghiệp vụ lễ tân** — nhận/trả/huỷ nhận/huỷ trả ngay từ panel chi tiết ô, hộp thoại dùng đúng `GET /api/le-tan`; trang `/hotel/le-tan` giữ nguyên, chạy song song. Mỗi chế độ một dải thẻ + một bộ khoá URL riêng; bỏ chữ “trần” khỏi giao diện nhưng giữ `tran` trong payload.
- Chốt 18/12/2026 (đợt 2, sau khi xem giao diện): ô đã bán chia **màu theo trạng thái con** — chưa nhận / quá giờ **hổ phách**, đang ở **xanh dương**, đã trả **hồng**; chú giải dưới lưới 6 mục. **Bỏ tên khách khỏi ô**, tên chỉ có ở panel; bỏ dòng “N phòng vật lý” cạnh huy hiệu trạng thái trong panel (giữ **Số phòng vật lý của đơn** và câu cảnh báo lỗi cấu hình); panel cạnh lưới ở **≥ 2560px kéo giãn được 300–720px**, mặc định 380px, nhớ bằng `localStorage` (`hotel:tra-cuu-chi-tiet-width`), có phím `←`/`→` và double-click về mặc định.
- Chốt 18/12/2026 (đợt 3): tên phòng trong lưới mở **thẻ xem trước** kiểu trang khách (rê 400ms hoặc bấm; bấm thì ghim thẻ) và **bấm thẻ mở trang phòng công khai ở tab mới**; phòng chưa duyệt/chưa có trang công khai thì khoá nút mở + ghi lý do (`TON-27`).
- Chốt 18/12/2026 (đợt 3, sau khi xem panel): **chi tiết ô phải hiện đủ thông tin từng khách đang lưu trú** của suất — không chỉ số khách + người đại diện — gồm 7 trường khai lúc check-in; thiếu khai thì ghi rõ, khai nhận nhiều hơn đã khai thì cảnh báo (`TON-28`).
- Chốt 18/12/2026 (đợt 4): lưới **phân trang theo nhóm phòng** thay vì theo dòng phòng vật lý — trang nhận các nhóm liên tiếp tới khi đủ `pageSize` rồi lấy **trọn** nhóm nên không mất dòng phòng vật lý của nhóm; `meta` thêm `so_nhom`, `totalPages` tính theo nhóm, `total` vẫn là số phòng khớp lọc; nhóm vào trang khi có ≥ 1 phòng khớp nhưng hiện **đủ** phòng kèm cờ `khop_loc`; footer ghi `21 phòng · 7 nhóm`; chế độ `xem=danh-sach` giữ nguyên (`TON-29`).
- Chốt 18/12/2026 (đợt 5): **bảng “Dịch vụ còn chỗ” làm giống phòng** — tên dịch vụ là nút mở **thẻ xem trước** (rê 400ms, bấm ghim) và **hộp thoại chi tiết tại chỗ** trong `/hotel/tra-cuu-phong`; chỉ làm cho bảng ở trang tra cứu, không đụng tab dịch vụ lễ tân hay trang quản lý; dữ liệu lấy API hotel-only sẵn có, **không đổi hợp đồng** `GET /api/ton-dich-vu-ks`, không endpoint/CSDL/thư viện mới (`TON-30`).
- Chờ người dùng: chạy migration `029` (file `030` chỉ còn ý nghĩa với dữ liệu cũ — DB hiện tại không có phòng P0000140).
- Chốt 20/12/2026 (`UC-KS-VOHIEU-01`): vô hiệu phòng bằng `TTP04` của `chi_tiet_tt_phong` (một dòng mỗi khung giờ, hiệu lực từ hôm nay tới `9999-12-31`); vô hiệu phòng đại diện thì phòng con **kế thừa bằng truy vấn**; mở lại chỉ xoá dòng của đúng phòng; chặn khi còn đơn từ hôm nay (`409` nêu ngày + khung giờ + mã đơn); tất cả phòng vật lý vô hiệu thì nhóm vẫn hiện với khách nhưng `con_lai = 0` (cảnh báo cam ở lưới nội bộ); mã `TTP04` bảo vệ không cho sửa/xoá ở màn Quản lý Trạng thái phòng.
