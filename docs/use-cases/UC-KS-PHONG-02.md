# UC-KS-PHONG-02 — Khách sạn quản lý tất cả phòng theo cây Khu → Tầng

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-PHONG-02` |
| Actor | `khachsan` |
| API | `GET /api/phong/thong-ke-khu` (số đếm theo khu/tầng), `GET /api/phong/page?khuMa&tangStt&dmpMa&q&gomNhom&page&pageSize` (danh sách), `GET /api/phong/bulk-gia/summary?phongMas=P1,P2` (khung giờ + giá đang mở của phòng đã chọn), `POST /api/phong/bulk-gia` (cập nhật bảng giá mặc định hàng loạt), `GET /api/tien-nghi-phong/summary?phongMas=P1,P2` (số phòng đã có từng tiện nghi), `POST /api/tien-nghi-phong/bulk-rooms` (thêm nhiều tiện nghi cho nhiều phòng) |
| Màn hình | `/hotel/quan-ly-tat-ca-phong` — route lazy `QuanLyTatCaPhong` |
| Quy tắc liên quan | `BE-AUTH-10`, `BE-BR-05`, `API-07`, `PERF-07`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `E2E-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn duyệt toàn bộ phòng của mình theo **cây Khu → Tầng** ở cột trái và xem danh sách phòng của phạm vi đang chọn ở cột phải, kèm tick chọn phòng đại diện/độc lập để sửa bảng giá và tiện nghi hàng loạt.

## §2. Tiền điều kiện

- Đăng nhập role `khachsan`; `ks_ma` lấy từ token (`getHotelId`), không nhận từ client (`BE-AUTH-10`).
- Khách sạn có ít nhất một khu; khu/tầng/phòng thuộc đúng `ks_ma`.
- Bảng `phong`, `tang`, `khu`, `chi_tiet_tt_duyet_phong` đã có dữ liệu; **không đổi schema, không migration**.

## §3. Hậu điều kiện

- Cột trái là cây **Khu → Tầng**: mỗi khu hiện tên + tổng số phòng; khu đang chọn mở danh sách tầng, mỗi tầng hiện số phòng và số phòng **chờ duyệt**; có mục **Tất cả phòng** và **Tất cả tầng**.
- Số đếm lấy từ `GET /phong/thong-ke-khu`, tính theo **trạng thái duyệt hiệu lực**: phòng vật lý kế thừa trạng thái phòng đại diện cùng `nhom_phong_ma`.
- Cột phải chỉ tải danh sách của khu/tầng đang chọn, **phân trang phía server theo mục** (`gomNhom=true`; mặc định 20, tối đa 100 **mục**), tìm theo tên qua `q`, lọc theo hạng phòng qua `dmpMa`.
- Danh sách vẫn hiện **cả phòng vật lý** (có ổ khóa, không tick được) để người dùng thấy đủ phòng của nhóm; chỉ phòng đại diện hoặc phòng độc lập được tick.
- Chỉ coi là **phòng vật lý** khi nhóm thực sự có phòng đại diện; nhóm còn `nhom_phong_ma` nhưng không có đại diện (dữ liệu cũ) hiển thị như **phòng độc lập**, tick được.
- Một **mục** là một nhóm đại diện + toàn bộ phòng con, hoặc một phòng độc lập. Mỗi trang trả **trọn mục** nên nhóm không bị cắt ngang trang; tiêu đề nhóm ghi `<số phòng của nhóm> phòng`.
- Bộ lọc `q`/`dmpMa` chỉ quyết định **mục** nào xuất hiện (mục có ít nhất một phòng khớp); mục đã xuất hiện thì trả đủ phòng bên trong, không cắt bớt.
- Đại diện thuộc khu/tầng **khác phạm vi đang xem** (dữ liệu nhóm khác tầng) được ghi rõ "Đại diện ở Tầng X" hoặc "Đại diện ở Khu Y · Tầng X"; cùng phạm vi thì **không** gắn nhãn. Không còn thẻ đại diện "ghim" ghép tay từ `dai_dien_*`.
- Đổi khu/tầng/hạng phòng/từ khoá ⇒ xoá lựa chọn đang tick và về trang 1 (`FE-PAG-05`).
- Tick chọn rồi sửa hàng loạt: `POST /phong/bulk-gia` cho bảng giá; với tiện nghi dùng popup chọn nhiều tiện nghi giống hộp thoại tạo phòng (`TienNghiPickerModal`, chế độ `bulk`), nhãn mỗi card là `x/N phòng`; card đủ `N/N` ghi **Đủ N/N** và bị khoá, card có một phần (`M/N`, `M < N`) vẫn tick được. Lưu qua `POST /tien-nghi-phong/bulk-rooms` (một transaction), thành công thì toast + bỏ tick + tải lại danh sách + số đếm khu/tầng.
- Thêm hàng loạt chỉ chèn cho phòng còn thiếu tiện nghi: phòng đã có cùng `tn_ma` được giữ nguyên (không nhân bản, không đổi ảnh), kết quả báo **"Đã thêm cho X/N phòng, Y phòng đã có sẵn"**.
- Bảng giá hàng loạt dùng `GET /phong/bulk-gia/summary?ngay=...` để biết **khung giờ + giá bán tại ngày áp dụng** của từng phòng đã chọn (dòng `MẶC ĐỊNH` phủ ngày đó) và **giá hẹn sau ngày đó** (`hen`); mỗi khung giờ có nhãn `x/N phòng` (đủ ghi **Đủ N/N**, chưa có ghi **Chưa phòng nào có giá**) bấm được để xem chi tiết, kèm dòng `M/N phòng hẹn giá từ dd/mm` khi có dòng hẹn. Đổi ngày áp dụng ⇒ tải lại số liệu của ngày mới nhưng **giữ nguyên giá đã nhập**. Khi nhập giá mới, chi tiết tách **Đã đúng giá** / **Sẽ đổi**.
- Lưu bảng giá dùng **cùng luật với lưu một phòng** (`planMacDinhSave`): dòng phủ ngày áp dụng ⇒ ghi đè/tách; chưa có dòng phủ mà có dòng hẹn bắt đầu sau ngày áp dụng ⇒ **chèn giá bán trước**, giữ nguyên dòng hẹn; phòng đã đúng giá tại ngày ⇒ bỏ qua (không sinh dòng lịch sử), **trừ** ca chèn trước: trùng số tiền vẫn phải chèn. Chỉ đóng/ghi đúng khung giờ được sửa, kết quả báo **"Đã cập nhật X/N phòng, Y phòng được thêm giá bán trước, Z phòng đã có giá này"**.
- **Luật chặn duy nhất:** `ngayApDung` **trước hôm nay** ⇒ chặn **cả lô** bằng `422`, message nêu ngày hôm nay; phòng chỉ hẹn giá tương lai **không còn** bị chặn. Phòng vật lý được quy về phòng đại diện khi so sánh/ghi giá.
- `so_luong` (trần bán) của phòng đại diện = **số phòng con của nhóm** (`expandRoomList` trả cả đại diện nên phải trừ chính nó), cùng công thức với `saveGiaMacDinh`/`getCauHinhGia`; phòng con luôn ghi `1`. Nhóm 1 đại diện + 3 phòng vật lý ⇒ trần `3`, không phải `4`.
- Ảnh tiện nghi tải lên trước qua `POST /phong/upload-image`; mỗi tiện nghi tối đa 10 ảnh, một ảnh chính. Giới hạn một lần lưu: **200 phòng × 50 tiện nghi**; vượt ⇒ `422` (`VALIDATION_ERROR`).
- Phòng vật lý được quy về phòng đại diện của nhóm trước khi ghi; tiện nghi của phòng vật lý đọc ké của đại diện.
- Thêm/xoá tiện nghi chỉ đưa phòng **Đã duyệt** (`TTDP03`) về **Chờ duyệt** (`TTDP02`) kèm lý do; phòng **Chưa gửi duyệt** (`TTDP01`), đang **Chờ duyệt** (`TTDP02`), **Đình chỉ** (`TTDP04`) hoặc chưa có dòng trạng thái giữ nguyên (chốt 17/12/2026).
- Endpoint cũ `POST /api/phong/bulk-tien-nghi` (`bulkUpdateTienNghi`) vẫn giữ trong backend cho client cũ nhưng giao diện không còn dùng.
- Dưới `lg` (1024px): cây Khu → Tầng gập trong nút **Khu & Tầng** phía trên danh sách; mở/đóng bằng nút, không có cuộn ngang.
- Bộ lọc hạng phòng + tìm kiếm xếp dọc dưới `xl` (1280px), xếp ngang từ `xl`; ô tìm kiếm luôn co giãn hết hàng, không có trần px.
- Lưới thẻ phòng: 1 cột (< 640px, và 1024–1279px do panel phải hẹp), 2 cột (640–1023px, 1280–1535px), 3 cột (1536–1919px), 4 cột (1920–2559px), 5 cột (≥ 2560px) — ultrawide tăng số cột, không tăng cỡ chữ.

