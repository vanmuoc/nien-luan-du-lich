# UC-KH-DATPHONG-01 — Khách chọn khung giờ và dịch vụ, xem tạm tính

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-DATPHONG-01` |
| Actor | Khách (công khai — không cần đăng nhập) |
| API | Dùng lại `GET /api/cong-khai/phong/:phongMa` — **không thêm endpoint, không có API ghi** |
| Màn hình | `/phong/:phongMa` — khối **Lịch giá và dịch vụ** |
| Quy tắc liên quan | `FE-CP-01`, `FE-RSP-01..18`, `API-07`, `E2E-01..07`, `NOFAB-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách chọn được **khung giờ** và **dịch vụ kèm số lượng**, thấy ngay **tiền phòng**, **tiền dịch vụ**
và **tạm tính chung** để cân nhắc trước khi liên hệ đặt. Bấm **tên dịch vụ** mở popup xem **toàn bộ**
thông tin của dịch vụ đó. Chưa tạo đơn, chưa giữ chỗ.

## §2. Tiền điều kiện

- Phòng đang xem thoả điều kiện công khai của `UC-KH-PHONG-01` §2.
- Lịch giá và khung giờ lấy từ cùng response chi tiết phòng; dịch vụ của khu lấy từ `dichVu`
  (`UC-KH-PHONG-02`) — không gọi thêm request.
- Dịch vụ **chưa có giá** (`gia = null`) vẫn hiện nhưng không chọn được.

## §3. Hậu điều kiện

- **Không ghi bảng nào.** Lựa chọn chỉ nằm trong state của trang; tải lại/đóng trang là mất.
- Dòng tạm tính = tiền phòng (các ô đã chọn) + tiền dịch vụ (số lượng × đơn giá).

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `lichGia` | mảng | Có | từ API: `[{ ngay, mucGia: [{ kg_ma, gia }] }]` |
| `khungGio` | mảng | Có | từ API: `kg_ma`, `kg_ten`, `kg_checkin`, `kg_checkout` |
| `dichVu` | mảng | Không | từ API: `dvks_ma`, `dvks_ten`, `dvks_mota`, `dmdvks_ten`, `gio_bat_dau`, `gio_ket_thuc`, `soluot_toi_da`, `gia`, `anh_chinh`, `anh_list` (`[{ link, mota, anhchinh }]`) |
| `daChon` | `Set<string>` | — | state FE, khoá `ngày|kg_ma` (`YYYY-MM-DD|KG…`) |
| `soLuongTheoMa` | object | — | state FE, `{ dvks_ma: 1..99 }` |

## §5. Dữ liệu ra

Không thêm API. Dòng tạm tính (một dòng duy nhất, ngay dưới khối dịch vụ):

```text
Đã chọn 2 khung giờ · 1 dịch vụ
Tiền phòng 1.150.000 đ · Dịch vụ 500.000 đ        Tạm tính 1.650.000 đ    Bỏ chọn
```

Ví dụ với `P0000140` (giá đang có: 08:00–12:00 = 500.000, 12:00–16:00 = 650.000, 16:00–18:00 =
800.000) và dịch vụ “Buffet sáng” 250.000:

| Khách chọn | Tiền phòng | Dịch vụ | Tạm tính |
|---|---|---|---|
| 12:00–16:00 hôm nay | 650.000 | 0 | 650.000 |
| + 08:00–12:00 ngày mai | 1.150.000 | 0 | 1.150.000 |
| + Buffet sáng × 2 | 1.150.000 | 500.000 | 1.650.000 |
| Buffet sáng tăng lên × 3 | 1.150.000 | 750.000 | 1.900.000 |

**Popup chi tiết dịch vụ** (`ChiTietDichVuModal`) — mở khi bấm **tên dịch vụ**, không phải API mới:

