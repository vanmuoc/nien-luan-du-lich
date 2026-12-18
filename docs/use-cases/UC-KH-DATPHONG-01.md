# UC-KH-DATPHONG-01 — Khách chọn khung giờ và dịch vụ theo ngày, xem tạm tính

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-DATPHONG-01` |
| Actor | Khách (công khai — không cần đăng nhập) |
| API | Dùng lại `GET /api/cong-khai/phong/:phongMa` — **không thêm endpoint, không có API ghi** (tồn theo ngày: `UC-KH-DATPHONG-02`) |
| Màn hình | `/phong/:phongMa` — khối **Lịch giá** + khối **Dịch vụ chọn thêm** + dòng tạm tính |
| Quy tắc liên quan | `FE-CP-01`, `FE-RSP-01..18`, `API-07`, `E2E-01..07`, `NOFAB-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách chọn được **khung giờ** và **dịch vụ theo từng ngày kèm số suất**, thấy ngay **tiền phòng**,
**tiền dịch vụ** và **tạm tính chung** để cân nhắc trước khi đặt. Bấm **tên dịch vụ** mở popup
xem **toàn bộ** thông tin và tồn các ngày tới. Nút **Đặt phòng** và luồng tạo đơn nằm ở
`UC-KH-DATPHONG-03`.

## §2. Tiền điều kiện

- Phòng đang xem thoả điều kiện công khai của `UC-KH-PHONG-01` §2.
- Lịch giá, khung giờ và dịch vụ của khu lấy từ **cùng** response chi tiết phòng (`UC-KH-PHONG-02`) —
  không gọi thêm request.
- Dịch vụ **chưa có giá** (`gia = null`) vẫn hiện nhưng không chọn được.
- Tồn theo ngày (`ton_theo_ngay`) và quy tắc chặn khi hết chỗ thuộc `UC-KH-DATPHONG-02`.

## §3. Hậu điều kiện

- **Không ghi bảng nào.** Lựa chọn chỉ nằm trong state của trang; tải lại/đóng trang là mất.
- Dòng tạm tính = tiền phòng (các ô đã chọn × **số phòng của ô**) + Σ (số suất × đơn giá) của mọi cặp (dịch vụ, ngày).
  Cả `lichGia[].mucGia[].gia` và `dichVu[].gia` đều đã là **giá khách trả** (gồm phí sàn) nên
  tạm tính chính là số khách phải trả, không cộng thêm gì ở FE (`GIA-01..08`, `UC-KH-GIA-01`).

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `lichGia` | mảng | Có | từ API: `[{ ngay, mucGia: [{ kg_ma, gia }] }]` |
| `khungGio` | mảng | Có | từ API: `kg_ma`, `kg_ten`, `kg_checkin`, `kg_checkout` |
| `dichVu` | mảng | Không | từ API: `dvks_ma`, `dvks_ten`, `dvks_mota`, `dmdvks_ten`, `gio_bat_dau`, `gio_ket_thuc`, `soluot_toi_da`, `ton_theo_ngay` (`[{ ngay, toi_da, da_dung, con_lai }]`), `gia`, `anh_chinh`, `anh_list` (`[{ link, mota, anhchinh }]`) |
| `daChon` | `Set<string>` | — | state FE, khoá `ngày|kg_ma` (`YYYY-MM-DD|KG…`) |
| `soLuongTheoO` | object | — | state FE, khoá `ngày|kg_ma` → `1..con_lai` của ô (mặc định 1 khi bấm ô) |
| `soLuongTheoNgay` | object | — | state FE, khoá `"<dvks_ma>|<YYYY-MM-DD>"` → `1..min(con_lai, 99)` |
| `ngayDaChon` | `Set<string>` | — | ngày `YYYY-MM-DD` khách **được mua dịch vụ**: đúng những ngày có ô phòng đã chọn (L5, chốt 18/12/2026 — khung qua đêm **không** mở ngày trả phòng) |

## §5. Dữ liệu ra

Không thêm API. Dòng tạm tính (một dòng duy nhất, ngay dưới khối dịch vụ):

```text
Đã chọn 2 khung giờ · 3 suất dịch vụ (2 ngày)
Tiền phòng 1.150.000 đ · Dịch vụ 750.000 đ        Tạm tính 1.900.000 đ    Bỏ chọn
```