## §4. Dữ liệu vào

`GET /api/phong/thong-ke-khu`: không có tham số; `ks_ma` lấy từ token.

`GET /api/phong/page`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `khuMa` | chuỗi | Không | ≤ 10 ký tự, khu thuộc khách sạn đang đăng nhập |
| `tangStt` | chuỗi | Không | ≤ 10 ký tự, tầng thuộc khách sạn đang đăng nhập |
| `dmpMa` | chuỗi | Không | ≤ 10 ký tự |
| `q` | chuỗi | Không | trim, ≤ 50 ký tự, tìm theo `phong_ten` hoặc `phong_so` |
| `page` / `pageSize` | số | Không | mặc định 1 / 20; `pageSize` kẹp ≤ 100 (`API-07`) |
| `gomNhom` | boolean | Không | `true` ⇒ phân trang theo **mục** (nhóm đại diện + phòng con, hoặc phòng độc lập); thiếu/`false` ⇒ phân trang theo dòng (trang tầng, cột chọn phòng) |

`GET /api/phong/bulk-gia/summary?phongMas=P0000131,P0000132&ngay=2026-12-17`: trả khung giờ của khách sạn + **giá bán tại `ngay`** (mảng `gia`) + **giá hẹn sau `ngay`** (mảng `hen`) của từng phòng đại diện. Bỏ `ngay` ⇒ lấy hôm nay.

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phongMas` | chuỗi | Có | Danh sách mã phòng phân cách dấu phẩy (hoặc mảng/JSON), mỗi mã ≤ 10 ký tự, không trùng, tối đa **200** mã, tất cả thuộc `ks_ma` trong token (thiếu mã nào ⇒ `404`) |
| `ngay` | `YYYY-MM-DD` | Không | Ngày cần đọc giá; sai định dạng ⇒ `422`; bỏ trống ⇒ hôm nay |

`POST /api/phong/bulk-gia`:

```json
{
  "phongMas": ["P0000131", "P0000132"],
  "dataArray": [
    { "kg_ma": "KG00000001", "gp_giathue": 550000 },
    { "kg_ma": "KG00000002", "gp_giathue": 750000 }
  ],
  "ngayApDung": "2026-12-20"
}
```

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phongMas` | mảng chuỗi | Có | 1–200 mã, không trùng, mỗi mã ≤ 10 ký tự, tất cả thuộc `ks_ma` |
| `dataArray` | mảng | Có | Ít nhất 1 khung giờ; `kg_ma` không trùng và thuộc `ks_ma`; `gp_giathue` > 0 |
| `ngayApDung` | `YYYY-MM-DD` | Có | **Từ hôm nay trở đi**; trước hôm nay ⇒ `422` chặn cả lô. Phòng đang hẹn giá tương lai vẫn lưu được (chèn giá bán trước, giữ dòng hẹn) |