| Vùng | Nội dung |
|---|---|
| Đầu | Nhãn “Chi tiết dịch vụ” + tên dịch vụ (xuống dòng khi dài) + nút ✕ (40×40px) |
| Ảnh | Khung lớn 16:10 nền mat, `object-contain` giữ đúng tỉ lệ; **tất cả** ảnh trong `anh_list` hiện thành dải ảnh nhỏ (khung 96×64, `object-contain`), bấm ảnh nhỏ hoặc phím ← → để đổi ảnh lớn, có bộ đếm `x / n`; mỗi ảnh hiện `mota` của nó nếu có. Không có ảnh ⇒ icon danh mục, thiếu nữa mới tới “Chưa có ảnh dịch vụ” |
| Nhãn | Danh mục (`dmdvks_ten`), `Khu <khu_ten>`, và chip **“Đang chọn N suất”** khi dịch vụ đã chọn |
| Mô tả | `dvks_mota` **đầy đủ** (`whitespace-pre-line`, không cắt `line-clamp`); rỗng ⇒ “Khách sạn chưa cập nhật mô tả cho dịch vụ này.” |
| Bảng thông tin | Giờ phục vụ (`gio_bat_dau – gio_ket_thuc`), Số lượt phục vụ tối đa (`<n> lượt/ngày` / “Không giới hạn”), Khu phục vụ, Đơn giá (`Chưa có giá` khi `gia = null`) |
| Chân | “Tạm tính dịch vụ <số lượng × đơn giá> đ” + nút **Chọn dịch vụ** / **Xong** / **Bỏ chọn** (khi `gia = null`: nút khoá, ghi “Chưa có giá”) |

Đóng popup bằng nút ✕, phím `Esc` hoặc bấm lớp phủ; nền bị khoá cuộn khi popup mở; focus vào nút ✕
ngay khi mở. Popup là **state hiển thị tại chỗ**, không ghi gì và không làm đổi lựa chọn.

## §6. Luồng chính

1. Khách mở `/phong/:phongMa`; trang gọi `GET /api/cong-khai/phong/:phongMa?soNgay=14` (đã có).
2. Bảng giá hiện **cột = khung giờ** (tăng dần theo giờ nhận phòng), **hàng = ngày**; khách bấm ô để
   chọn nhiều ô, nhiều ngày (chi tiết ô khoá/chưa có giá ở `UC-KH-PHONG-01` §5).
3. Dưới bảng là khối **Dịch vụ chọn thêm**: mỗi dịch vụ một thẻ gồm ảnh (hoặc icon danh mục), tên,
   nhãn danh mục, mô tả ngắn (2 dòng), giờ phục vụ, số lượt tối đa/ngày, đơn giá và **checkbox**.
4. Bấm **tên dịch vụ** ⇒ mở popup chi tiết (§5) với **tất cả ảnh** của dịch vụ (khung lớn + dải ảnh
   nhỏ, đổi bằng ảnh nhỏ hoặc phím ← →), mô tả đầy đủ, khu phục vụ, giờ phục vụ, số lượt/ngày, đơn giá
   và nút chọn nhanh; bấm ✕ / `Esc` / lớp phủ để đóng. Bấm tên **không** tick checkbox (tên là `button`
   riêng, chỉ ô tick + ảnh nằm trong `label`).
5. Tick dịch vụ (hoặc bấm **Chọn dịch vụ** trong popup) ⇒ hiện ô **số lượng** (− / số / +), mặc định
   **1**; mỗi lần bấm cập nhật tạm tính ngay tại trình duyệt, **không** gọi API.
6. Dòng tạm tính đếm số khung giờ + số dịch vụ, tách rõ **Tiền phòng** và **Dịch vụ**, tổng = cộng hai
   phần; số tiền dùng `toLocaleString("vi-VN")` như các chỗ khác của trang.
