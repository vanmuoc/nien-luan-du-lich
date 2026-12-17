# UC-KS-PHONG-01 — Khách sạn quản lý phòng theo tầng (cột chọn phòng + dashboard)

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-PHONG-01` |
| Actor | `khachsan` |
| API | `GET /api/phong/page?tangStt&chiChon=true&q&page&pageSize` (danh sách chọn), `GET /api/phong/thong-ke?tangStt` (đếm), `GET /api/phong/:id` (chi tiết + nhóm), `GET /api/phong?tangStt` (tương thích cũ), `POST/PUT/DELETE /api/phong...`, `POST /api/tien-nghi-phong/bulk` (thêm nhiều tiện nghi cùng lúc), `POST /api/phong/upload-image` (tải ảnh tiện nghi trước khi gắn), `GET /api/gia-phong/cau-hinh?phongMa` (giá mặc định đang mở + lịch sử giá + % phí sàn), `POST /api/gia-phong/mac-dinh` (lưu bảng giá mặc định của một phòng) |
| Màn hình | `/hotel/khu-tang/tang/:tangStt` — mở từ `/hotel/khu-tang`; route lazy `PhongTangPage` |
| Quy tắc liên quan | `BE-AUTH-10`, `BE-SV-04`, `BE-MD-01`, `BE-BR-05`, `API-07`, `PERF-07`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `FE-AR-01..03`, `E2E-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn chọn nhanh một phòng trong tầng ở **cột trái**, xem và cập nhật toàn bộ hồ sơ phòng (ảnh, tiện nghi, bảng giá, lịch giá, gửi duyệt, sửa, xoá) ở **dashboard bên phải**, không phải cuộn ngang tìm chip như trước.

## §2. Tiền điều kiện

- Đăng nhập role `khachsan`; `ks_ma` lấy từ token (`getHotelId`), không nhận từ client (`BE-AUTH-10`).
- Tầng `:tangStt` tồn tại và thuộc khách sạn đang đăng nhập (`PhongModel.findOwnedTang`).
- Bảng `phong`, `chi_tiet_tt_duyet_phong`, `trang_thai_duyet_phong` đã có dữ liệu; **không đổi schema của các bảng này**. Thư viện ảnh phòng dùng bảng `hinhanhphong` với migration ở `UC-KS-PHONG-04` (`005_hinhanhphong_thutu.sql`).

## §3. Hậu điều kiện

- Danh sách cột trái chỉ chứa **phòng đại diện + phòng độc lập** của tầng, phân trang server (mặc định 20, tối đa 100), tìm theo tên qua `q`.
- Ba badge thống kê (`Tổng phòng`, `Chờ duyệt`, `Đã duyệt`) phản ánh **toàn bộ phòng của tầng, kể cả phòng vật lý**, theo **trạng thái duyệt hiệu lực**: phòng vật lý lấy trạng thái của phòng đại diện cùng `nhom_phong_ma`.
- Chỉ **phòng đại diện** (hoặc phòng độc lập) có thao tác **Gửi duyệt**; phòng vật lý hiển thị trạng thái kế thừa và ghi rõ thuộc phòng đại diện nào, không có nút Gửi duyệt.
- Chỉ coi là **phòng vật lý** khi nhóm thực sự có phòng đại diện; nhóm còn `nhom_phong_ma` nhưng mất đại diện được coi là **phòng độc lập** (gửi duyệt, sửa tiện nghi trên chính nó, không trả `409`).
- **Tiện nghi, ảnh tiện nghi và ảnh phòng của phòng vật lý đều kế thừa** từ phòng đại diện cùng `nhom_phong_ma`: đọc bằng `TienNghiPhongModel.getByPhong` và `HinhAnhPhongModel.getByPhong` (tự quy về đại diện). Phòng vật lý chỉ xem, không thêm/xoá/sắp xếp tiện nghi hay ảnh phòng; API ghi trả `409`.
- **Thêm nhiều tiện nghi cùng lúc** (`POST /api/tien-nghi-phong/bulk`): hộp thoại lưới card cho chọn N tiện nghi, mỗi card tải ảnh trực tiếp (tối đa 10 ảnh/tiện nghi); ảnh upload trước qua `POST /phong/upload-image` rồi toàn bộ tiện nghi ghi trong **một transaction** — lỗi giữa chừng rollback hết. Tiện nghi đã có bị ẩn khỏi lưới và API trả `409` nếu gửi trùng; tiện nghi mới nối sau thứ tự hiện có.
- **Thêm ảnh cho tiện nghi đã gắn** (nút *+ Thêm ảnh*): hộp thoại mở ở chế độ chỉ một tiện nghi (ẩn lưới chọn) và lưu qua `POST /api/tien-nghi-phong` (multipart `images` ≤ 10 + `metadata` JSON). Service tự tính `pha_sothutu` = ảnh cuối + 1 và giữ `tn_sothutu` của khối nên ảnh mới nằm đúng cuối khối, không phá thứ tự đã xếp.
- Gửi duyệt/sửa dữ liệu bán ở phòng đại diện chỉ ghi **một** bản ghi trạng thái cho phòng đại diện; phòng vật lý không có bản ghi trạng thái riêng. Sửa **thông tin phòng**, **tiện nghi** hoặc **ảnh phòng** chỉ đưa phòng **Đã duyệt** (`TTDP03`) về **Chờ duyệt** (`TTDP02`); phòng `TTDP01`/`TTDP02`/`TTDP04` hoặc chưa có dòng trạng thái giữ nguyên (chốt 17/12/2026, `BE-BR-05`).
- **Chỉ gửi duyệt được khi hồ sơ phòng đủ 6 mục** (kiểm ở cả backend và frontend):
  1. `dmp_ma` — danh mục phòng;
  2. `ndv_ma` — ngành dịch vụ;
  3. `lp_ma` — loại phòng;
  4. **tiện nghi** — phòng đại diện có ≥ 1 dòng `tiennghi_phong`;
  5. **hình ảnh** — ≥ 1 ảnh phòng (`hinhanhphong.haphong_link` khác rỗng) **hoặc** ≥ 1 ảnh tiện nghi (`tiennghi_phong.pha_link` khác rỗng);
  6. **bảng giá** — ≥ 1 khung giờ có giá mặc định (`gp_ten_dot = 'MẶC ĐỊNH'`) đang hiệu lực tại ngày hiện tại với `gp_giathue > 0`.