`GET /api/tien-nghi-phong/summary`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phongMas` | chuỗi | Có | Danh sách mã phòng phân cách dấu phẩy (hoặc mảng), mỗi mã ≤ 10 ký tự, không trùng, tối đa **200** mã, tất cả thuộc `ks_ma` trong token |

`POST /api/tien-nghi-phong/bulk-rooms`:

```json
{
  "phongMas": ["P0000131", "P0000132"],
  "amenities": [
    {
      "tn_ma": "TNC001",
      "images": [
        { "link": "/uploads/tiennghi_phong/tnp-xxx.png", "mota": "Ảnh chính", "anhchinh": true }
      ]
    }
  ]
}
```

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phongMas` | mảng chuỗi | Có | 1–200 mã, không trùng, mỗi mã ≤ 10 ký tự |
| `amenities` | mảng | Có | 1–50 tiện nghi, `tn_ma` không trùng trong cùng lần lưu |
| `amenities[].images` | mảng | Không | ≤ 10 ảnh/tiện nghi, `link` phải bắt đầu `/uploads/`, `mota` ≤ 255 ký tự, tối đa một `anhchinh` |

## §5. Dữ liệu ra

```json
{
  "data": [
    {
      "khuMa": "K0000001",
      "khuTen": "Khu A",
      "tangStt": "TANG000016",
      "tangTen": "01",
      "thuTu": 1,
      "tong": 20,
      "choDuyet": 0,
      "daDuyet": 7
    }
  ]
}
```

Danh sách phòng dùng lại hợp đồng `paginated` của `GET /phong/page` (`data` + `meta`), mỗi dòng có `phong_ma`, `phong_ten`, `phong_so`, `is_dai_dien`, `nhom_phong_ma`, `dai_dien_ma` (mã phòng đại diện; `null` nếu phòng độc lập hoặc nhóm mất đại diện), `dai_dien_ten` (tên phòng đại diện), `dai_dien_tang_stt`, `dai_dien_tang_ten` (tầng của đại diện), `so_phong_con`, `khu_ma`, `khu_ten`, `tang_stt`, `tang_ten`, `dmp_ten`, `ttdp_ma`, `ttdp_ten`.

Khi `gomNhom=true`, `meta.total` là **số mục** (nhóm/phòng độc lập), không phải số phòng; mỗi mục trả đủ đại diện + phòng con nên `data` có thể nhiều hơn `pageSize` dòng. Đại diện luôn đứng đầu nhóm của nó.

`GET /api/tien-nghi-phong/summary` trả `tong_phong`, danh sách phòng được chọn (`phong_ma`, `phong_ten`, sắp theo tên phòng) và danh sách `{ tn_ma, so_phong, phong_mas }` cho các tiện nghi đã có ở ít nhất một phòng. `phong_mas` là mã các **phòng được chọn** đã có tiện nghi (không phải mã phòng đại diện), dùng để vẽ chi tiết "Đã có / Chưa có":

```json
{
  "data": {
    "tong_phong": 3,
    "phong": [
      { "phong_ma": "P0000131", "phong_ten": "Deluxe1" },
      { "phong_ma": "P0000132", "phong_ten": "Deluxe2" },
      { "phong_ma": "P0000133", "phong_ten": "Deluxe3" }
    ],
    "tien_nghi": [
      { "tn_ma": "TNC001", "so_phong": 1, "phong_mas": ["P0000131"] }
    ]
  }
}
```

`POST /api/tien-nghi-phong/bulk-rooms` trả tổng hợp để FE hiện toast:

```json
{
  "data": {
    "tong_phong": 3,
    "tong_tien_nghi": 2,
    "them_moi": 4,
    "da_co": 2,
    "chi_tiet": [
      { "tn_ma": "TNC001", "so_phong_them": 2, "so_phong_da_co": 1 }
    ]
  },
  "message": "Đã thêm 2 tiện nghi cho 2/3 phòng"
}
```

`GET /api/phong/bulk-gia/summary` trả đủ dữ liệu cho hộp thoại hàng loạt trong một request. `phong` là **phòng được chọn** kèm `dai_dien_ma`; `gia` đọc theo phòng đại diện (`phong_ma` ở đây là mã đại diện):

```json
{
  "data": {
    "tong_phong": 3,
    "phong": [
      { "phong_ma": "P0000131", "phong_ten": "Deluxe1", "dai_dien_ma": "P0000131" },
      { "phong_ma": "P0000132", "phong_ten": "Deluxe2", "dai_dien_ma": "P0000131" }
    ],
    "khung_gio": [
      { "kg_ma": "KG00000001", "kg_ten": "08:30 - 10:30 2T", "kg_checkin": "08:30:00", "kg_checkout": "10:30:00" }
    ],
    "gia": [
      { "phong_ma": "P0000131", "kg_ma": "KG00000001", "gp_giathue": 500000, "gp_ngaybatdau": "2026-12-01" }
    ]
  }
}
```

`POST /api/phong/bulk-gia` trả tổng hợp để FE hiện toast (không trả lại toàn bộ danh sách):

```json
{
  "data": {
    "so_phong": 3,
    "so_cap_nhat": 2,
    "so_giu_nguyen": 1,
    "cap_nhat": [{ "phong_ma": "P0000132", "phong_ten": "Deluxe2" }],
    "giu_nguyen": [{ "phong_ma": "P0000131", "phong_ten": "Deluxe1" }]
  },
  "message": "Đã cập nhật 2/3 phòng, 1 phòng đã có giá này"
}
```

## §6. Luồng chính

1. Vào `/hotel/quan-ly-tat-ca-phong`: tải song song danh sách khu, hạng phòng và số đếm khu/tầng.
2. Tự chọn khu đầu tiên và tầng đầu tiên của khu đó; tải `GET /phong/page?khuMa&tangStt&gomNhom=true&page&pageSize`.
3. Cột phải hiện tiêu đề phạm vi (`Tầng <ten>` / `<Khu> · tất cả tầng` / `Tất cả phòng`) + 3 chip **tổng / chờ duyệt / đã duyệt** của phạm vi và số phòng đang hiển thị.
   - Mỗi trang trả trọn mục (đại diện + mọi phòng con) nên không còn thẻ đại diện ghim; đại diện khác tầng/khu của phạm vi đang xem được ghi rõ "Đại diện ở Tầng X".
   - Nhóm không còn đại diện: không gom nhóm, hiển thị như phòng độc lập.