Chọn nhiều phòng trong cùng khung giờ thì dòng đầu thêm `· N phòng` (chỉ hiện khi `soPhong > soO`):

```text
Đã chọn 2 khung giờ · 3 phòng · 3 suất dịch vụ (2 ngày)
Tiền phòng 2.150.000 đ · Dịch vụ 750.000 đ        Tạm tính 2.900.000 đ    Bỏ chọn
```

Ví dụ với `P0000140` (giá đang có: 08:00–12:00 = 500.000, 12:00–16:00 = 650.000, 16:00–18:00 =
800.000) và dịch vụ “Buffet sáng” 250.000/suất:

| Khách chọn | Tiền phòng | Dịch vụ | Tạm tính |
|---|---|---|---|
| 12:00–16:00 hôm nay | 650.000 | 0 | 650.000 |
| + 08:00–12:00 ngày mai | 1.150.000 | 0 | 1.150.000 |
| + Buffet sáng 2 suất ngày mai + 1 suất ngày kia | 1.150.000 | 750.000 | 1.900.000 |
| Bỏ ngày kia (còn 2 suất, 1 ngày) | 1.150.000 | 500.000 | 1.650.000 |

**Thẻ dịch vụ** (`ChonDichVu`): ảnh (hoặc icon danh mục), tên (bấm để mở popup), nhãn danh mục, mô tả
ngắn 2 dòng, giờ phục vụ, `Tối đa N suất/ngày`, `X đ / suất`, **dải chip ngày** và các dòng số lượng
của những ngày đã chọn. Chi tiết trạng thái ngày (còn N / hết chỗ / hết giờ) thuộc `UC-KH-DATPHONG-02`.

**Popup chi tiết dịch vụ** (`ChiTietDichVuModal`) — mở khi bấm **tên dịch vụ**, không phải API mới:

| Vùng | Nội dung |
|---|---|
| Đầu | Nhãn “Chi tiết dịch vụ” + tên dịch vụ (xuống dòng khi dài) + nút ✕ (40×40px) |
| Ảnh | Khung lớn 16:10 nền mat, `object-contain` giữ đúng tỉ lệ; **tất cả** ảnh trong `anh_list` hiện thành dải ảnh nhỏ (khung 96×64, `object-contain`), bấm ảnh nhỏ hoặc phím ← → để đổi ảnh lớn, có bộ đếm `x / n`; mỗi ảnh hiện `mota` của nó nếu có. Không có ảnh ⇒ icon danh mục, thiếu nữa mới tới “Chưa có ảnh dịch vụ” |
| Nhãn | Danh mục (`dmdvks_ten`), `Khu <khu_ten>`, và chip **“Đang chọn N suất · M ngày”** khi dịch vụ đã chọn |
| Mô tả | `dvks_mota` **đầy đủ** (`whitespace-pre-line`, không cắt `line-clamp`); rỗng ⇒ “Khách sạn chưa cập nhật mô tả cho dịch vụ này.” |
| Bảng thông tin | Giờ phục vụ (`gio_bat_dau - gio_ket_thuc`), Số lượt phục vụ tối đa (`<n> suất/ngày` / "Không giới hạn"), Khu phục vụ, Giá khách trả (`Chưa có giá` khi `gia = null`; số đã gồm phí sàn — `GIA-01..08`) |
| Tồn | Khối **Tồn 7 ngày tới**: mỗi ngày một chip `dd/MM` + `còn N` / `Hết chỗ` / `Đã hết giờ phục vụ`; ngày đã chọn ghi `×N` |
| Chân | “Tạm tính dịch vụ <tổng của mọi ngày đã chọn> đ · N suất / M ngày” + nút **Chọn ngày còn chỗ** / **Xong** / **Bỏ chọn** (khi `gia = null`: nút khoá, ghi “Chưa có giá”; không còn ngày nào ⇒ ghi “Hết chỗ”) |

Đóng popup bằng nút ✕, phím `Esc` hoặc bấm lớp phủ; nền bị khoá cuộn khi popup mở; focus vào nút ✕
ngay khi mở. Popup là **state hiển thị tại chỗ**, không ghi gì và không tự đổi lựa chọn ngoài nút bấm.