- Thiếu bất kỳ mục nào: nút **Gửi duyệt** bị khoá, panel liệt kê mục còn thiếu; gọi API trực tiếp trả `422` kèm danh sách mục thiếu và **không** ghi bản ghi trạng thái.
- Phòng **chưa có dòng** `chi_tiet_tt_duyet_phong` được coi là **Chưa gửi duyệt** (`TTDP01`) nên vẫn gửi duyệt được — cùng cách `EFFECTIVE_STATUS_JOIN` và `countByKhuTang` coi `NULL` là chưa gửi (`choPhepGuiDuyet` trong `duyetPhongTrangThai.js`).
- Phòng đang xem không thuộc trang/từ khoá hiện tại vẫn hiện thành dòng ghim **Đang mở** ở đầu danh sách.
- URL giữ cả `phong` (phòng đang xem) và `phongPage`/`phongPageSize`/`q`; đổi phòng không xoá tham số phân trang.
- Thêm/sửa/gửi duyệt/xoá phòng cập nhật lại danh sách, số đếm và phòng đang xem.
- Độ rộng cột trái (240–400px) được ghi nhớ trong `localStorage` của trình duyệt.
- **Bảng giá mặc định** (hộp thoại *Cấu hình Bảng giá*, tab **Giá Mặc Định**): ô **Ngày bắt đầu áp dụng** quyết định mọi thứ. Ô giá của mỗi khung giờ được nạp theo **giá bán thật tại ngày đã chọn** (dòng `MẶC ĐỊNH` phủ ngày đó trong `lichSuGia`), không lấy giá của dòng đang mở nếu dòng đó hẹn tương lai. Khung giờ chỉ có dòng hẹn sau ngày đã chọn hiện nhãn **Chờ áp dụng từ dd/mm/yyyy · giá** và dòng cảnh báo **Chưa có giá bán từ ngày đã chọn**. Ngày áp dụng mặc định là **hôm nay theo giờ địa phương**, ô ngày có `min` = hôm nay.
- Lưu bảng giá chỉ ghi **các khung giờ có nhập giá** trong lần lưu đó; luật chọn theo **dòng phủ ngày áp dụng** (`backend/src/shared/utils/giaMacDinh.js`):
  - Chưa có dòng phủ và cũng không có dòng hẹn sau ⇒ **chèn** dòng mở từ ngày áp dụng.
  - Chưa có dòng phủ nhưng có dòng hẹn **bắt đầu sau** ngày áp dụng ⇒ **chèn giá bán trước** `[ngày áp dụng .. ngày liền trước ngày hẹn]`, **giữ nguyên** ngày bắt đầu và giá của dòng hẹn. Nhờ vậy phòng chỉ có giá hẹn 20/12 vẫn bán được từ hôm nay.
  - Dòng phủ **bắt đầu đúng** ngày áp dụng ⇒ **ghi đè số tiền**, không sinh dòng lịch sử (lưu lại trong cùng ngày là idempotent).
  - Dòng phủ **bắt đầu trước** ngày áp dụng ⇒ đóng dòng đó bằng ngày liền trước rồi chèn dòng mới, giữ nguyên ngày kết thúc cũ (nếu có).
  - **Luật chặn duy nhất:** ngày áp dụng **trước hôm nay** ⇒ `422`, không ghi gì (không sửa lịch sử giá đã bán).
- Bỏ một khung giờ khỏi bảng hoặc để trống ô giá **không** đóng giá: khung giờ đó giữ nguyên giá đang áp dụng (chỉ các khung giờ gửi lên mới bị đụng tới).
- Kết quả lưu trả số khung giờ đã chèn trước/ghi đè/tách (`so_chen_truoc`, `so_ghi_de`, `so_tach`); giao diện báo thêm **"thêm giá bán trước cho N khung giờ"** khi có chèn trước.
- Lỗi lưu bảng giá hiện **message chi tiết của trường sai** (`errors[0].message`), không chỉ câu “Dữ liệu không hợp lệ”.
- Toàn bộ phòng trong nhóm (khi sửa ở phòng đại diện) ghi trong **một transaction**: lỗi giữa chừng rollback hết.

## §4. Dữ liệu vào

`GET /api/phong/page`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `tangStt` | chuỗi | Có | ≤ 10 ký tự, tầng thuộc khách sạn đang đăng nhập |
| `chiChon` | `'true'` | Không | Chỉ trả phòng `is_dai_dien = true` hoặc `nhom_phong_ma IS NULL` |
| `q` | chuỗi | Không | trim, ≤ 50 ký tự, tìm theo `phong_ten` hoặc `phong_so` |
| `page` / `pageSize` | số | Không | mặc định 1 / 20; `pageSize` kẹp ≤ 100 (`API-07`) |

`GET /api/phong/thong-ke`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `tangStt` | chuỗi | Có | ≤ 10 ký tự, thuộc khách sạn đang đăng nhập |

`GET /api/phong/:id`: `id` ≤ 10 ký tự, phòng thuộc khách sạn đang đăng nhập.

`POST /api/tien-nghi-phong/bulk` — body JSON (ảnh đã tải qua `POST /phong/upload-image`):

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phong_ma` | chuỗi | Có | ≤ 10 ký tự, phòng thuộc khách sạn đang đăng nhập |
| `amenities[]` | mảng | Có | 1–50 phần tử, không trùng `tn_ma` trong cùng lần gửi |
| `amenities[].tn_ma` | chuỗi | Có | ≤ 10 ký tự, tồn tại trong `tien_nghi`, chưa gắn với phòng |
| `amenities[].images[]` | mảng | Không | tối đa 10 ảnh; `link` bắt đầu bằng `/uploads/` ≤ 500 ký tự; `mota` ≤ 255 ký tự; `anhchinh` boolean |

`GET /api/gia-phong/cau-hinh`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phongMa` | chuỗi | Có | ≤ 10 ký tự, phòng thuộc khách sạn đang đăng nhập |