4. Bấm một khu ở cột trái: mở danh sách tầng của khu, tự chọn tầng đầu tiên, tải lại danh sách.
5. Bấm một tầng: tải danh sách phòng của tầng; bấm **Tất cả tầng** để xem cả khu; bấm **Tất cả phòng** để bỏ lọc khu/tầng.
6. Gõ từ khoá (debounce 300ms) hoặc chọn hạng phòng: về trang 1, danh sách chỉ còn **mục có ít nhất một phòng khớp**, nhưng vẫn trả đủ phòng trong mục đó.
7. Tick phòng đại diện/độc lập: thanh sửa hàng loạt hiện số phòng đã chọn + nút **Bảng giá**, **Tiện nghi**.
8. Bấm **Bảng giá**: mở hộp thoại hàng loạt — phụ đề **"Áp dụng cho N phòng đang chọn"** + chip tên từng phòng; gọi `GET /phong/bulk-gia/summary` để có khung giờ và giá đang mở.
   - Mỗi khung giờ hiện nhãn `x/N phòng` (đủ ghi **Đủ N/N**, chưa có ghi **Chưa phòng nào có giá**) + khoảng giá hiện tại (`500.000 đ` hoặc `450.000 – 600.000 đ`). Bấm nhãn mở popover chi tiết portal ra `body`, kẹp viewport, lật lên/xuống; `Esc`/bấm ngoài/cuộn chỉ đóng popover. Dưới 640px chi tiết hiện ngay dưới khung giờ, không cuộn ngang.
   - Nhập giá mới: chi tiết tách **Đã đúng giá (x)** / **Sẽ đổi (N−x)**, mỗi dòng `500.000 → 550.000 đ` hoặc `chưa có giá → 550.000 đ`.
   - Bấm chip tên phòng: mở khung giờ đầu tiên phòng còn thiếu giá; đủ giá nhưng khác giá đang nhập thì mở khung giờ đầu tiên sẽ đổi; đã đủ và đúng hết thì báo **"Phòng <tên> đã có giá cho tất cả khung giờ."**.
9. Bấm **Áp dụng**: gửi `POST /phong/bulk-gia` (một transaction). Phòng đã đúng giá mới được bỏ qua; chỉ khung giờ có nhập giá bị đóng dòng cũ. Thành công thì toast **"Đã cập nhật X/N phòng, Y phòng đã có giá này"**, đóng hộp thoại, bỏ tick, tải lại danh sách + số đếm.
10. Bấm **Tiện nghi**: mở popup `TienNghiPickerModal` chế độ `bulk` — banner nêu rõ bộ tiện nghi áp dụng cho cả N phòng đang chọn, kèm **chip tên từng phòng**; tải song song danh mục `GET /tien-nghi/lookup` và `GET /tien-nghi-phong/summary?phongMas=...` để vẽ nhãn `x/N phòng` + dữ liệu phòng cho popup chi tiết.
   - Bấm nhãn `x/N phòng` (hoặc **Chưa phòng nào có**, **Đủ N/N**): mở popup chi tiết chia 2 nhóm **Đã có (x)** / **Chưa có (N−x)** kèm tên phòng; bấm lại nhãn, bấm ra ngoài, cuộn lưới hoặc `Esc` để đóng (chỉ đóng chi tiết, không đóng hộp thoại). Màn hình < 640px hiện khối chi tiết ngay dưới card thay vì popup nổi.
   - Bấm **chip tên phòng** ở banner: tô sáng phòng đó trong chi tiết, mở chi tiết của tiện nghi đầu tiên phòng đó còn thiếu; nếu phòng đã đủ cả bộ tiện nghi thì báo **"Phòng <tên> đã có đủ tiện nghi."**.