7. Bấm **Bỏ chọn** ⇒ xoá cả khung giờ và dịch vụ, dòng tạm tính trở về câu hướng dẫn.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Chưa chọn gì | Dòng tạm tính hiện “Bấm vào ô giá để chọn khung giờ, chọn thêm dịch vụ nếu cần.” (không hiện “0 đ”) |
| A2 | Chỉ chọn dịch vụ, chưa chọn khung giờ | Vẫn hiện dòng tạm tính: `Đã chọn 0 khung giờ · 1 dịch vụ`, `Tiền phòng 0 đ`, tạm tính = tiền dịch vụ |
| A3 | Dịch vụ `gia = null` | Checkbox `disabled`, dòng giá ghi **“Chưa có giá”**, không cộng vào tạm tính |
| A4 | Giảm số lượng về 0 | Dịch vụ được bỏ chọn; nếu không còn gì chọn thì dòng tạm tính về câu hướng dẫn (A1) |
| A5 | Số lượng chạm 99 | Nút **+** bị khoá (`disabled`) — không cho số vô lý khi chưa có đơn vị tính |
| A6 | Đổi “Số ngày xem” | Trang gọi lại API và hiện skeleton nên khối chọn được dựng lại: **lựa chọn ô + dịch vụ đặt lại về rỗng**. Hàm `tongTienPhong` cũng chỉ cộng ô **còn trong `lichGia`**, nên khoá lạc không bao giờ làm sai tổng |
| A7 | Khu chưa gắn dịch vụ (`dichVu = []`) | Khối dịch vụ hiện “Khu này chưa cập nhật dịch vụ.”; bảng giá và tạm tính vẫn chạy |
| A8 | Phòng chưa có khung giờ / lịch giá rỗng | Bảng hiện ghi chú rỗng của `UC-KH-PHONG-01`; khối dịch vụ vẫn hiện và vẫn chọn được |
| A9 | Dịch vụ `gia = null` | Popup vẫn mở và hiện đủ thông tin; ô Đơn giá ghi **“Chưa có giá”**, nút chọn bị `disabled` |
| A10 | Bấm tên dịch vụ | Chỉ mở popup — **không** tick/bỏ tick checkbox, không đổi tạm tính |
| A11 | Dịch vụ đang chọn, mở popup | Chip “Đang chọn N suất”, chân popup hiện số tiền tương ứng và nút **Xong** + **Bỏ chọn** |
| A12 | Popup đang mở, đổi “Số ngày xem” | Trang tải lại, khối chọn được dựng lại nên popup đóng (cùng lý do A6) |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Kết quả |
|---|---|---|---|---|
| E1 | 404 / 500 | `NOT_FOUND` / `INTERNAL_ERROR` | Không tải được chi tiết phòng | Trang hiện trạng thái lỗi + “Thử lại” sẵn có; không có khối chọn |
| E2 | — | — | `gia` không phải số, `0` hoặc âm (dữ liệu bẩn) | `giaHopLe` trả `null` ⇒ coi như chưa có giá, không cộng, không crash |
| E3 | — | — | `daChon` còn khoá của ô không nằm trong `lichGia` hiện tại | Bỏ qua khi tính tổng (không báo lỗi) |
| E4 | — | — | Số lượng không phải số nguyên dương | `chuanHoaSoLuong` đưa về `0` (bỏ chọn) hoặc kẹp `99` |

Không có request ghi nào từ khối này nên không có lỗi 4xx/5xx của đặt phòng.

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Frontend | `frontend/src/components/khachhang/KhoiDatPhong.jsx` (state + dòng tạm tính), `ChonDichVu.jsx` (thẻ chọn + số lượng + mở popup), `ChiTietDichVuModal.jsx` (popup chi tiết dịch vụ), `PhongLichGiaCongKhai.jsx` (bảng giá, nhận `daChon`/`onDoiChon`), `datPhong.js` (`khoaO`, `giaHopLe`, `chuanHoaSoLuong`, `tongTienPhong`, `tongTienDichVu`, `gioNgan`, `moTaGioPhucVu`), `frontend/src/pages/khachhang/ChiTietPhong.jsx` |
| API / Model | Dùng lại `GET /api/cong-khai/phong/:phongMa` → `phongCongKhaiService.getChiTietPhong` → `phongCongKhaiModel.getDichVuTheoKhu` + `getAnhDichVuTheoKhu` (thêm `anh_list`, cùng request) |
| Liên quan | `UC-KH-PHONG-01` §5 (bảng giá + ô khoá), `UC-KH-PHONG-02` (dữ liệu `dichVu` của khu) |

## §10. Tiêu chí nghiệm thu