## §6. Luồng chính

1. Khách mở `/phong/:phongMa`; trang gọi `GET /api/cong-khai/phong/:phongMa?soNgay=14` (đã có).
2. Bảng giá hiện **cột = khung giờ** (tăng dần theo giờ nhận phòng), **hàng = ngày**; mỗi ô có giá ghi
   thêm **`còn N`** (tồn khách thấy) và khách bấm ô để chọn nhiều ô, nhiều ngày. Bấm ô ⇒ chọn **1
   phòng** cho ô đó (chi tiết ô khoá/chưa có giá ở `UC-KH-PHONG-01` §5).
3. Dưới bảng là khối **Khung giờ đã chọn** (`ChonSoLuongPhong`): mỗi ô đã chọn một dòng gồm ngày,
   thứ, khung giờ, giờ nhận–trả, `còn N`, đơn giá, bộ `− / n / +` và nút **×**. Nút `+` khoá ở đúng
   `con_lai` của ô; `−` ở `1` thì dùng nút × để bỏ ô. Ô chọn nhiều phòng hiện nhãn **`×N`** ngay trên ô.
4. Dưới khối đó là khối **Dịch vụ chọn thêm**: mỗi dịch vụ một thẻ như §5, kèm dải chip ngày của đúng
   cửa sổ đang xem. Chip chỉ mở khi ngày đó **đã có khung giờ phòng** (L5) — chip còn lại khoá, ghi
   “Chọn phòng trước”, kèm liên kết nhảy xuống bảng giá (L8). Có ô **qua đêm** trong lựa chọn thì
   khối dịch vụ hiện thêm ghi chú: đơn qua đêm chỉ mua được dịch vụ của ngày nhận phòng (chốt
   18/12/2026).
5. Bấm **tên dịch vụ** ⇒ mở popup chi tiết (§5) với **tất cả** ảnh, mô tả đầy đủ, khu, giờ phục vụ,
   số suất/ngày, đơn giá và bảng tồn 7 ngày; bấm ✕ / `Esc` / lớp phủ để đóng. Bấm tên **không** chọn
   ngày (tên là `button` riêng, chip ngày nằm ngoài).
6. Bấm **chip ngày còn chỗ** (hoặc nút **Chọn ngày còn chỗ** trong popup) ⇒ chọn **1 suất** cho ngày đó,
   hiện dòng số lượng `− / số / +` của ngày; mỗi lần bấm cập nhật tạm tính ngay tại trình duyệt,
   **không** gọi API.
7. Dòng tạm tính đếm số khung giờ + **số phòng** + **số suất và số ngày** dịch vụ, tách rõ **Tiền
   phòng** và **Dịch vụ**, tổng = cộng hai phần; số tiền dùng `toLocaleString("vi-VN")` như các chỗ khác.
8. Bấm **Bỏ chọn** ⇒ xoá cả khung giờ, số phòng của ô và mọi suất dịch vụ, dòng tạm tính trở về câu
   hướng dẫn.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Chưa chọn gì | Dòng tạm tính hiện “Bấm vào ô giá để chọn khung giờ, chọn thêm dịch vụ nếu cần.” (không hiện “0 đ”) |