11. Chọn tiện nghi (kèm ảnh nếu có), bấm lưu: ảnh tải lên `/phong/upload-image` trước, sau đó `POST /tien-nghi-phong/bulk-rooms`; thành công thì toast **"Đã thêm cho X/N phòng, Y phòng đã có sẵn"**, đóng popup, bỏ tick, tải lại danh sách + số đếm khu/tầng. Phòng đại diện đang **Đã duyệt** được đưa về **Chờ duyệt**; trạng thái khác giữ nguyên.
12. Bấm **Chi tiết** trên thẻ phòng: mở `/hotel/khu-tang/tang/:tangStt?phong=<mã>`.
13. Đổi trang/kích thước trang: giữ nguyên khu/tầng/hạng phòng/từ khoá.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Khách sạn chưa có khu | Cột trái hiện "Khách sạn chưa có khu nào."; cột phải rỗng |
| A2 | Khu chưa có tầng | Cây hiện "Khu chưa có tầng."; **Tất cả tầng** vẫn chọn được |
| A3 | Tầng chưa có phòng | Cột phải hiện "Khu/tầng này chưa có phòng nào." |
| A4 | Bộ lọc không khớp | Hiện "Không tìm thấy phòng nào phù hợp." + nút **Bỏ lọc** |
| A5 | Màn hình < 1024px | Cây gập trong nút **Khu & Tầng**, mở/đóng bằng nút, chọn xong vẫn xem được danh sách |
| A6 | Số đếm khu/tầng lỗi | Danh sách vẫn dùng được; hiện dải cảnh báo số đếm chưa tải được |
| A7 | Phòng vật lý trong trang | Hiện thẻ có ổ khóa, không tick, ghi rõ thuộc phòng đại diện nào; đại diện luôn có trong trang vì API trả trọn mục |
| A9 | Nhóm còn `nhom_phong_ma` nhưng không có phòng đại diện | Coi là phòng độc lập: tick được, không có ổ khóa/nhãn "Thuộc" |
| A8 | Sửa hàng loạt thất bại | Giữ nguyên lựa chọn, hiện lỗi từ API, không tải lại danh sách |
| A10 | Tiện nghi đã có ở một phần phòng được chọn | Card hiện `M/N phòng`, vẫn tick được; lưu chỉ chèn cho phòng còn thiếu, báo `da_co` cho phần đã có |
| A11 | Tiện nghi đã có đủ ở mọi phòng được chọn | Card ghi **Đủ N/N**, bị khoá, không tick được; muốn thêm ảnh thì vào Chi tiết phòng |
| A12 | Popup tiện nghi hàng loạt tải danh mục/summary lỗi | Hiện lỗi trong popup + nút **Thử lại**; các nút lưu bị khoá |
| A13 | Bấm nhãn `x/N phòng` / **Chưa phòng nào có** / **Đủ N/N** | Mở popup chi tiết "Đã có (x) / Chưa có (N−x)" kèm tên phòng; `Esc` chỉ đóng chi tiết, hộp thoại và lựa chọn giữ nguyên |
| A14 | Màn hình < 640px bấm nhãn tiện nghi | Chi tiết mở ngay dưới card đó (trong lưới), không tràn ngang; bấm lại nhãn hoặc `Esc` để đóng |
| A14b | Màn hình < 640px bấm nhãn khung giờ bảng giá | Chi tiết mở ngay dưới khung giờ đó, không cuộn ngang; cuộn hộp thoại không làm mất chi tiết, bấm lại nhãn hoặc `Esc` để đóng |
| A15 | Bấm chip tên phòng ở banner | Tô sáng phòng + mở chi tiết tiện nghi đầu tiên phòng đó còn thiếu; phòng đã đủ bộ tiện nghi thì chỉ hiện toast, không mở chi tiết |
| A16 | Ngày áp dụng trước hôm nay | `422`, chặn cả lô; popup giữ nguyên giá đã nhập, message nêu ngày hôm nay |
| A16b | Phòng chỉ có giá hẹn từ ngày sau ngày áp dụng | Hiện `M/N phòng hẹn giá từ dd/mm`; lưu sẽ **chèn giá bán trước**, dòng hẹn giữ nguyên; không chặn `422` |
| A17 | Bấm nhãn `x/N phòng` của một khung giờ | Popover chi tiết: chưa nhập giá ⇒ **Đã có (x) / Chưa có (N−x)**; đã nhập giá ⇒ **Đã đúng giá (x) / Sẽ đổi (N−x)**; `Esc`/bấm ngoài/cuộn chỉ đóng popover |
| A18 | Bấm chip tên phòng trong popup bảng giá | Mở khung giờ đầu tiên phòng còn thiếu giá hoặc sẽ đổi theo giá đang nhập; đủ và đúng hết thì báo **"Phòng <tên> đã có giá cho tất cả khung giờ."** |
| A19 | Tải `bulk-gia/summary` lỗi | Hiện lỗi + nút **Thử lại**, khoá nút **Áp dụng**, không có trạng thái trắng |
| A20 | Khách sạn chưa có khung giờ | Hiện hướng dẫn thêm khung giờ, khoá nút **Áp dụng** |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | `khuMa`/`tangStt` > 10 ký tự, `q` > 50 ký tự, `pageSize` sai | theo `validatePageQuery` |
| E2 | 401/403 | `UNAUTHORIZED` / `FORBIDDEN` | Thiếu/sai token, role khác `hotel` | theo `errorHandler` |
| E3 | 500 | `INTERNAL_ERROR` | Lỗi DB khi đếm/tải danh sách | Cột phải hiện lỗi; số đếm hiện cảnh báo |
| E4 | 422 | `VALIDATION_ERROR` | `phongMas` rỗng/lặp/> 200 mã, `amenities` rỗng/> 50, ảnh > 10/tiện nghi, `link` không bắt đầu `/uploads/` | Danh sách `errors` theo trường; popup giữ nguyên lựa chọn |
| E5 | 404 | `NOT_FOUND` | `phongMas` có mã không thuộc khách sạn đang đăng nhập | "Không tìm thấy phòng" — không ghi gì |
| E6 | 409 | `DUPLICATE_RESOURCE` | Hiếm: phòng đã có tiện nghi ngay trước khi ghi (đua) | Bỏ qua phòng đó và báo `da_co`; không nhân bản dòng |
| E7 | 422 | `VALIDATION_ERROR` | `dataArray` rỗng, `kg_ma` trùng/không thuộc khách sạn, `gp_giathue` ≤ 0 | Danh sách `errors` theo trường; popup giữ nguyên giá đã nhập |
| E8 | 422 | `VALIDATION_ERROR` | `ngayApDung` trước hôm nay | Chặn cả lô, message nêu ngày hôm nay `dd/mm/yyyy`; không ghi phòng nào |
| E9 | 404 | `NOT_FOUND` | `phongMas` có mã không thuộc khách sạn (body hoặc summary) | "Không tìm thấy phòng" — không ghi gì |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Model | `backend/src/models/khachsan/phongModel.js` (`countByKhuTang`, `getPage`, `getPageByGroup` — phân trang theo mục, `mapRepresentatives` — trả thêm `phong_ten`), `backend/src/models/khachsan/tienNghiPhongModel.js` (`countByRooms`, `getBulkOrderState`, `listPairsByRooms`), `backend/src/models/khachsan/giaPhongModel.js` (`listMacDinhTuNgay`, `updateMacDinhTaiNgay`, `closeMacDinhTruocNgay`, `insertMacDinh`) |
| Service | `backend/src/services/khachsan/phongService.js` (`getTreeStats`, `getPage`, `getBulkGiaSummary`, `bulkUpdateGia`), `backend/src/services/khachsan/tienNghiPhongService.js` (`getSummaryByRooms`, `bulkAddMany`) |
| Shared util | `backend/src/shared/utils/bulkGia.js` (`buildBulkGiaPlan` — thuần, có test: bỏ qua phòng đúng giá, chèn giá bán trước, tách dòng, chặn ngày quá khứ), `backend/src/shared/utils/giaMacDinh.js` (`findCoverNext` / `planMacDinhSave` / `applyMacDinhSave`), `backend/src/shared/utils/dateOnly.js` (`formatDateOnly`), `backend/src/shared/utils/duyetPhongTrangThai.js` (`phaiDuyetLaiKhiSuaTienNghi` — thuần, có test: chỉ `TTDP03` mới phải duyệt lại) |
| Controller | `backend/src/controllers/khachsan/phongController.js` (`getTreeStats`, `getPage`, `bulkGiaSummary`, `bulkUpdateGia`), `backend/src/controllers/khachsan/tienNghiPhongController.js` (`getSummaryByRooms`, `bulkAddMany`) |
| Route | `backend/src/routes/khachsan/phongRoutes.js` (`GET /phong/bulk-gia/summary`, `POST /phong/bulk-gia` khai báo trước `/:id`), `backend/src/routes/khachsan/tienNghiPhongRoutes.js` (`GET /tien-nghi-phong/summary`, `POST /tien-nghi-phong/bulk-rooms`) |
| FE Service | `frontend/src/services/khachsan/phongService.js` (`getTreeStats`, `getBulkGiaSummary`, `bulkUpdateGia`), `frontend/src/services/khachsan/tienNghiPhongService.js` (`getSummaryByRooms`, `bulkAddRooms`) |
| FE Hook | `frontend/src/hooks/usePagedList.js`, `useDebouncedValue.js` |
| FE Component | `frontend/src/components/hotel/phong/KhuTangSidebar.jsx` (mới), `PhongScopeHeader.jsx` (mới — tiêu đề phạm vi + chip đếm + bộ lọc), `PhongGrid.jsx` (mới), `PhongCard.jsx` (mới), `PhongBulkBar.jsx` (mới — thanh sửa hàng loạt), `BulkGiaModal.jsx` (bảng khung giờ hàng loạt + nhãn `x/N` + chip phòng + popover chi tiết), `BulkGiaRoomDetail.jsx` (mới — chi tiết "Đã đúng giá / Sẽ đổi"), `TienNghiPickerModal.jsx` (mới — hộp thoại chọn nhiều tiện nghi dùng chung; chế độ `bulk` thêm chip tên phòng + popup chi tiết "Đã có / Chưa có" portal ra `body`, dưới 640px hiện trong card), `BulkTienNghiModal.jsx` (luồng tiện nghi hàng loạt), `phongText.js` (mới - nhãn tầng), `frontend/src/components/common/Pagination.jsx` (thêm prop `totalLabel` để ghi đơn vị `nhóm/phòng`), `frontend/src/utils/nhanPhong.js` (mới — `nhanPhong` / `soPhongRieng` / `moTaPhong`, quy ước hiển thị *tên hiển thị* + *số phòng*) |
| FE Page | `frontend/src/pages/hotel/QuanLyTatCaPhong.jsx` |
| FE Route | `frontend/src/routes/HotelRoutes.jsx` (`quan-ly-tat-ca-phong`, đã lazy + Suspense) |