- [x] Given `P0000140`, When chọn `12:00–16:00` hôm nay + `08:00–12:00` ngày mai + “Buffet sáng” × 2,
  Then dòng tạm tính hiện `Đã chọn 2 khung giờ · 1 dịch vụ`, `Tiền phòng 1.150.000 đ · Dịch vụ 500.000 đ`,
  `Tạm tính 1.650.000 đ`.
- [x] Given đang chọn 2 suất, When bấm **+** một lần, Then dịch vụ thành 3 suất, `Dịch vụ 750.000 đ`
  (kiểm cùng 1 khung 650.000: `Tạm tính 1.400.000 đ`).
- [x] Given đang chọn 1 suất, When bấm **−**, Then dịch vụ được bỏ chọn, thẻ mất viền chọn và tiền dịch vụ
  biến khỏi dòng tạm tính.
- [ ] Given dịch vụ chưa có mốc giá, Then checkbox `disabled`, hiện “Chưa có giá”, không cộng vào tạm tính
  (dữ liệu dev hiện mỗi khu có đúng 1 dịch vụ **có** giá nên chưa thử được trên UI; hàm `giaHopLe`/`tongTienDichVu`
  đã kiểm bằng `node`: `null`, `0`, `""`, `"-5"`, `"abc"` ⇒ không cộng).
- [x] Given chỉ tick dịch vụ mà chưa bấm ô giá nào, Then `Đã chọn 0 khung giờ`, `Tiền phòng 0 đ`, tạm tính
  bằng tiền dịch vụ (`Tạm tính 250.000 đ`).
- [x] Given bấm **Bỏ chọn**, Then cả khung giờ và dịch vụ về 0 và dòng tạm tính hiện lại câu hướng dẫn.
- [x] Given đổi “Số ngày xem” từ 14 → 7, Then bảng còn 7 dòng, trang gọi lại API và lựa chọn được đặt lại
  (A6); hàm `tongTienPhong` chỉ cộng ô còn trong `lichGia`.
- [x] Given mở trang, Then tab Network **không có request mới** ngoài `GET /api/cong-khai/phong/:phongMa`
  (mọi phép tính chạy tại trình duyệt).
- [x] Given bề rộng 305px (đo trong iframe 320px), Then lưới thẻ dịch vụ **1 cột** (272,8px), không phần tử
  nào tràn ra ngoài khung cuộn, `scrollWidth = clientWidth = 305`; nút số lượng đo được **40×40px**, ảnh
  `object-contain` (rộng 96px). Lớp `2xl:grid-cols-3` lo phần màn rộng.
- [x] `npx eslint` (5 file FE, exit 0), `npm run build` (✓ 1,11s), `npm test` backend (215 pass / 0 fail).
- [x] Given bấm **tên “Buffet sáng”**, Then mở popup `role="dialog"` có tên dịch vụ, ảnh `object-contain`
  (518×323 trong khung 16:10), danh mục “Dịch Vụ Ăn Uống”, khu “Khu A”, mô tả, `06:00 – 09:00`,
  `200 lượt/ngày`, `250.000 đ`; checkbox vẫn `false`, tạm tính không đổi; focus vào nút ✕.
- [x] Given popup đang mở, When bấm `Esc`, Then popup đóng và `document.body.style.overflow` trở lại `""`
  (bấm ✕/lớp phủ dùng cùng `onDong`).
- [x] Given popup mở khi dịch vụ chưa chọn, When bấm **Chọn dịch vụ**, Then chip **“Đang chọn 1 suất”**,
  chân popup `Tạm tính dịch vụ 250.000 đ`, checkbox thành `true`, dòng tạm tính `Tạm tính 250.000 đ`;
  bấm **Bỏ chọn** trong popup ⇒ ra khỏi tạm tính và nút trở lại “Chọn dịch vụ”; bấm **Xong** ⇒ đóng popup,
  lựa chọn giữ nguyên.
- [x] Given bề rộng 320px (iframe), Then popup rộng **288px = 90vw**, cao 683px ≤ 90dvh, dính đáy màn hình
  (`rounded-t-3xl`), thân `overflow-y: auto`, không phần tử nào tràn ngang (`scrollWidth = 320`).