`POST /api/gia-phong/mac-dinh` — body JSON:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phongMa` | chuỗi | Có | ≤ 10 ký tự, phòng thuộc khách sạn đang đăng nhập |
| `dataArray` | mảng | Có | ≥ 1 phần tử, mỗi phần tử `{ kg_ma, gp_giathue }`; `kg_ma` ≤ 10 ký tự; `gp_giathue` ≥ 0 (giao diện chỉ gửi khung giờ có giá > 0) |
| `ngayBatDau` | `YYYY-MM-DD` | Có | Ngày áp dụng, **từ hôm nay trở đi** (trước hôm nay ⇒ `422`); mọi luật chèn/ghi đè/tách tính theo **dòng phủ ngày này**, không theo "dòng đang mở" |

## §5. Dữ liệu ra

Danh sách (`paginated`):

```json
{
  "data": [
    {
      "phong_ma": "P0000001",
      "phong_ten": "Phòng Gia Đình 07",
      "phong_so": "AA.101",
      "is_dai_dien": true,
      "nhom_phong_ma": "GRP1712345678901",
      "so_phong_con": 3,
      "ttdp_ma": "TTDP03",
      "ttdp_ten": "Đã duyệt"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 7, "totalPages": 1 }
}
```

Thống kê:

```json
{ "data": { "tong": 12, "choDuyet": 2, "daDuyet": 9 } }
```

Chi tiết (`GET /api/phong/:id`):

```json
{
  "data": {
    "phong": { "phong_ma": "P0000001", "phong_ten": "Phòng Gia Đình 07", "phong_so": "AA.101", "ttdp_ma": "TTDP03", "...": "..." },
    "parent": null,
    "children": [{ "phong_ma": "P0000002", "phong_ten": "Phòng 08", "phong_so": "AA.102" }]
  }
}
```

Cấu hình giá (`GET /api/gia-phong/cau-hinh`):

```json
{
  "data": {
    "giaMacDinh": [
      {
        "kg_ma": "KG00000003",
        "gp_giathue": "5000000.00",
        "gp_giakhachtra": 5500000,
        "gp_ngaybatdau": "2026-12-18",
        "so_luong": 1
      }
    ],
    "cacDotGia": [],
    "lichSuGia": [],
    "chiecKhauPhanTram": 10
  }
}
```

- `gp_giathue` = giá **khách sạn nhận** (số nhập trong bảng giá).
- `gp_giakhachtra` = giá **khách trả** do BE tính sẵn bằng `shared/utils/giaKhachTra.js`
  (`GIA-01..08`, `UC-KH-GIA-01`) — cùng công thức với trang khách, **không làm tròn nghìn**.
  FE hiển thị đúng số này, không tự nhân phí; tooltip "Sàn thu" = `gp_giakhachtra − gp_giathue`.
  Có ở **cả ba** mảng `giaMacDinh`, `cacDotGia`, `lichSuGia`.

`gp_ngaybatdau` là ngày bắt đầu của **dòng đang mở** (dòng sẽ bị sửa khi lưu); lớn hơn hôm nay ⇒ giao diện ghi thêm **Chờ áp dụng từ dd/mm/yyyy · giá**. Ô giá trong hộp thoại **không** đọc số này khi ngày đã chọn chưa tới dòng hẹn: FE nạp giá bán tại ngày đã chọn từ `lichSuGia` (`giaMacDinhTaiNgay`), chưa có dòng phủ thì để trống.

Kết quả `POST /api/gia-phong/mac-dinh`:

```json
{
  "data": {
    "so_khung_gio": 2,
    "so_chen_truoc": 2,
    "so_ghi_de": 0,
    "so_tach": 0
  },
  "message": "Lưu giá mặc định thành công, đã thêm giá bán trước cho 2 khung giờ"
}
```

- `so_chen_truoc` — số khung giờ được chèn giá bán trước một dòng hẹn tương lai.
- `so_ghi_de` — số khung giờ ghi đè dòng bắt đầu đúng ngày áp dụng.
- `so_tach` — số khung giờ đóng dòng cũ rồi chèn dòng mới từ ngày áp dụng.

`so_luong` của phòng đại diện = **số phòng vật lý của nhóm** (`children.length`), không phải 1:
backend tự tính lại con số này khi đọc (`soLuongMacDinh` trong `getCauHinhGia`) và khi lưu
(`saveGiaMacDinh`), nên FE hiện sẵn trong ô **Tồn kho** ngay khi mở hộp thoại, kể cả khi phòng
chưa có dòng giá nào.

## §6. Luồng chính

1. Vào `/hotel/khu-tang/tang/:tangStt`: breadcrumb `Khu & Tầng / <Khu> / Tầng <ten>` + 3 badge thống kê lấy từ `GET /phong/thong-ke`.
2. Desktop ≥ 1024px: lưới 3 cột — **Phòng** (kéo giãn 240–400px, mặc định 260px ở `lg`, 280px từ `xl`) | **Dashboard** co giãn | **Thông tin/Thêm/Sửa** (320px ở `lg`, 380px từ `xl`); bỏ trần `max-w-[1180px]`, trang giãn hết bề ngang (`FE-RSP-03`).
3. Cột trái tải `GET /phong/page?tangStt&chiChon=true&page&pageSize&q`: ô tìm debounce 300ms (đổi từ khoá về trang 1), danh sách dòng (chấm trạng thái, tên 2 dòng, mã phòng, nhãn `Đại diện` hoặc `n phòng vật lý`), phân trang compact ở chân cột, nút **Thêm phòng**.
4. Bấm một dòng: ghi `?phong=<mã>` (giữ nguyên tham số khác), tải `GET /phong/:id` để có `{ phong, parent, children }`, dashboard hiện **thư viện ảnh phòng + ảnh tiện nghi**, tiện nghi, bảng giá, lịch giá, panel thông tin.
5. Panel thông tin liệt kê phòng vật lý của phòng đại diện; bấm một phòng vật lý cũng đổi `?phong=` và hiện dòng ghim **Đang mở** ở cột trái.
6. Đổi trang/phân trang: giữ phòng đang xem, ghim dòng nếu phòng không thuộc trang mới (`FE-PAG-05/10`).
7. Kéo vách ngăn hoặc dùng phím ←/→, Home/End để đổi độ rộng cột trái; double-click trả về 280px; giá trị lưu `localStorage`.
8. `< 1024px`: thanh sticky hiện tên phòng + trạng thái + nút **Đổi phòng (n)** mở drawer chứa đúng bộ tìm kiếm/danh sách/phân trang/Thêm phòng; Esc hoặc bấm nền để đóng.
9. Bấm **Thêm phòng**: `?phong=new`, dashboard hiện form thêm ở cột phải (3 chế độ **Hàng loạt / 1 phòng / Đại diện**, hợp đồng tại `UC-KS-PHONG-03`), cột trái giữ nguyên danh sách; lưu xong chọn phòng vừa tạo và tải lại danh sách + số đếm.
10. Sửa/gửi duyệt/xoá phòng: gọi API hiện có, sau đó tải lại phòng đang xem + danh sách + số đếm; xoá phòng cuối của trang cuối thì lùi 1 trang.
11. Panel thông tin hiện **checklist 6 mục hồ sơ** (danh mục phòng, ngành dịch vụ, loại phòng, tiện nghi, hình ảnh, bảng giá) cập nhật ngay khi thêm ảnh phòng/tiện nghi/giá; nút **Gửi duyệt** chỉ bấm được khi đủ 6 mục, dưới nút ghi rõ các mục còn thiếu.
12. Khối **Thư viện ảnh phòng** nằm phía trên mục Tiện nghi: thêm/sửa mô tả/xoá/đổi thứ tự/đặt ảnh chính (hợp đồng tại `UC-KS-PHONG-04`); gallery đầu trang gộp ảnh phòng + ảnh tiện nghi và khử trùng URL.
13. Khối **Tiện nghi phòng** có nút **Thêm tiện nghi** mở hộp thoại lưới card: tìm theo tên (không dấu vẫn khớp), bấm card để chọn nhiều tiện nghi, vùng **Đã chọn (N)** cho tải ảnh + mô tả + **Ảnh chính** + đổi thứ tự ảnh ngay trong hộp thoại; lưu một lần gọi `POST /tien-nghi-phong/bulk`. Nút **+ Thêm ảnh** trên từng khối mở lại hộp thoại ở chế độ chỉ thêm ảnh cho tiện nghi đó.
14. Bấm **Cấu hình bảng giá** mở hộp thoại nổi giữa vùng nội dung: ô **Tồn kho** của phòng đại diện hiện ngay **số phòng vật lý của nhóm** (VD 1 phòng đại diện + 3 phòng vật lý ⇒ `3`), không chờ lưu; **Lưu giá mặc định** thành công thì toast báo số khung giờ đã lưu, hộp thoại **tự đóng**, thẻ *Bảng giá phòng* và checklist hồ sơ cập nhật ngay. Lưu lỗi (`422`) thì hộp thoại **giữ nguyên** để sửa.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Tầng chưa có phòng | Cột trái hiện "Tầng chưa có phòng" + nút thêm; dashboard tự mở form thêm |
| A2 | Từ khoá không khớp | Cột trái hiện "Không tìm thấy phòng phù hợp." + nút xoá từ khoá |
| A3 | Phòng đang xem nằm ở trang khác | Ghim dòng **Đang mở** trên đầu danh sách, không đổi trang tự động |
| A4 | Phòng đang xem là phòng vật lý | Dòng ghim ghi rõ thuộc phòng đại diện nào |
| A5 | Mở link `?phong=` trực tiếp | Tải chi tiết bằng `GET /phong/:id`, không phụ thuộc trang hiện tại |
| A6 | Đổi bề rộng cửa sổ qua mốc 1024px | Cột trái chuyển giữa danh sách cố định và nút mở drawer, không mất phòng đang xem |
| A7 | `localStorage` bị chặn | Dùng bề rộng mặc định, không lỗi |
| A8 | Hồ sơ phòng thiếu mục (chưa có danh mục/ngành/loại phòng, chưa có tiện nghi, chưa có ảnh phòng lẫn ảnh tiện nghi, hoặc chưa có giá mặc định đang hiệu lực) | Checklist đánh dấu mục thiếu, nút **Gửi duyệt** bị khoá; bấm/gọi API vẫn bị chặn `422`, trạng thái phòng không đổi |
| A9 | Thêm nhiều tiện nghi cùng lúc (kèm/không kèm ảnh) | Mọi tiện nghi ghi trong một transaction theo thứ tự đã chọn; lỗi giữa chừng thì rollback, không có tiện nghi nào được thêm |
| A10 | Chọn/ tải vượt 10 ảnh của một tiện nghi | Ô **Thêm ảnh** khoá lại; nếu vượt qua API thì `422` |
| A11 | Tất cả tiện nghi gốc đã gắn cho phòng | Lưới chọn hiện "Tất cả tiện nghi đã được thêm cho phòng." |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | Thiếu `tangStt`, `tangStt` > 10 ký tự, `q` > 50 ký tự | `Thiếu mã tầng` / `mã tầng tối đa 10 ký tự` / `Từ khoá tối đa 50 ký tự` |
| E2 | 404 | `NOT_FOUND` | Tầng hoặc phòng không thuộc khách sạn đang đăng nhập | `Không tìm thấy tầng` / `Không tìm thấy phòng` |
| E3 | 401/403 | `UNAUTHORIZED` / `FORBIDDEN` | Thiếu/sai token, role khác `hotel` | theo `errorHandler` |
| E4 | 500 | `INTERNAL_ERROR` | Lỗi DB khi tải danh sách/đếm/chi tiết | Cột trái hiện lỗi + nút **Thử lại**; dashboard giữ phòng đang xem |
| E5 | 422 | `VALIDATION_ERROR` | Gửi duyệt khi hồ sơ phòng còn thiếu mục (danh mục phòng, ngành dịch vụ, loại phòng, tiện nghi, hình ảnh, bảng giá) | `Phòng chưa đủ thông tin để gửi duyệt: <danh sách mục thiếu>` + `errors[]` từng mục |
| E6 | 422 | `VALIDATION_ERROR` | `POST /tien-nghi-phong/bulk` thiếu `phong_ma`, danh sách rỗng, trùng `tn_ma`, > 50 tiện nghi, > 10 ảnh/tiện nghi, `link` không bắt đầu `/uploads/` | `Dữ liệu không hợp lệ` + `errors[]` từng trường |
| E7 | 409 | `CONFLICT` | Tiện nghi gửi lên đã gắn cho phòng | `Phòng đã có tiện nghi: <danh sách mã>` |
| E8 | 422 | `VALIDATION_ERROR` | `POST /gia-phong/mac-dinh` thiếu `phongMa`/`dataArray` rỗng/`kg_ma` > 10 ký tự, `ngayBatDau` sai hoặc không sau `gp_ngaybatdau` của dòng đang mở đã có hiệu lực từ quá khứ | `Ngày áp dụng phải sau ngày bắt đầu của giá hiện tại (dd/mm/yyyy). Chọn từ dd/mm/yyyy trở đi.` — hộp thoại hiện đúng message này, không ghi phòng nào |
| E9 | 404 | `NOT_FOUND` | `phongMa` không thuộc khách sạn đang đăng nhập | `Không tìm thấy phòng` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Validator | `backend/src/validators/khachsan/phongValidator.js` (`validatePageQuery` thêm `chiChon`; dùng lại `validateListQuery` cho thống kê) |
| Model | `backend/src/models/khachsan/phongModel.js` (`getPage` lọc `chiChon` + `so_phong_con`; `getStatusCountsByTang`; `getDetail`; `getGroupRooms`; `getHoSo` đếm tiện nghi/ảnh phòng + ảnh tiện nghi/giá để kiểm hồ sơ) |
| Service | `backend/src/services/khachsan/phongService.js` (`getStats`, `getRoom`, `bulkUpdateTienNghi`) |
| Service tiện nghi | `backend/src/services/khachsan/tienNghiPhongService.js` (`addImage` tự nối `pha_sothutu`/`tn_sothutu`, `addMany`, `resolveWritableRoom`, `requestReapproval`) |
| Model tiện nghi | `backend/src/models/khachsan/tienNghiPhongModel.js` (`getByPhong` quy về đại diện, `listTienNghiMa`, `nextImageSeq`, `updateAmenityOrder`, `updateImageOrder`) |
| Thêm nhiều tiện nghi | `backend/src/validators/khachsan/tienNghiPhongValidator.js` (`validateBulkAddBody`), `backend/src/controllers/khachsan/tienNghiPhongController.js` (`addMany`), `backend/src/routes/khachsan/tienNghiPhongRoutes.js` (`POST /tien-nghi-phong/bulk`) |
| Ảnh phòng | `backend/src/models/khachsan/hinhAnhPhongModel.js`, `backend/src/services/khachsan/hinhAnhPhongService.js` (`getByPhong` quy về đại diện) — hợp đồng tại `UC-KS-PHONG-04` |
| Controller | `backend/src/controllers/khachsan/phongController.js` (`getStats`, `getById`) |
| Route | `backend/src/routes/khachsan/phongRoutes.js` (`GET /phong/thong-ke`, `GET /phong/:id` khai báo trước `/:id` khác) |
| Test | `backend/src/validators/khachsan/phongValidator.test.js`; `backend/src/validators/khachsan/tienNghiPhongValidator.test.js` (mới — `validateBulkAddBody`); `backend/src/shared/utils/phongCompleteness.test.js` (mới) |
| Kiểm hồ sơ gửi duyệt | `backend/src/shared/utils/phongCompleteness.js` (`ROOM_REQUIREMENTS`, `missingRoomInfo` — dùng chung cho service và test), `backend/src/models/khachsan/phongModel.js` (`getHoSo`), `backend/src/services/khachsan/phongService.js` (`submitForApproval` chặn `422`), `backend/src/shared/utils/duyetPhongTrangThai.js` (`choPhepGuiDuyet` — trạng thái rỗng coi là `TTDP01`) |
| FE Service | `frontend/src/services/khachsan/phongService.js` (`getById`, `getStatsByTang`) |
| FE Hook | `frontend/src/hooks/usePagedList.js`, `useDebouncedValue.js`, `frontend/src/hooks/useColumnResize.js` (mới) |
| FE Component | `frontend/src/components/hotel/phong/PhongChonDanhSach.jsx` (mới), `PhongChonDrawer.jsx` (mới), `PhongHinhAnhSection.jsx` (mới — thư viện ảnh phòng), `PhongThongTinPanel.jsx` (checklist 6 mục + khoá nút Gửi duyệt), `frontend/src/components/common/Pagination.jsx` (thêm prop `stacked`), `frontend/src/utils/giaHieuLuc.js` (luật "giá mặc định hiệu lực hôm nay" dùng chung cho checklist + bộ đếm khung giờ) |
| FE Page | `frontend/src/pages/hotel/PhongTangPage.jsx` |
| Bảng giá mặc định | `backend/src/shared/utils/giaMacDinh.js` (`findCoverNext` — dòng phủ + dòng hẹn, `planMacDinhSave` — insert/insert_before/overwrite/replace/conflict, `applyMacDinhSave` — ghi theo model, có test), `backend/src/services/khachsan/giaPhongService.js` (`getCauHinhGia` gộp dòng đang mở + dòng đang hiệu lực, `saveGiaMacDinh`), `backend/src/models/khachsan/giaPhongModel.js` (`listMacDinhTuNgay`, `updateMacDinhTaiNgay`, `closeMacDinhTruocNgay`, `insertMacDinh`), `frontend/src/components/hotel/phong/PhongBangGiaSection.jsx`, `frontend/src/hooks/usePhongGia.js`, `frontend/src/utils/giaHieuLuc.js` (`giaMacDinhTaiNgay`, `giaMacDinhHenSauNgay`), `frontend/src/services/khachsan/giaPhongService.js` |
| Tạo phòng (3 chế độ) | `frontend/src/components/hotel/phong/ThemPhongPanel.jsx`, `PhongTienNghiSection.jsx`, `TienNghiPickerModal.jsx` (hộp thoại chọn nhiều tiện nghi dùng chung), `frontend/src/services/khachsan/phongService.js` (`create`, `uploadImage`) — hợp đồng tại `UC-KS-PHONG-03` |
| FE Route | `frontend/src/routes/HotelRoutes.jsx` (`khu-tang/tang/:tangStt`, đã lazy + Suspense) |

## §10. Tiêu chí nghiệm thu

- [ ] Given đăng nhập khách sạn, When mở trang tầng, Then danh sách trái phân trang server, `chiChon` chỉ trả phòng đại diện/độc lập, badge đếm đúng toàn tầng.
- [ ] Given tầng có phòng, When bấm một dòng, Then `?phong=` đổi, dashboard tải đúng phòng, dòng được tô `bg-blue-50` + viền trái xanh.
- [ ] Given đang xem phòng ở trang 1, When sang trang 2, Then phòng đang xem vẫn hiện và có dòng ghim **Đang mở**.
- [ ] Given gõ từ khoá, When dừng 300ms, Then danh sách về trang 1 và chỉ còn phòng khớp tên; xoá từ khoá trả lại đầy đủ.
- [ ] Given phòng đại diện có phòng vật lý, When bấm phòng con ở panel, Then dashboard đổi sang phòng con và cột trái ghim đúng dòng.
- [ ] Given đang xem phòng vật lý, Then panel hiện trạng thái của phòng đại diện, không có nút Gửi duyệt, có ghi chú kế thừa.
- [ ] Given phòng đại diện ở `TTDP01`/`TTDP04` **và đủ 6 mục hồ sơ**, When gửi duyệt, Then tạo bản ghi `TTDP02`; mọi phòng vật lý cùng nhóm hiển thị `TTDP02` khi tải lại.
- [ ] Given phòng thiếu danh mục phòng/ngành dịch vụ/loại phòng, chưa có tiện nghi, chưa có ảnh phòng lẫn ảnh tiện nghi hoặc chưa có giá mặc định đang hiệu lực, Then checklist đánh dấu mục thiếu, nút **Gửi duyệt** bị khoá.
- [ ] Given phòng chỉ có dòng giá mặc định hẹn áp dụng từ 18/12 (hôm nay 17/12), Then checklist ghi **Bảng giá (chờ áp dụng từ 18/12/2026)**, nút **Gửi duyệt** bị khoá, lịch giá ghi `0/5 khung giờ` hiệu lực hôm nay + `5/5 khung giờ chờ áp dụng từ 18/12/2026` (khớp `422` của backend, không còn bấm được rồi bị chặn).
- [ ] Given phòng có dòng giá mặc định **còn hiệu lực hôm nay** (17–18/12) **và** dòng hẹn áp dụng từ 19/12, Then checklist đánh dấu ✓ **Đã thiết lập bảng giá**, nút **Gửi duyệt** bấm được, lịch giá ghi `5/5 khung giờ` hiệu lực hôm nay + `5/5 khung giờ chờ áp dụng từ 19/12/2026` (khớp `so_gia` của backend).
- [ ] Given phòng đại diện chưa có dòng `chi_tiet_tt_duyet_phong` và đủ 6 mục, When gửi duyệt, Then `200` và tạo bản ghi `TTDP02` (coi trạng thái rỗng là `TTDP01`).
- [ ] Given gọi trực tiếp `PUT /api/phong/:id/submit` khi hồ sơ thiếu, Then `422 VALIDATION_ERROR`, message liệt kê đúng mục thiếu, `errors[]` có từng trường, và **không** phát sinh bản ghi `chi_tiet_tt_duyet_phong`.
- [ ] Given phòng thiếu đúng 1 mục (ví dụ chỉ thiếu bảng giá), Then message lỗi chỉ nêu mục đó.
- [ ] Given gọi `PUT /api/phong/:id/submit` với id phòng vật lý, Then `409` và không ghi bản ghi trạng thái.
- [ ] Given nhóm còn `nhom_phong_ma` nhưng không có phòng đại diện, Then phòng được coi là độc lập: gửi duyệt và sửa tiện nghi được, không trả `409`.
- [ ] Given sửa thông tin phòng (tên, sức chứa, diện tích, ngành dịch vụ, danh mục, loại phòng) ở phòng đang `TTDP03` (Đã duyệt), Then chuyển `TTDP02` với **đúng một** dòng `chi_tiet_tt_duyet_phong` mới kèm lý do `Tự động chuyển sang chờ duyệt do có thay đổi thông tin.`; sửa tiếp khi đang `TTDP02` không sinh dòng trùng.
- [ ] Given sửa thông tin phòng đang `TTDP01`, `TTDP04` hoặc chưa có dòng trạng thái, Then trạng thái **giữ nguyên**, không sinh dòng `TTDP02` (`BE-BR-05`).
- [ ] Given đang xem phòng vật lý, Then danh sách tiện nghi + ảnh tiện nghi + ảnh phòng giống hệt phòng đại diện cùng nhóm.
- [ ] Given thêm/xoá/sắp xếp tiện nghi, ảnh tiện nghi hoặc ảnh phòng ở phòng đại diện, When mở lại phòng vật lý cùng nhóm, Then thấy đúng thay đổi đó.
- [ ] Given gọi `POST/DELETE /api/tien-nghi-phong`, `PUT .../order-*` hoặc `POST/PUT/DELETE /api/hinh-anh-phong` với id phòng vật lý, Then `409` và dữ liệu phòng đại diện không đổi.
- [ ] Given chọn 3 tiện nghi trong hộp thoại và lưu, Then `POST /tien-nghi-phong/bulk` trả `201`, phòng có đủ 3 tiện nghi đúng `tn_sothutu`; mở lại thấy mô tả/ảnh chính/ảnh phụ khớp.
- [ ] Given ảnh của tiện nghi đánh số 0/1, Then `pha_sothutu` lưu đúng thứ tự đã xếp trong hộp thoại.
- [ ] Given gửi lại tiện nghi đã có cho phòng, Then `409 CONFLICT` và không thêm dòng nào.
- [ ] Given gửi 11 ảnh hoặc `link` ngoài `/uploads/`, Then `422 VALIDATION_ERROR`.
- [ ] Given bấm **+ Thêm ảnh** ở khối tiện nghi đã có, Then hộp thoại chỉ hiện tiện nghi đó (không có lưới chọn) và lưu qua `POST /tien-nghi-phong`; ảnh mới có `pha_sothutu` = ảnh cuối + 1 và nằm cuối khối.
- [ ] Given lỗi giữa transaction của `bulk`, Then rollback: không có tiện nghi nào được ghi, trạng thái phòng không đổi.
- [ ] Given phòng chỉ có dòng giá hẹn áp dụng từ 20/12 (hôm nay 17/12), When mở **Cấu hình Bảng giá**, Then khung giờ hiện nhãn **Chờ áp dụng từ 20/12/2026 · giá**, ô giá **để trống** (không lấy giá hẹn làm giá bán) và có dòng **Chưa có giá bán từ ngày đã chọn**.
- [ ] Given phòng chỉ có giá hẹn 20/12, When nhập giá cho hôm nay 17/12 rồi Lưu, Then `200`, sinh dòng `MẶC ĐỊNH` `[17/12 .. 19/12]`, dòng 20/12 **giữ nguyên** ngày bắt đầu và giá, response có `so_chen_truoc = 1`, checklist hồ sơ chuyển ✓ và **Gửi duyệt** được.
- [ ] Given lưu lại cùng ngày 17/12 lần hai, Then chỉ `UPDATE gp_giathue` của dòng bắt đầu 17/12 (`so_ghi_de = 1`), không sinh dòng thứ ba, `lichSuGia` không có hai dòng cùng phủ 17/12.
- [ ] Given dòng phủ đã hiệu lực từ 01/12, When lưu ngày 20/12, Then dòng cũ có `gp_ngayketthuc = 19/12`, có dòng mới từ 20/12 (`so_tach = 1`).
- [ ] Given bảng có 2 khung giờ, When bỏ 1 khung giờ (hoặc để trống ô giá) rồi Lưu, Then khung giờ đó **không** bị đóng, giá đang áp dụng giữ nguyên và hiện lại khi mở hộp thoại.
- [ ] Given phòng đại diện có 3 phòng vật lý và chưa có dòng giá, When mở **Cấu hình bảng giá** rồi thêm khung giờ, Then ô **Tồn kho** hiện `3` ngay (không phải 1), lưu xong dòng giá ghi `so_luong = 3`, hộp thoại **tự đóng** và thẻ Bảng giá phòng/checklist hồ sơ cập nhật ngay.
- [ ] Given lưu bảng giá bị `422`, Then hộp thoại **không** đóng, message lỗi hiện trong hộp thoại để sửa.
- [ ] Given chọn ngày áp dụng **trước hôm nay**, Then `422`, message nêu ngày theo `dd/mm/yyyy` hiện ngay trong hộp thoại và không ghi khung giờ nào (kể cả khi phòng đang có dòng phủ ngày đó).
- [ ] Given kéo vách ngăn/←/→/Home/End/double-click, Then bề rộng cột trái đổi trong 240–400px, tải lại trang vẫn giữ; dưới 1024px không cho kéo.
- [ ] Given màn hình 320 / 375 / 768 / 1024 / 1280 / 1920 / 2560 / 3440px, Then không cuộn ngang, không cắt chữ, popup chọn phòng **nổi giữa** `max-w-[min(92vw,400px)]` cao theo nội dung (trần 80dvh).
- [ ] Given xoá phòng cuối của trang cuối, Then danh sách lùi 1 trang và chọn phòng đầu trang.
- [ ] Given role `admin` gọi 2 API mới, Then `403`; phòng của khách sạn khác trả `404`.
- [ ] Không đổi schema bảng `phong`/`chi_tiet_tt_duyet_phong` (ảnh phòng dùng bảng `hinhanhphong` + migration `005` của `UC-KS-PHONG-04`), không thêm thư viện; `npm test`, eslint, `npm run build` đều qua.

## §11. Chênh lệch với code hiện tại

- Trước đây trang tải **toàn bộ** phòng của tầng bằng `GET /phong?tangStt` (`LIMIT 1000`) và suy ra phòng cha/con từ danh sách đó; nay danh sách chọn phân trang server, chi tiết lấy theo `GET /phong/:id`. Endpoint `GET /phong?tangStt` vẫn giữ để không phá vỡ chỗ khác.
- `selectPhong` cũ ghi `setSearchParams({ phong })` làm mất mọi tham số khác; nay ghi theo hàm `prev => ...`.
- Cột trái và panel thông tin cuộn độc lập; trước đây cả trang cuộn một mạch.
- Trạng thái duyệt của phòng vật lý trước đây đọc bản ghi riêng (có thể lệch phòng đại diện); nay `PhongModel` dùng `EFFECTIVE_STATUS_JOIN` để phòng vật lý kế thừa phòng đại diện, và mọi luồng ghi trạng thái quy về phòng đại diện.
- Tiện nghi phòng trước đây lưu bản sao cho từng phòng, nên thêm/xoá ở đại diện không lan sang phòng vật lý; nay `TienNghiPhongModel.getByPhong` đọc của đại diện, `tienNghiPhongService` chặn ghi ở phòng vật lý (`409`) và `bulkUpdateTienNghi` chỉ ghi cho đại diện.
- Trước đây mọi phòng có `nhom_phong_ma` đều bị coi là phòng vật lý, kể cả nhóm mất đại diện; nay các service kiểm tra thêm `dai_dien_ma` nên nhóm mất đại diện được xử lý như phòng độc lập.
- Trước đây `submitForApproval` chỉ kiểm trạng thái, nên phòng trống hồ sơ vẫn gửi duyệt được; nay service kiểm thêm 6 mục (danh mục phòng, ngành dịch vụ, loại phòng, tiện nghi, ảnh phòng **hoặc** ảnh tiện nghi, giá mặc định đang hiệu lực) và trả `422` kèm danh sách mục thiếu. Panel thông tin trước đây chỉ hiển thị checklist 3 mục để tham khảo; nay checklist 6 mục và khoá nút gửi duyệt.
- Trước đây phòng chỉ có ảnh thông qua tiện nghi; nay có thêm thư viện ảnh phòng độc lập (`hinhanhphong`) — chi tiết ở `UC-KS-PHONG-04`.
- Trước đây khối tiện nghi chỉ cho chọn **một** tiện nghi mỗi lần mở hộp thoại (phải mở lại N lần) và mỗi tiện nghi gọi API riêng; nay hộp thoại lưới card cho chọn nhiều tiện nghi, tải ảnh ngay trong hộp thoại và ghi một lần qua `POST /tien-nghi-phong/bulk` trong một transaction.
- Trước đây `saveGiaMacDinh` chặn mọi trường hợp ngày áp dụng không sau ngày bắt đầu của giá đang mở, nên phòng chỉ có giá hẹn tương lai (ví dụ hẹn 20/12) **không tạo được giá bán hôm nay** ⇒ không gửi duyệt được. Nay luật tính theo **dòng phủ ngày áp dụng**: có dòng hẹn bắt đầu sau ngày áp dụng thì **chèn giá bán trước** và giữ nguyên dòng hẹn; chỉ chặn khi ngày áp dụng **trước hôm nay**. Giao diện nạp ô giá theo giá bán của ngày đã chọn, hiện nhãn **Chờ áp dụng từ dd/mm/yyyy · giá**, cảnh báo **Chưa có giá bán từ ngày đã chọn**, ô ngày dùng giờ địa phương + `min` hôm nay và hiện `errors[0].message`.
- Trước đây lưu bảng giá **đóng mọi khung giờ** rồi chỉ chèn lại các khung giờ còn trong bảng, nên bỏ một khung giờ là mất giá khung đó; nay chỉ ghi các khung giờ gửi lên (`updateMacDinhTaiNgay` / `closeMacDinhTruocNgay` / `insertMacDinh`), mỗi khung giờ quyết định bằng `planMacDinhSave`.
- Trước đây tab **Lịch sử giá** / **Đợt Giá Đặc Biệt** trong hộp thoại cắt chuỗi ISO của backend (`...T17:00:00.000Z`) nên hiện **sớm hơn một ngày** so với ngày thật (dòng từ 18/12 hiện 17/12); nay đổi ngày theo giờ địa phương (`ymdLocal`) như tab “Lịch giá theo khung giờ”. Cùng lỗi đó ở nhãn **Chờ áp dụng từ dd/mm/yyyy · giá** trong khung giờ và dòng *n khung giờ chờ áp dụng từ dd/mm/yyyy* ở thẻ Bảng giá phòng — nay cũng đổi qua `ymdLocal` (kiểm 17/12/2026: phòng hẹn 18/12 hiện đúng **18/12**, trước đó hiện 17/12).
- Trước đây sửa thông tin phòng đẩy **mọi** trạng thái khác `TTDP02` (kể cả `TTDP01` chưa gửi duyệt và `TTDP04` đang bị đình chỉ) sang `TTDP02`; nay chỉ phòng **Đã duyệt** (`TTDP03`) mới chuyển, các trạng thái khác giữ nguyên (chốt 17/12/2026, `BE-BR-05`). Cùng luật áp cho tiện nghi phòng và ảnh phòng, hợp nhất qua `phaiDuyetLai` — xem `UC-KS-PHONG-02` và `UC-KS-PHONG-04`.
- Trước đây FE kiểm mục **bảng giá** bằng "có dòng giá đang mở với `gp_giathue > 0`", nên phòng chỉ có giá hẹn áp dụng tương lai vẫn hiện ✓ *Đã thiết lập bảng giá*, cho bấm **Gửi duyệt** rồi bị backend chặn `422`; các bộ đếm cũng ghi *Đã có giá 5/5* trong khi lịch giá để trống ngày hôm nay. Nay `frontend/src/utils/giaHieuLuc.js` áp đúng luật "hiệu lực tại hôm nay" (`gp_ngaybatdau <= hôm nay`): checklist ghi **Bảng giá (chờ áp dụng từ dd/mm/yyyy)** và khoá nút, lịch giá tách *Có giá hiệu lực hôm nay x/y* + *n khung giờ chờ áp dụng từ dd/mm/yyyy*, thẻ Bảng giá phòng ghi *n khung giờ đã thiết lập giá* kèm dòng chờ áp dụng.
- Trước đây ô **Tồn kho** của phòng đại diện chỉ hiện đúng sau khi lưu: dòng nháp thêm từ ô chọn khung giờ gán cứng `so_luong: 1`, ô hiển thị đọc `so_luong || 1`, nên lần đầu mở hộp thoại luôn thấy `1` dù nhóm có 3 phòng vật lý; lưu xong hộp thoại vẫn mở. Nay FE lấy **số phòng vật lý của nhóm** (`childRooms.length` truyền xuống qua prop `soPhongVatLy`) làm mặc định cho dòng nháp và ô hiển thị, gửi đúng số đó trong payload (backend vẫn tự tính lại `soLuongMacDinh`), và **tự đóng** hộp thoại sau khi lưu thành công.
- Trước đây sau khi hẹn giá mới từ một ngày tương lai (VD cập nhật hàng loạt từ 19/12), checklist lại báo **Bảng giá (chờ áp dụng từ 19/12/2026)** và khoá **Gửi duyệt** dù giá 17–18/12 vẫn còn hiệu lực. Nguyên nhân: FE đọc `giaMacDinh` của `GET /gia-phong/cau-hinh` — map chỉ giữ **dòng đang mở** của mỗi khung giờ nên dòng hẹn đè mất dòng đang hiệu lực. Nay checklist và bộ đếm *Có giá hiệu lực hôm nay* đọc thẳng `lichSuGia` (`soGiaHieuLucHomNay` trong `frontend/src/utils/giaHieuLuc.js`, bỏ qua đợt giá và dòng đã đóng), khớp `so_gia` của `phongModel.getHoSo`.
- Trước đây `submitForApproval` chỉ nhận `TTDP01`/`TTDP04`, nên phòng đại diện **chưa có dòng trạng thái** (dữ liệu seed/import) hiện *Chưa gửi duyệt* nhưng bấm Gửi duyệt lại bị `409`. Nay dùng `choPhepGuiDuyet` (`duyetPhongTrangThai.js`) coi trạng thái rỗng là `TTDP01`.

## §12. Câu hỏi mở

- Không còn câu hỏi chặn. Đã chốt 13/12/2026: đổi ở `PhongTangPage` (không sửa `KhuTangCRUD`); 3 cột từ 1024px, dashboard giãn hết; cột trái chỉ hiện phòng đại diện + độc lập như cũ; dưới 1024px dùng nút mở drawer; danh sách phân trang server + API đếm riêng; có ô tìm phòng; giữ phòng đang xem và ghim dòng khi đổi trang; panel phải 320px ở `lg`, 380px từ `xl`; cột trái kéo giãn được 240–400px.
- Cần chốt sau (không chặn): có thêm bộ lọc trạng thái duyệt cho cột trái không; có hiện ảnh thumbnail phòng trong danh sách không (tăng payload).
- Chốt 14/12/2026 (không cần hỏi lại): “đầy đủ thông tin” = 6 mục ở §3; **hình ảnh** = có ít nhất một ảnh phòng (`hinhanhphong`) **hoặc** ảnh tiện nghi (`tiennghi_phong`); **bảng giá** = ≥ 1 khung giờ có giá mặc định đang hiệu lực > 0 (không đòi đủ mọi khung giờ); chặn ở **cả backend (422) và frontend (khoá nút + checklist)**.
- Chốt 14/12/2026: thêm nhiều tiện nghi cùng lúc bằng hộp thoại lưới card + vùng Đã chọn (ảnh thêm ngay trong hộp thoại, 10 ảnh/tiện nghi); tiện nghi đã có bị ẩn; phòng đã tạo lưu một transaction qua `POST /tien-nghi-phong/bulk`.
- Chốt 17/12/2026 (thay chốt 14/12/2026, sau khi tái hiện lỗi "không sửa được giá" ở phòng chỉ hẹn 20/12): luật lưu tính theo **ngày áp dụng**, không theo "dòng đang mở". Chưa có dòng phủ mà có dòng hẹn bắt đầu sau ngày áp dụng ⇒ **chèn giá bán trước** `[ngày áp dụng .. ngày liền trước ngày hẹn]` và **giữ nguyên dòng hẹn** (phương án B: không dời ngày hẹn, không xoá dòng hẹn, không nới điều kiện gửi duyệt). Dòng phủ bắt đầu đúng ngày ⇒ ghi đè số tiền (lưu lại cùng ngày không sinh dòng mới); bắt đầu trước ngày ⇒ tách. Chỉ chặn khi ngày áp dụng **trước hôm nay**.
- Chốt 17/12/2026: ô giá trong hộp thoại nghĩa là **giá bán từ ngày đã chọn** — đổi ngày thì nạp lại từ `lichSuGia`, không giữ số của ngày cũ; dòng hẹn tương lai chỉ hiện kèm nhãn `Chờ áp dụng từ dd/mm/yyyy · giá`, không được dùng làm giá bán hôm nay.