- [ ] Given phòng đã có `phong_so` khác `phong_ten`, Then thẻ phòng (lưới, cột chọn, chip hàng loạt, toast, tiêu đề panel) hiện `phong_ten` làm nhãn chính kèm **Số phòng `<phong_so>`**; dữ liệu cũ `phong_so = phong_ten` chỉ hiện một lần, không lặp.
- [x] Given mở màn khách (`/phong`, `/phong/:phongMa`), Then **không** hiện số phòng vật lý — chỉ tên hiển thị (chốt 15/12/2026).
- [ ] Given đăng nhập khách sạn, When mở trang, Then cột trái hiện đủ khu + số phòng, tự chọn khu/tầng đầu tiên, danh sách phân trang server.
- [ ] Given khu có nhiều tầng, When bấm một tầng, Then danh sách chỉ còn phòng của tầng đó, tầng được tô `bg-blue-50`, số chờ duyệt hiện đúng.
- [ ] Given bấm **Tất cả phòng**, Then bỏ lọc khu/tầng và danh sách trở về toàn khách sạn.
- [ ] Given đổi khu/tầng/hạng phòng/từ khoá, Then lựa chọn tick bị xoá và về trang 1.
- [ ] Given phòng vật lý trong trang, Then thẻ có ổ khóa, không tick được, có nhãn thuộc phòng đại diện.
- [ ] Given một nhóm có 11 phòng (1 đại diện + 10 phòng con) và `pageSize=10`, Then cả 11 phòng nằm trong **cùng một trang**, tiêu đề nhóm ghi `11 phòng`, không có thẻ đại diện ghim.
- [ ] Given lọc/tìm chỉ khớp một phòng con, Then cả nhóm của phòng đó vẫn hiện đủ (đại diện + mọi phòng con) và `meta.total` là số mục, không phải số phòng.
- [ ] Given đại diện thuộc tầng khác phạm vi đang chọn, Then thẻ có nhãn **Đại diện ở Tầng X**; cùng tầng thì không có nhãn này.
- [ ] Given nhóm không có phòng đại diện, Then phòng hiển thị như phòng độc lập, tick được và không có nhãn "Thuộc".
- [ ] Given tick nhiều phòng đại diện, When sửa bảng giá/tiện nghi hàng loạt, Then toast đúng kết quả, bỏ tick, danh sách + số đếm tải lại.
- [ ] Given nhóm 1 đại diện + 3 phòng vật lý, When lưu bảng giá hàng loạt, Then dòng giá của đại diện ghi `so_luong = 3` (không phải 4), phòng con ghi `1`; tra cứu tồn phòng thấy trần `3`.
- [ ] Given mở popup bảng giá hàng loạt, Then banner nêu số phòng + chip tên từng phòng; mỗi khung giờ có nhãn `x/N phòng` theo **giá bán tại ngày áp dụng** (đủ ghi **Đủ N/N**, chưa có ghi **Chưa phòng nào có giá**) và khoảng giá hiện tại; nhãn bấm được. Khung giờ có dòng hẹn hiện thêm `M/N phòng hẹn giá từ dd/mm`.
- [ ] Given bấm nhãn khung giờ, Then popover hiện **Đã có (x) / Chưa có (N−x)** hoặc **Đã đúng giá (x) / Sẽ đổi (N−x)** khi đã nhập giá; `Esc`/bấm ngoài/cuộn chỉ đóng popover, hộp thoại và giá đã nhập còn nguyên.
- [ ] Given màn hình < 640px, Then mỗi khung giờ là một khối, chi tiết mở ngay bên dưới, không cuộn ngang.
- [ ] Given bấm chip tên phòng, Then mở khung giờ đầu tiên phòng còn thiếu giá/sẽ đổi; đủ và đúng hết thì toast **"Phòng <tên> đã có giá cho tất cả khung giờ."**.
- [ ] Given một phần phòng đã đúng giá mới, When lưu, Then chỉ phòng thiếu/khác giá bị ghi, toast **"Đã cập nhật X/N phòng, Y phòng được thêm giá bán trước, Z phòng đã có giá này"**; khung giờ không nhập giá vẫn giữ giá cũ.
- [ ] Given các phòng được chọn chỉ có giá hẹn từ 20/12 (hôm nay 17/12), When áp dụng giá cho hôm nay, Then mỗi phòng có thêm dòng `MẶC ĐỊNH` `[17/12 .. 19/12]` với `so_luong` đúng trần nhóm, dòng 20/12 của từng phòng **giữ nguyên**, response có `so_chen_truoc` = số phòng được chèn, popup đóng và danh sách tải lại.
- [ ] Given đổi ngày áp dụng trong popup, Then số liệu `summary` tải lại theo ngày mới (nút **Áp dụng** khoá trong lúc tải), giá đã nhập ở các ô **giữ nguyên**, không nháy trắng bảng.
- [ ] Given `ngayApDung` trước hôm nay, Then `422`, không ghi phòng nào, message nêu ngày hôm nay, popup giữ nguyên giá đã nhập.
- [ ] Given `kg_ma` không thuộc khách sạn hoặc giá ≤ 0, Then `422`; Given phòng không thuộc khách sạn, Then `404`.
- [ ] Given popup bảng giá tải summary lỗi hoặc chưa có khung giờ, Then hiện lỗi + **Thử lại** / hướng dẫn thêm khung giờ, nút **Áp dụng** bị khoá.
- [ ] Given mở popup tiện nghi hàng loạt, Then banner nêu số phòng đang chọn + chip tên từng phòng; card đã có đủ ghi **Đủ N/N** và bị khoá; card chưa phòng nào có ghi **Chưa phòng nào có**; card có một phần ghi `M/N` và tick được; vùng **Đã chọn** cho thêm ảnh + đặt ảnh chính.
- [ ] Given bấm nhãn `x/N phòng`, Then popup chi tiết hiện đúng tên phòng trong 2 nhóm **Đã có (x)** / **Chưa có (N−x)**; `Esc`/bấm ra ngoài chỉ đóng chi tiết, hộp thoại và lựa chọn còn nguyên.
- [ ] Given màn hình < 640px, When bấm nhãn tiện nghi, Then chi tiết mở ngay dưới card, không cuộn ngang, tên phòng không bị cắt.
- [ ] Given bấm chip tên phòng ở banner, Then phòng được tô sáng và mở chi tiết tiện nghi đầu tiên phòng đó còn thiếu; phòng đã đủ bộ tiện nghi thì hiện toast **"Phòng <tên> đã có đủ tiện nghi."**.
- [ ] Given chọn tiện nghi đã có ở một phần phòng, When lưu, Then chỉ chèn cho phòng còn thiếu, toast ghi `X/N` thêm mới và `Y` phòng đã có; phòng đã có không bị nhân bản hay đổi ảnh.
- [ ] Given phòng đại diện đang `TTDP01`/`TTDP02`/`TTDP04` hoặc chưa có dòng trạng thái, When thêm tiện nghi hàng loạt, Then trạng thái giữ nguyên; Given phòng đang `TTDP03` (Đã duyệt), Then chuyển `TTDP02` kèm lý do **"Tự động chuyển sang chờ duyệt do có cập nhật tiện nghi."**; lưu tiếp khi đã `TTDP02` không sinh dòng trùng.
- [ ] Given vượt 200 phòng hoặc 50 tiện nghi/lần, Then `422` và popup giữ nguyên lựa chọn.
- [ ] Given popup tiện nghi lỗi tải danh mục/summary, Then hiện lỗi + **Thử lại**, không có trạng thái trắng.
- [ ] Given xem ở 320 / 375 / 768 / 1024 / 1280 / 1920 / 2560 / 3440px, Then không cuộn ngang; dưới 1024px cây gập trong nút **Khu & Tầng**.
- [ ] Given role `admin` gọi `GET /phong/thong-ke-khu`, Then `403`.
- [ ] Không đổi schema, không thêm thư viện; `npm test`, eslint, `npm run build` đều qua.