- [x] Given dịch vụ có **nhiều ảnh** (`anh_list`), Then popup hiện khung lớn `object-contain` (518×324) +
  dải **tất cả** ảnh nhỏ (94×62, `object-contain`), bộ đếm `1 / n`; bấm ảnh nhỏ thứ 2 ⇒ `2 / 2`, `2 / 4`,
  ảnh lớn đổi đúng tệp; phím `←` quay lại ảnh trước; ảnh chỉ có 1 tấm thì ẩn nút ◀ ▶, dải ảnh nhỏ và bộ đếm.
- [x] Given bề rộng 320px, When mở popup có nhiều ảnh, Then khung lớn **253×158**, dải ảnh nhỏ
  `scrollWidth = clientWidth = 254`, `documentElement.scrollWidth = 320` (không tràn ngang).

## §11. Chênh lệch với code hiện tại

- **Chưa có API đặt phòng/giữ chỗ**: khối này chỉ tính tiền, chưa trừ tồn, chưa khoá khung giờ, chưa tạo
  `don_dat_phong`/`chi_tiet_dat_phong`.
- **Chưa áp `soluot_toi_da`** (lượt/ngày) cho số lượng dịch vụ: đó là giới hạn phục vụ trong ngày, không
  phải hạn mức của một lượt đặt; số lượng chỉ kẹp 1..99.
- **Chưa có đơn vị tính** cho giá dịch vụ ⇒ dòng tiền ghi số tiền, không gắn “/người”, “/suất”.
- Giá dịch vụ là **mốc mới nhất đã tới hạn lúc tải trang**; trang không tự cập nhật nếu khách sạn đổi giá
  trong lúc khách đang xem.
- Khối xem dịch vụ cũ (`DichVuTheoKhu`) đã **gộp** vào khối chọn: `UC-KH-PHONG-02` nay chỉ còn hợp đồng
  dữ liệu `khu` + `dichVu`, giao diện thuộc UC này.
- Popup chi tiết chỉ hiện những gì API đã trả: **toàn bộ** ảnh của dịch vụ (`anh_list`, ảnh chính đứng
  đầu) nhưng **một** mô tả chung cho dịch vụ; không có đánh giá/ưu đãi/giá theo ngày của dịch vụ. Muốn
  thêm phải mở rộng response chi tiết phòng (`UC-KH-PHONG-02`) — chưa làm.

## §12. Câu hỏi mở

- Đã chốt 15/12/2026: chọn dịch vụ bằng **checkbox + số lượng**; tiền dịch vụ = **đơn giá × số lượng**;
  cộng chung vào **một** dòng tạm tính (tách “Tiền phòng” / “Dịch vụ”); **gộp** khối dịch vụ xuống dưới
  bảng giá thay vì để khối chỉ-xem ở cột trái.
- Đã chốt 16/12/2026: bấm **tên dịch vụ** mở **popup** xem toàn bộ thông tin (ảnh lớn, mô tả đầy đủ,
  giờ phục vụ, số lượt/ngày, khu, đơn giá) + nút chọn nhanh; tên tách khỏi `label` để không tick nhầm.
- Đã chốt 16/12/2026 (yêu cầu “khách bấm vào phải hiện tất cả ảnh”): popup hiện **mọi** ảnh trong
  `anh_list` bằng khung lớn + dải ảnh nhỏ, không chỉ ảnh chính.
- Cần chốt sau (không chặn):
  - Có giới hạn số lượng theo `soluot_toi_da` không (hiện chỉ kẹp 99)?
  - Đơn vị tính của giá dịch vụ (suất / người / ngày) để ghi hậu tố và nhân đúng.
  - Có cần lịch phục vụ theo ngày / đánh giá của dịch vụ trong popup không?
  - Khi có API đặt phòng: gửi lựa chọn khung giờ + dịch vụ + **giá tại thời điểm chọn** lên server, và
    xử lý tranh chấp khi hai khách chọn cùng một khung giờ.