| A2 | Chỉ chọn dịch vụ, chưa chọn khung giờ | Vẫn hiện dòng tạm tính: `Đã chọn 0 khung giờ · N suất dịch vụ (M ngày)`, `Tiền phòng 0 đ`, tạm tính = tiền dịch vụ |
| A3 | Dịch vụ `gia = null` | Mọi chip ngày `disabled`, dòng giá ghi **“Chưa có giá”**, không cộng vào tạm tính |
| A4 | Giảm số suất của một ngày về 0 | Ngày đó được bỏ chọn; không còn ngày nào thì dịch vụ ra khỏi tạm tính; hết lựa chọn thì về A1 |
| A5 | Số suất chạm trần của ngày | Nút **+** bị khoá ở `min(con_lai, 99)` — không cho vượt tồn hoặc số vô lý khi chưa có đơn vị tính |
| A6 | Đổi “Số ngày xem” | Trang gọi lại API và hiện skeleton nên khối chọn được dựng lại: **lựa chọn ô + mọi suất dịch vụ về rỗng**; `tongTienPhong`/`tongTienDichVuTheoNgay` cũng chỉ cộng khoá còn hiệu lực |
| A7 | Khu chưa gắn dịch vụ (`dichVu = []`) | Khối dịch vụ hiện “Khu này chưa cập nhật dịch vụ.”; bảng giá và tạm tính vẫn chạy |
| A8 | Phòng chưa có khung giờ / lịch giá rỗng | Bảng hiện ghi chú rỗng của `UC-KH-PHONG-01`; khối dịch vụ vẫn hiện và vẫn chọn được |
| A9 | Dịch vụ `gia = null` | Popup vẫn mở và hiện đủ thông tin; ô Đơn giá ghi **“Chưa có giá”**, nút chọn bị `disabled` |
| A10 | Bấm tên dịch vụ | Chỉ mở popup — **không** chọn/bỏ ngày, không đổi tạm tính |
| A11 | Dịch vụ đang chọn, mở popup | Chip “Đang chọn N suất · M ngày”, chân popup hiện tổng tiền và nút **Xong** + **Bỏ chọn** |
| A12 | Popup đang mở, đổi “Số ngày xem” | Trang tải lại, khối chọn được dựng lại nên popup đóng (cùng lý do A6) |
| A13 | Dịch vụ chưa có `ton_theo_ngay` (response cũ) | Thẻ hiện “Chưa có lịch phục vụ theo ngày.”, không chọn được — không crash |
| A14 | Chọn nhiều phòng trong một ô | Ô hiện `×N`, khối “Khung giờ đã chọn” tăng/giảm được tới `còn N`; tiền phòng = đơn giá × N; dòng tạm tính thêm “· Y phòng” |
| A15 | Bỏ hết khung giờ phòng của một ngày còn suất dịch vụ | Dòng suất **vẫn còn** nhưng viền đỏ + “Chưa có khung giờ phòng — chọn phòng lại ngày này hoặc bỏ suất”; không tự xoá (L7′) |
| A16 | Bấm ô đã chọn (bỏ ô) | Ô bỏ chọn và số phòng của ô về mặc định 1 cho lần chọn sau |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Kết quả |
|---|---|---|---|---|
| E1 | 404 / 500 | `NOT_FOUND` / `INTERNAL_ERROR` | Không tải được chi tiết phòng | Trang hiện trạng thái lỗi + “Thử lại” sẵn có; không có khối chọn |
| E2 | — | — | `gia` không phải số, `0` hoặc âm (dữ liệu bẩn) | `giaHopLe` trả `null` ⇒ coi như chưa có giá, không cộng, không crash |
| E3 | — | — | `soLuongTheoNgay` còn khoá của dịch vụ/ngày không còn hiệu lực | Bỏ qua khi tính tổng (không báo lỗi) |
| E4 | — | — | Số suất không phải số nguyên dương | `chuanHoaSoLuong` đưa về `0` (bỏ chọn) hoặc kẹp `99` |

Không có request ghi nào từ khối này nên không có lỗi 4xx/5xx của đặt phòng.

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Frontend | `frontend/src/components/khachhang/KhoiDatPhong.jsx` (dòng tạm tính + nút **Đặt phòng** mở `FormDatPhong` — UC-KH-DATPHONG-03), `ChonSoLuongPhong.jsx` (khối **Khung giờ đã chọn**: `− / n / +`, `×`), `ChonDichVu.jsx` (thẻ + chip ngày + số suất + mở popup), `ChiTietDichVuModal.jsx` (popup), `PhongLichGiaCongKhai.jsx` (bảng giá, `còn N`, `×N`), `datPhong.js` (`khoaO`, `giaHopLe`, `chuanHoaSoLuong`, `tongTienPhong` +`soPhong`, `soLuongPhongToiDa`, `chuanHoaSoLuongPhong`, `tapNgayPhongHopLe`, `ngayThieuPhongCuaDichVu`, `dsPhongDaChon`, `khoaDichVu`, `tinhTrangNgayDichVu`, `soLuongToiDaNgay`, `tongTienDichVuTheoNgay`, `conLaiCuaO`, `daHetPhong`), `frontend/src/pages/khachhang/ChiTietPhong.jsx` |
| API / Model | Dùng lại `GET /api/cong-khai/phong/:phongMa` → `phongCongKhaiService.getChiTietPhong` → `phongCongKhaiModel.getDichVuTheoKhu` + `getAnhDichVuTheoKhu` + `tonDichVuModel.getTheoKhoang` (cùng request) |
| Liên quan | `UC-KH-PHONG-01` §5 (bảng giá + ô khoá), `UC-KH-PHONG-02` (payload `dichVu`), `UC-KH-DATPHONG-02` (chip ngày + tồn) |