## §11. Chênh lệch với code hiện tại

- Trước đây trang dùng 3 dropdown Khu/Tầng/Hạng phòng + lưới chung; nay thay bằng cây Khu → Tầng ở cột trái, giữ nguyên danh sách thẻ và tick chọn.
- Trước đây mỗi lần đổi trang không có số đếm theo khu/tầng; nay thêm `GET /phong/thong-ke-khu` đếm một lần cho cả khách sạn, tính theo trạng thái hiệu lực (phòng vật lý kế thừa đại diện).
- Trước đây phần lớn JSX nằm trong page; nay tách `KhuTangSidebar`, `PhongGrid`, `PhongCard` để page chỉ điều phối.
- Trước đây `PhongGrid` ghim thẻ đại diện khi nhóm bị cắt ngang trang, dựng object từ `dai_dien_*` nên thẻ thiếu diện tích/hạng phòng và cùng một đại diện hiện khác nhau giữa các trang. Nay `GET /phong/page?gomNhom=true` phân trang theo **mục** và trả trọn nhóm, bỏ hẳn cơ chế ghim; đại diện khác tầng/khu mới có nhãn "Đại diện ở Tầng X" (chốt 17/12/2026).
- Trước đây sửa tiện nghi hàng loạt dùng `POST /phong/bulk-tien-nghi` (chỉ thêm/gỡ theo mã, không ảnh, không biết phòng nào đã có); nay dùng popup chọn nhiều tiện nghi + ảnh như lúc tạo phòng, đọc `GET /tien-nghi-phong/summary` để vẽ nhãn `x/N`, lưu qua `POST /tien-nghi-phong/bulk-rooms` trong một transaction và bỏ qua phòng đã có.
- `GET /tien-nghi-phong/summary` nay trả thêm danh sách phòng được chọn và `phong_mas` của từng tiện nghi (một truy vấn, phòng đại diện vẫn quy đổi) để popup chi tiết "Đã có / Chưa có" không phải gọi thêm request; hành vi `so_phong`/`tong_phong` không đổi.
- Card tiện nghi hàng loạt nay có nhãn bấm được ở mọi mức (`0/N`, `M/N`, `Đủ N/N`) và banner có chip tên phòng; trước đây card `0/N` không có nhãn nên không xem được phòng nào.
- Trước đây `BulkGiaModal` chỉ có ô giá + ngày, không biết phòng nào đã có giá; lưu thì đóng **mọi** khung giờ và chèn lại nên khung giờ để trống bị mất giá. Nay đọc `GET /phong/bulk-gia/summary?ngay=...` (giá bán tại ngày + giá hẹn), chỉ đóng đúng khung giờ có nhập giá, bỏ qua phòng đã đúng giá và hiện nhãn `x/N` + chi tiết từng phòng.
- Trước đây `bulkUpdateGia` chặn mọi trường hợp `ngayApDung` không sau ngày bắt đầu của giá đang mở, nên phòng chỉ hẹn giá tương lai **không cập nhật hàng loạt được** và gợi ý chọn ngày muộn hơn làm giá hôm nay vẫn trống. Nay dùng chung `planMacDinhSave` với lưu một phòng: chèn giá bán trước khi có dòng hẹn, ghi đè khi dòng bắt đầu đúng ngày, tách khi bắt đầu trước; chỉ chặn ngày **trước hôm nay**. Kết quả trả thêm `so_chen_truoc`.
- Trước đây thêm/xoá tiện nghi đưa **mọi** trạng thái khác `TTDP02` (kể cả `TTDP01` chưa gửi duyệt và `TTDP04` đang bị đình chỉ) về `TTDP02`; nay chỉ phòng **Đã duyệt** (`TTDP03`) mới chuyển, các trạng thái khác giữ nguyên (chốt 17/12/2026).
- Endpoint cũ `POST /api/phong/bulk-tien-nghi` (`PhongService.bulkUpdateTienNghi`) trước đây vẫn dùng điều kiện `current !== 'TTDP02'` dù tài liệu đã chốt luật mới; nay dùng `phaiDuyetLai` và ghi kèm lý do `Tự động chuyển sang chờ duyệt do có cập nhật tiện nghi.`, khớp `POST /api/tien-nghi-phong/bulk-rooms`.

