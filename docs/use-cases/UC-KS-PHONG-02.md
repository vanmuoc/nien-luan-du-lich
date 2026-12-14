# UC-KS-PHONG-02 — Khách sạn quản lý tất cả phòng theo cây Khu → Tầng

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-PHONG-02` |
| Actor | `khachsan` |
| API | `GET /api/phong/thong-ke-khu` (số đếm theo khu/tầng), `GET /api/phong/page?khuMa&tangStt&dmpMa&q&page&pageSize` (danh sách), `POST /api/phong/bulk-gia`, `GET /api/tien-nghi-phong/summary?phongMas=P1,P2` (số phòng đã có từng tiện nghi), `POST /api/tien-nghi-phong/bulk-rooms` (thêm nhiều tiện nghi cho nhiều phòng) |
| Màn hình | `/hotel/quan-ly-tat-ca-phong` — route lazy `QuanLyTatCaPhong` |
| Quy tắc liên quan | `BE-AUTH-10`, `API-07`, `PERF-07`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `E2E-01..07` |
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
- Cột phải chỉ tải danh sách của khu/tầng đang chọn, **phân trang phía server** (mặc định 20, tối đa 100), tìm theo tên qua `q`, lọc theo hạng phòng qua `dmpMa`.
- Danh sách vẫn hiện **cả phòng vật lý** (có ổ khóa, không tick được) để người dùng thấy đủ phòng của nhóm; chỉ phòng đại diện hoặc phòng độc lập được tick.
- Chỉ coi là **phòng vật lý** khi nhóm thực sự có phòng đại diện; nhóm còn `nhom_phong_ma` nhưng không có đại diện (dữ liệu cũ) hiển thị như **phòng độc lập**, tick được.
- Khi trang hiện tại có phòng vật lý mà đại diện không nằm trong trang (do phân trang hoặc khác tầng), **ghim thẻ đại diện** ở đầu nhóm, ghi rõ "Đại diện ở Tầng X" và vẫn tick/sửa được; tiêu đề nhóm ghi `số phòng đang hiển thị (gồm thẻ đại diện ghim)/tổng số phòng của nhóm`.
- Đổi khu/tầng/hạng phòng/từ khoá ⇒ xoá lựa chọn đang tick và về trang 1 (`FE-PAG-05`).
- Tick chọn rồi sửa hàng loạt: `POST /phong/bulk-gia` cho bảng giá; với tiện nghi dùng popup chọn nhiều tiện nghi giống hộp thoại tạo phòng (`TienNghiPickerModal`, chế độ `bulk`), nhãn mỗi card là `x/N phòng`; card đủ `N/N` ghi **Đủ N/N** và bị khoá, card có một phần (`M/N`, `M < N`) vẫn tick được. Lưu qua `POST /tien-nghi-phong/bulk-rooms` (một transaction), thành công thì toast + bỏ tick + tải lại danh sách + số đếm khu/tầng.
- Thêm hàng loạt chỉ chèn cho phòng còn thiếu tiện nghi: phòng đã có cùng `tn_ma` được giữ nguyên (không nhân bản, không đổi ảnh), kết quả báo **"Đã thêm cho X/N phòng, Y phòng đã có sẵn"**.
- Ảnh tiện nghi tải lên trước qua `POST /phong/upload-image`; mỗi tiện nghi tối đa 10 ảnh, một ảnh chính. Giới hạn một lần lưu: **200 phòng × 50 tiện nghi**; vượt ⇒ `422` (`VALIDATION_ERROR`).
- Phòng vật lý được quy về phòng đại diện của nhóm trước khi ghi; tiện nghi của phòng vật lý đọc ké của đại diện.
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
| `q` | chuỗi | Không | trim, ≤ 50 ký tự, tìm theo `phong_ten` |
| `page` / `pageSize` | số | Không | mặc định 1 / 20; `pageSize` kẹp ≤ 100 (`API-07`) |

`POST /api/phong/bulk-gia`: giữ nguyên hợp đồng hiện có (`bulkUpdateGia`); phòng vật lý được quy về phòng đại diện của nhóm.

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

Danh sách phòng dùng lại hợp đồng `paginated` của `GET /phong/page` (`data` + `meta`), mỗi dòng có `phong_ma`, `phong_ten`, `is_dai_dien`, `nhom_phong_ma`, `dai_dien_ma` (mã phòng đại diện; `null` nếu phòng độc lập hoặc nhóm mất đại diện), `dai_dien_ten` (tên phòng đại diện), `dai_dien_tang_stt`, `dai_dien_tang_ten` (tầng của đại diện), `so_phong_con`, `khu_ma`, `khu_ten`, `tang_stt`, `tang_ten`, `dmp_ten`, `ttdp_ma`, `ttdp_ten`.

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

## §6. Luồng chính

1. Vào `/hotel/quan-ly-tat-ca-phong`: tải song song danh sách khu, hạng phòng và số đếm khu/tầng.
2. Tự chọn khu đầu tiên và tầng đầu tiên của khu đó; tải `GET /phong/page?khuMa&tangStt&page&pageSize`.
3. Cột phải hiện tiêu đề phạm vi (`Tầng <ten>` / `<Khu> · tất cả tầng` / `Tất cả phòng`) + 3 chip **tổng / chờ duyệt / đã duyệt** của phạm vi và số phòng đang hiển thị.
   - Nhóm có đại diện ngoài trang: ghim thêm thẻ đại diện ở đầu nhóm, ghi "Đại diện ở Tầng X"; thẻ đại diện không nằm trong số phân trang nhưng tick được.
   - Nhóm không còn đại diện: không gom nhóm, hiển thị như phòng độc lập.
4. Bấm một khu ở cột trái: mở danh sách tầng của khu, tự chọn tầng đầu tiên, tải lại danh sách.
5. Bấm một tầng: tải danh sách phòng của tầng; bấm **Tất cả tầng** để xem cả khu; bấm **Tất cả phòng** để bỏ lọc khu/tầng.
6. Gõ từ khoá (debounce 300ms) hoặc chọn hạng phòng: về trang 1, danh sách chỉ còn phòng khớp.
7. Tick phòng đại diện/độc lập: thanh sửa hàng loạt hiện số phòng đã chọn + nút **Bảng giá**, **Tiện nghi**.
8. Bấm **Tiện nghi**: mở popup `TienNghiPickerModal` chế độ `bulk` — banner nêu rõ bộ tiện nghi áp dụng cho cả N phòng đang chọn, kèm **chip tên từng phòng**; tải song song danh mục `GET /tien-nghi/lookup` và `GET /tien-nghi-phong/summary?phongMas=...` để vẽ nhãn `x/N phòng` + dữ liệu phòng cho popup chi tiết.
   - Bấm nhãn `x/N phòng` (hoặc **Chưa phòng nào có**, **Đủ N/N**): mở popup chi tiết chia 2 nhóm **Đã có (x)** / **Chưa có (N−x)** kèm tên phòng; bấm lại nhãn, bấm ra ngoài, cuộn lưới hoặc `Esc` để đóng (chỉ đóng chi tiết, không đóng hộp thoại). Màn hình < 640px hiện khối chi tiết ngay dưới card thay vì popup nổi.
   - Bấm **chip tên phòng** ở banner: tô sáng phòng đó trong chi tiết, mở chi tiết của tiện nghi đầu tiên phòng đó còn thiếu; nếu phòng đã đủ cả bộ tiện nghi thì báo **"Phòng <tên> đã có đủ tiện nghi."**.
9. Chọn tiện nghi (kèm ảnh nếu có), bấm lưu: ảnh tải lên `/phong/upload-image` trước, sau đó `POST /tien-nghi-phong/bulk-rooms`; thành công thì toast **"Đã thêm cho X/N phòng, Y phòng đã có sẵn"**, đóng popup, bỏ tick, tải lại danh sách + số đếm khu/tầng.
10. Bấm **Chi tiết** trên thẻ phòng: mở `/hotel/khu-tang/tang/:tangStt?phong=<mã>`.
11. Đổi trang/kích thước trang: giữ nguyên khu/tầng/hạng phòng/từ khoá.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Khách sạn chưa có khu | Cột trái hiện "Khách sạn chưa có khu nào."; cột phải rỗng |
| A2 | Khu chưa có tầng | Cây hiện "Khu chưa có tầng."; **Tất cả tầng** vẫn chọn được |
| A3 | Tầng chưa có phòng | Cột phải hiện "Khu/tầng này chưa có phòng nào." |
| A4 | Bộ lọc không khớp | Hiện "Không tìm thấy phòng nào phù hợp." + nút **Bỏ lọc** |
| A5 | Màn hình < 1024px | Cây gập trong nút **Khu & Tầng**, mở/đóng bằng nút, chọn xong vẫn xem được danh sách |
| A6 | Số đếm khu/tầng lỗi | Danh sách vẫn dùng được; hiện dải cảnh báo số đếm chưa tải được |
| A7 | Phòng vật lý trong trang | Hiện thẻ có ổ khóa, không tick, ghi rõ thuộc phòng đại diện nào; nếu đại diện ngoài trang thì ghim thêm thẻ đại diện kèm tầng của đại diện |
| A9 | Nhóm còn `nhom_phong_ma` nhưng không có phòng đại diện | Coi là phòng độc lập: tick được, không có ổ khóa/nhãn "Thuộc" |
| A8 | Sửa hàng loạt thất bại | Giữ nguyên lựa chọn, hiện lỗi từ API, không tải lại danh sách |
| A10 | Tiện nghi đã có ở một phần phòng được chọn | Card hiện `M/N phòng`, vẫn tick được; lưu chỉ chèn cho phòng còn thiếu, báo `da_co` cho phần đã có |
| A11 | Tiện nghi đã có đủ ở mọi phòng được chọn | Card ghi **Đủ N/N**, bị khoá, không tick được; muốn thêm ảnh thì vào Chi tiết phòng |
| A12 | Popup tiện nghi hàng loạt tải danh mục/summary lỗi | Hiện lỗi trong popup + nút **Thử lại**; các nút lưu bị khoá |
| A13 | Bấm nhãn `x/N phòng` / **Chưa phòng nào có** / **Đủ N/N** | Mở popup chi tiết "Đã có (x) / Chưa có (N−x)" kèm tên phòng; `Esc` chỉ đóng chi tiết, hộp thoại và lựa chọn giữ nguyên |
| A14 | Màn hình < 640px bấm nhãn tiện nghi | Chi tiết mở ngay dưới card đó (trong lưới), không tràn ngang; bấm ra ngoài đóng chi tiết |
| A15 | Bấm chip tên phòng ở banner | Tô sáng phòng + mở chi tiết tiện nghi đầu tiên phòng đó còn thiếu; phòng đã đủ bộ tiện nghi thì chỉ hiện toast, không mở chi tiết |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | `khuMa`/`tangStt` > 10 ký tự, `q` > 50 ký tự, `pageSize` sai | theo `validatePageQuery` |
| E2 | 401/403 | `UNAUTHORIZED` / `FORBIDDEN` | Thiếu/sai token, role khác `hotel` | theo `errorHandler` |
| E3 | 500 | `INTERNAL_ERROR` | Lỗi DB khi đếm/tải danh sách | Cột phải hiện lỗi; số đếm hiện cảnh báo |
| E4 | 422 | `VALIDATION_ERROR` | `phongMas` rỗng/lặp/> 200 mã, `amenities` rỗng/> 50, ảnh > 10/tiện nghi, `link` không bắt đầu `/uploads/` | Danh sách `errors` theo trường; popup giữ nguyên lựa chọn |
| E5 | 404 | `NOT_FOUND` | `phongMas` có mã không thuộc khách sạn đang đăng nhập | "Không tìm thấy phòng" — không ghi gì |
| E6 | 409 | `DUPLICATE_RESOURCE` | Hiếm: phòng đã có tiện nghi ngay trước khi ghi (đua) | Bỏ qua phòng đó và báo `da_co`; không nhân bản dòng |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Model | `backend/src/models/khachsan/phongModel.js` (`countByKhuTang`, `getPage`, `mapRepresentatives` — trả thêm `phong_ten`), `backend/src/models/khachsan/tienNghiPhongModel.js` (`countByRooms`, `getBulkOrderState`, `listPairsByRooms`) |
| Service | `backend/src/services/khachsan/phongService.js` (`getTreeStats`, `getPage`), `backend/src/services/khachsan/tienNghiPhongService.js` (`getSummaryByRooms`, `bulkAddMany`) |
| Controller | `backend/src/controllers/khachsan/phongController.js` (`getTreeStats`, `getPage`), `backend/src/controllers/khachsan/tienNghiPhongController.js` (`getSummaryByRooms`, `bulkAddMany`) |
| Route | `backend/src/routes/khachsan/phongRoutes.js` (`GET /phong/thong-ke-khu` khai báo trước `/:id`), `backend/src/routes/khachsan/tienNghiPhongRoutes.js` (`GET /tien-nghi-phong/summary`, `POST /tien-nghi-phong/bulk-rooms`) |
| FE Service | `frontend/src/services/khachsan/phongService.js` (`getTreeStats`), `frontend/src/services/khachsan/tienNghiPhongService.js` (`getSummaryByRooms`, `bulkAddRooms`) |
| FE Hook | `frontend/src/hooks/usePagedList.js`, `useDebouncedValue.js` |
| FE Component | `frontend/src/components/hotel/phong/KhuTangSidebar.jsx` (mới), `PhongScopeHeader.jsx` (mới — tiêu đề phạm vi + chip đếm + bộ lọc), `PhongGrid.jsx` (mới), `PhongCard.jsx` (mới), `PhongBulkBar.jsx` (mới — thanh sửa hàng loạt), `TienNghiPickerModal.jsx` (mới — hộp thoại chọn nhiều tiện nghi dùng chung; chế độ `bulk` thêm chip tên phòng + popup chi tiết "Đã có / Chưa có" portal ra `body`, dưới 640px hiện trong card), `BulkTienNghiModal.jsx` (luồng tiện nghi hàng loạt), `phongText.js` (mới — nhãn tầng) |
| FE Page | `frontend/src/pages/hotel/QuanLyTatCaPhong.jsx` |
| FE Route | `frontend/src/routes/HotelRoutes.jsx` (`quan-ly-tat-ca-phong`, đã lazy + Suspense) |

## §10. Tiêu chí nghiệm thu

- [ ] Given đăng nhập khách sạn, When mở trang, Then cột trái hiện đủ khu + số phòng, tự chọn khu/tầng đầu tiên, danh sách phân trang server.
- [ ] Given khu có nhiều tầng, When bấm một tầng, Then danh sách chỉ còn phòng của tầng đó, tầng được tô `bg-blue-50`, số chờ duyệt hiện đúng.
- [ ] Given bấm **Tất cả phòng**, Then bỏ lọc khu/tầng và danh sách trở về toàn khách sạn.
- [ ] Given đổi khu/tầng/hạng phòng/từ khoá, Then lựa chọn tick bị xoá và về trang 1.
- [ ] Given phòng vật lý trong trang, Then thẻ có ổ khóa, không tick được, có nhãn thuộc phòng đại diện.
- [ ] Given đại diện của nhóm không nằm trong trang hiện tại, Then thẻ đại diện được ghim kèm nhãn **Đại diện ở Tầng X**, tick được; tiêu đề nhóm ghi `số phòng đang hiển thị/tổng số phòng`.
- [ ] Given nhóm không có phòng đại diện, Then phòng hiển thị như phòng độc lập, tick được và không có nhãn "Thuộc".
- [ ] Given tick nhiều phòng đại diện, When sửa bảng giá/tiện nghi hàng loạt, Then toast thành công, bỏ tick, danh sách + số đếm tải lại.
- [ ] Given mở popup tiện nghi hàng loạt, Then banner nêu số phòng đang chọn + chip tên từng phòng; card đã có đủ ghi **Đủ N/N** và bị khoá; card chưa phòng nào có ghi **Chưa phòng nào có**; card có một phần ghi `M/N` và tick được; vùng **Đã chọn** cho thêm ảnh + đặt ảnh chính.
- [ ] Given bấm nhãn `x/N phòng`, Then popup chi tiết hiện đúng tên phòng trong 2 nhóm **Đã có (x)** / **Chưa có (N−x)**; `Esc`/bấm ra ngoài chỉ đóng chi tiết, hộp thoại và lựa chọn còn nguyên.
- [ ] Given màn hình < 640px, When bấm nhãn tiện nghi, Then chi tiết mở ngay dưới card, không cuộn ngang, tên phòng không bị cắt.
- [ ] Given bấm chip tên phòng ở banner, Then phòng được tô sáng và mở chi tiết tiện nghi đầu tiên phòng đó còn thiếu; phòng đã đủ bộ tiện nghi thì hiện toast **"Phòng <tên> đã có đủ tiện nghi."**.
- [ ] Given chọn tiện nghi đã có ở một phần phòng, When lưu, Then chỉ chèn cho phòng còn thiếu, toast ghi `X/N` thêm mới và `Y` phòng đã có; phòng đã có không bị nhân bản hay đổi ảnh.
- [ ] Given vượt 200 phòng hoặc 50 tiện nghi/lần, Then `422` và popup giữ nguyên lựa chọn.
- [ ] Given popup tiện nghi lỗi tải danh mục/summary, Then hiện lỗi + **Thử lại**, không có trạng thái trắng.
- [ ] Given xem ở 320 / 375 / 768 / 1024 / 1280 / 1920 / 2560 / 3440px, Then không cuộn ngang; dưới 1024px cây gập trong nút **Khu & Tầng**.
- [ ] Given role `admin` gọi `GET /phong/thong-ke-khu`, Then `403`.
- [ ] Không đổi schema, không thêm thư viện; `npm test`, eslint, `npm run build` đều qua.

## §11. Chênh lệch với code hiện tại

- Trước đây trang dùng 3 dropdown Khu/Tầng/Hạng phòng + lưới chung; nay thay bằng cây Khu → Tầng ở cột trái, giữ nguyên danh sách thẻ và tick chọn.
- Trước đây mỗi lần đổi trang không có số đếm theo khu/tầng; nay thêm `GET /phong/thong-ke-khu` đếm một lần cho cả khách sạn, tính theo trạng thái hiệu lực (phòng vật lý kế thừa đại diện).
- Trước đây phần lớn JSX nằm trong page; nay tách `KhuTangSidebar`, `PhongGrid`, `PhongCard` để page chỉ điều phối.
- Trước đây `PhongGrid` gom nhóm theo trang nên nhóm thiếu đại diện trong trang bị vẽ như phòng vật lý có ổ khóa; nay API trả `dai_dien_ma`/`dai_dien_tang_*`, `PhongGrid` ghim đại diện ngoài trang và chỉ gom nhóm khi nhóm thực sự có đại diện.
- Trước đây sửa tiện nghi hàng loạt dùng `POST /phong/bulk-tien-nghi` (chỉ thêm/gỡ theo mã, không ảnh, không biết phòng nào đã có); nay dùng popup chọn nhiều tiện nghi + ảnh như lúc tạo phòng, đọc `GET /tien-nghi-phong/summary` để vẽ nhãn `x/N`, lưu qua `POST /tien-nghi-phong/bulk-rooms` trong một transaction và bỏ qua phòng đã có.
- `GET /tien-nghi-phong/summary` nay trả thêm danh sách phòng được chọn và `phong_mas` của từng tiện nghi (một truy vấn, phòng đại diện vẫn quy đổi) để popup chi tiết "Đã có / Chưa có" không phải gọi thêm request; hành vi `so_phong`/`tong_phong` không đổi.
- Card tiện nghi hàng loạt nay có nhãn bấm được ở mọi mức (`0/N`, `M/N`, `Đủ N/N`) và banner có chip tên phòng; trước đây card `0/N` không có nhãn nên không xem được phòng nào.

## §12. Câu hỏi mở

- Không còn câu hỏi chặn. Đã chốt 13/12/2026: dùng sidebar Khu → Tầng (không accordion toàn bộ khu); vẫn hiện phòng vật lý với ổ khóa; tự chọn khu/tầng đầu tiên; số đếm là toàn bộ phòng của khu/tầng.
- Đã chốt 13/12/2026: seed Vinpearl đổi thành **6 hạng tạo hàng loạt (phòng độc lập) + 1 hạng nhóm demo** (1 đại diện + tối đa 3 phòng con cùng tầng); nhóm không có đại diện được coi là phòng độc lập; đại diện ngoài trang được ghim thẻ kèm tầng.
- Cần chốt sau (không chặn): có thêm ảnh thumbnail phòng trong thẻ không (tăng payload); có lưu khu/tầng đang chọn vào URL để chia sẻ link không.
- Đã chốt 14/12/2026: nhãn `x/N phòng` là nút mở popup chi tiết (không phải icon riêng/khối luôn hiện); chi tiết chia **Đã có + Chưa có** chỉ kèm tên phòng; `summary` trả kèm danh sách phòng thay vì gọi thêm request; banner có chip tên phòng tương tác (mở tiện nghi còn thiếu); card `0/N` ghi **Chưa phòng nào có** và vẫn bấm được.