## §10. Tiêu chí nghiệm thu

- [ ] Given `P0000140`, When chọn `12:00–16:00` hôm nay + `08:00–12:00` ngày mai + 2 suất “Buffet sáng”
  ngày mai + 1 suất ngày kia, Then dòng tạm tính hiện `Đã chọn 2 khung giờ · 3 suất dịch vụ (2 ngày)`,
  `Tiền phòng 1.150.000 đ · Dịch vụ 750.000 đ`, `Tạm tính 1.900.000 đ`.
- [ ] Given đang chọn 1 suất ở một ngày, When bấm **+** hai lần, Then ngày đó thành 3 suất và tiền dịch
  vụ tăng đúng 2 × đơn giá.
- [ ] Given đang chọn 1 suất, When bấm **−**, Then ngày đó được bỏ chọn, thẻ mất viền chọn và tiền dịch
  vụ biến khỏi dòng tạm tính (nếu không còn ngày nào).
- [ ] Given dịch vụ chưa có mốc giá, Then mọi chip `disabled`, hiện “Chưa có giá”, không cộng tạm tính
  (dữ liệu dev hiện mỗi khu có đúng 1 dịch vụ **có** giá nên chưa thử được trên UI; hàm
  `giaHopLe`/`tongTienDichVuTheoNgay` kiểm bằng `node`).
- [ ] Given chỉ chọn suất dịch vụ mà chưa bấm ô giá nào, Then `Đã chọn 0 khung giờ`, `Tiền phòng 0 đ`,
  tạm tính bằng tiền dịch vụ.
- [ ] Given bấm **Bỏ chọn**, Then cả khung giờ và mọi suất dịch vụ về 0, dòng tạm tính hiện lại câu
  hướng dẫn.
- [ ] Given đổi “Số ngày xem” từ 14 → 7, Then bảng còn 7 dòng, dải chip ngày còn 7 chip và lựa chọn
  được đặt lại (A6).
- [ ] Given mở trang, Then tab Network **không có request mới** ngoài `GET /api/cong-khai/phong/:phongMa`.
- [ ] Given bề rộng 305px (đo trong iframe 320px), Then lưới thẻ dịch vụ **1 cột**, dải chip cuộn được
  trong thẻ, không phần tử nào tràn ra ngoài khung cuộn (`scrollWidth = clientWidth`).
- [ ] `npx eslint` các file FE đã sửa (exit 0), `npm run build` thành công, `npm test` backend pass.
- [ ] Given bấm **tên “Buffet sáng”**, Then mở popup `role="dialog"`, ảnh `object-contain`, danh mục,
  khu, mô tả, giờ phục vụ, `200 suất/ngày`, `250.000 đ`, khối **Tồn 7 ngày tới**; focus vào nút ✕.
- [ ] Given popup đang mở, When bấm `Esc`, Then popup đóng và `document.body.style.overflow` trở lại `""`.
- [ ] Given popup mở khi dịch vụ chưa chọn, When bấm **Chọn ngày còn chỗ**, Then chip ngày đầu tiên còn
  chỗ thành `×1`, dòng số lượng của ngày đó hiện ra, dòng tạm tính cộng đúng 1 suất; **Bỏ chọn** trong
  popup xoá mọi ngày của dịch vụ; **Xong** chỉ đóng popup.
- [ ] Given bề rộng 320px (iframe), Then popup rộng **92vw**, cao theo nội dung (trần 88dvh), **nổi giữa màn hình**, thân
  `overflow-y: auto`, không phần tử nào tràn ngang.
- [ ] Given chọn 1 ô còn 5, When bấm **+** hai lần, Then khối **Khung giờ đã chọn** hiện 3, ô hiện `×3`, tiền phòng
  = đơn giá × 3; nút **+** khoá khi chạm 5.