## §12. Câu hỏi mở

- Không còn câu hỏi chặn. Đã chốt 13/12/2026: dùng sidebar Khu → Tầng (không accordion toàn bộ khu); vẫn hiện phòng vật lý với ổ khóa; tự chọn khu/tầng đầu tiên; số đếm là toàn bộ phòng của khu/tầng.
- Đã chốt 13/12/2026: seed Vinpearl đổi thành **6 hạng tạo hàng loạt (phòng độc lập) + 1 hạng nhóm demo** (1 đại diện + tối đa 3 phòng con cùng tầng); nhóm không có đại diện được coi là phòng độc lập; đại diện ngoài trang được ghim thẻ kèm tầng (thay bằng phân trang theo mục ngày 17/12/2026).
- Đã chốt 17/12/2026: phân trang theo **mục** (nhóm/phòng độc lập) thay vì theo dòng; `meta.total` là số mục; bộ lọc chỉ chọn mục xuất hiện, không cắt phòng trong mục; bỏ cơ chế ghim thẻ đại diện. Lý do: cùng một đại diện ở tầng A02 hiện hai kiểu (có/không nhãn "Đại diện ở Tầng A02") và thẻ ghim thiếu diện tích/hạng phòng.
- Cần chốt sau (không chặn): có thêm ảnh thumbnail phòng trong thẻ không (tăng payload); có lưu khu/tầng đang chọn vào URL để chia sẻ link không.
- Đã chốt 14/12/2026: nhãn `x/N phòng` là nút mở popup chi tiết (không phải icon riêng/khối luôn hiện); chi tiết chia **Đã có + Chưa có** chỉ kèm tên phòng; `summary` trả kèm danh sách phòng thay vì gọi thêm request; banner có chip tên phòng tương tác (mở tiện nghi còn thiếu); card `0/N` ghi **Chưa phòng nào có** và vẫn bấm được.
- Đã chốt 14/12/2026 cho bảng giá hàng loạt (bổ sung 17/12/2026): nhãn khung giờ nghĩa là **số phòng đang có giá tại ngày áp dụng** (khi nhập giá mới thì tách **Đã đúng giá / Sẽ đổi**); phòng đã đúng giá **bỏ qua, không ghi**; giữ **bảng khung giờ** thay vì lưới card; phạm vi chỉ **giá mặc định**, đợt giá đặc biệt vẫn sửa từng phòng. Ngày áp dụng chỉ chặn khi **trước hôm nay**; phòng chỉ hẹn giá tương lai được **chèn giá bán trước**, dòng hẹn giữ nguyên (cùng luật `UC-KS-PHONG-01`).
- Đã chốt 17/12/2026: thêm/xoá tiện nghi chỉ đưa phòng **Đã duyệt** về Chờ duyệt; phòng Chưa gửi duyệt, đang Chờ duyệt, Đình chỉ hoặc chưa có dòng trạng thái giữ nguyên. Từ 17/12/2026 luật này áp cho **cả ảnh phòng** (`UC-KS-PHONG-04`) và **sửa thông tin phòng** (`UC-KS-PHONG-03`), dùng chung hàm `phaiDuyetLai` (`BE-BR-05`).