- [ ] Given một nhóm khai bảng giá vượt số phòng vật lý (tự tăng `so_luong` một dòng giá để thử — dữ liệu hiện tại đã đồng bộ), Then ô ghi **`còn <số phòng vật lý>`** và **+** khoá đúng số đó (kẹp `tranBanThucTe`).
- [ ] Given bỏ hết khung giờ phòng của một ngày còn 1 suất dịch vụ, Then dòng suất vẫn còn kèm viền đỏ và câu
  “Chưa có khung giờ phòng…”, bấm **+** của dòng đó bị khoá (L7′).
- [ ] Given chọn khung **Qua Đêm** ngày mai, Then chip dịch vụ ngày **kia** vẫn khoá “Chọn phòng
  trước”, và khối dịch vụ hiện ghi chú “Đơn qua đêm chỉ mua được dịch vụ của ngày nhận phòng…”.

## §11. Chênh lệch với code hiện tại

- **Luồng tạo đơn ở UC khác**: khối này chỉ tính tiền; tạo đơn + giữ tồn (transaction, `409`) nằm ở
  `UC-KH-DATPHONG-03` (bảng `phong_ton_ngay` + `dichvutonngay`), nút **Đặt phòng** ở `KhoiDatPhong.jsx`.
- **Chưa có đơn vị tính** cho giá dịch vụ ⇒ dòng tiền ghi “/ suất”, không gắn “/người”.
- Giá dịch vụ là **mốc mới nhất đã tới hạn lúc tải trang**; trang không tự cập nhật nếu khách sạn đổi giá
  trong lúc khách đang xem.
- Số suất tối đa của một ngày = `min(con_lai, 99)`; trần `con_lai` do API trả, trang không tự tính lại.
- Số phòng tối đa của một ô = `con_lai` của ô (API trả, đã kẹp theo số phòng vật lý). Bấm ô là chọn 1
  phòng; muốn nhiều hơn thì dùng khối **Khung giờ đã chọn**. Trần kỹ thuật gửi lên vẫn `1000` ở
  validator, nhưng BE kẹp lại theo tồn nên không thể vượt (`UC-KH-DATPHONG-03`).
- Popup chi tiết chỉ hiện những gì API đã trả: **toàn bộ** ảnh của dịch vụ (`anh_list`) nhưng **một**
  mô tả chung cho dịch vụ; không có đánh giá/ưu đãi/giá theo ngày của dịch vụ.

## §12. Câu hỏi mở

- Đã chốt 15/12/2026: chọn dịch vụ bằng **chip ngày + số suất theo ngày** (thay checkbox + một ô số
  lượng); tiền dịch vụ = Σ (số suất × đơn giá); cộng chung vào **một** dòng tạm tính.
- Đã chốt 16/12/2026: bấm **tên dịch vụ** mở **popup** xem toàn bộ thông tin + nút chọn nhanh; tên tách
  khỏi vùng bấm chip để không chọn nhầm ngày.
- Đã chốt 16/12/2026: popup hiện **mọi** ảnh trong `anh_list` bằng khung lớn + dải ảnh nhỏ.
- Đã chốt 15/12/2026: giới hạn số suất theo `soluot_toi_da` **có** áp dụng, theo từng ngày
  (`UC-KH-DATPHONG-02`); hết tồn thì ch���n ở giao diện.
- Đã chốt 17/12/2026: mỗi ô giá hiện **`còn N`**; bấm ô chọn **1 phòng**, đổi số phòng trong khối
  **Khung giờ đã chọn** (trần = `con_lai`), dòng tạm tính thêm số phòng. Dịch vụ chỉ chọn được cho
  ngày đã có khung giờ phòng.
- Đã chốt 18/12/2026: bỏ nhánh `D+1` — đơn qua đêm chỉ mua được dịch vụ của **ngày nhận phòng**;
  muốn dùng dịch vụ ngày trả phòng thì thuê thêm khung giờ ngày đó. Ghi chú hiện trong khối dịch vụ
  khi lựa chọn có ô qua đêm (`UC-KH-DATPHONG-02`, `UC-KH-DATPHONG-03`).
- Còn mở (không chặn): đơn vị tính của giá dịch vụ (suất / người / ngày); giá dịch vụ theo ngày; đánh giá
  dịch vụ trong popup.
