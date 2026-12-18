# UC-KH-DATPHONG-02 — Khách chọn dịch vụ theo ngày, chặn khi hết tồn trong ngày

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-DATPHONG-02` |
| Actor | Khách (công khai — không cần đăng nhập); khách sạn chỉ **xem** tồn |
| API | `GET /api/cong-khai/phong/:phongMa?soNgay=7\|14\|30` (thêm `dichVu[].ton_theo_ngay`); `GET /api/dich-vu-ks/:id/ton?soNgay=7` (**mới**, `verifyToken` + `requireRole('hotel')`, chỉ đọc) |
| Màn hình | `/phong/:phongMa` — khối **Dịch vụ chọn thêm** + popup chi tiết dịch vụ; `/hotel/dich-vu` — drawer **Sửa dịch vụ** (khối “Tồn 7 ngày tới”) |
| Quy tắc liên quan | `FE-CP-01`, `FE-RSP-01..18`, `FE-PAG-01`, `API-07`, `E2E-01..07`, `DB-RO-01..07`, `NOFAB-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách chọn được **dịch vụ theo từng ngày** trong cửa sổ ngày đang xem (7/14/30 ngày, khớp bảng giá):
mỗi ngày một số suất, ngày nào hết tồn thì **không chọn được** và hiện rõ "Hết chỗ". **Chỉ ngày
khách đã chọn khung giờ phòng mới mua được dịch vụ** (L5, chốt 17/12/2026; siết lại 18/12/2026:
khung **qua đêm không** mở thêm ngày trả phòng — chỉ hiện ghi chú nhắc khách). Khách sạn xem
được tồn **7 ngày tới** ngay trong form dịch vụ để biết trần đang bị trừ thế nào. Đợt này **chưa có
luồng ghi**: tồn chỉ đọc từ bảng `dichvutonngay`, chưa giữ chỗ thật.

## §2. Tiền điều kiện

- Phòng đang xem thoả điều kiện công khai của `UC-KH-PHONG-01` §2.
- Migration `backend/db/migrations/011_dichvutonngay.sql` đã chạy: bảng `dichvutonngay` tồn tại
  (PK `(dvks_ma, dvtn_ngay)`, `dvtn_conlai >= 0`).
- `dichvuks.dvks_soluotphucphutoidatrongngay` là **trần suất mỗi ngày**, bắt buộc `>= 1` khi lưu
  (`UC-KS-DICHVUKS-01` §4). Dịch vụ cũ còn `0` được đọc phòng thủ thành “không giới hạn”.
- Bảng `dichvutonngay` **không có dòng** cho một ngày ⇒ ngày đó còn đủ trần (không phải seed trước).

## §3. Hậu điều kiện

- **Không ghi bảng nào** từ phía khách: lựa chọn chỉ nằm trong state trang (`soLuongTheoNgay`).
- Khách sạn chỉ đọc: `GET /api/dich-vu-ks/:id/ton` không tạo/sửa dòng `dichvutonngay`.
- Dòng tạm tính = tiền phòng + Σ (số suất × đơn giá) của **mọi cặp (dịch vụ, ngày)** đã chọn.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `soNgay` (query) | số nguyên | Không | 1..30, mặc định 14 (trang khách) / 7 (API tồn của khách sạn) |
| `dichVu[].ton_theo_ngay` | mảng | Có | `[{ ngay: "YYYY-MM-DD", toi_da, da_dung, con_lai }]`, đúng `soNgay` phần tử, tăng dần |
| `dichVu[].soluot_toi_da` | số nguyên | Có | trần mỗi ngày (`dvks_soluotphucphutoidatrongngay`); `0` = dữ liệu cũ ⇒ “không giới hạn” |
| `dichVu[].gio_ket_thuc` | giờ `HH:MM:SS` | Không | dùng để khoá **hôm nay** khi đã qua giờ phục vụ |
| `soLuongTheoNgay` (state FE) | object | — | khoá `"<dvks_ma>|<YYYY-MM-DD>"` → `1..min(con_lai, 99)` |
| `ngayDaChon` (state FE) | `Set<string>` | — | ngày `YYYY-MM-DD` đã có khung giờ phòng được chọn ⇒ tô nổi chip ngày |

## §5. Dữ liệu ra

`GET /api/cong-khai/phong/:phongMa` — mỗi phần tử `dichVu[]` thêm:

```json
{
  "dvks_ma": "DVS0000002",
  "dvks_ten": "Buffet sáng",
  "gio_bat_dau": "06:00:00",
  "gio_ket_thuc": "09:00:00",
  "soluot_toi_da": 200,
  "ton_theo_ngay": [
    { "ngay": "2026-12-15", "toi_da": 200, "da_dung": 0, "con_lai": 200 },
    { "ngay": "2026-12-16", "toi_da": 200, "da_dung": 200, "con_lai": 0 },
    { "ngay": "2026-12-17", "toi_da": 200, "da_dung": 197, "con_lai": 3 }
  ],
  "gia": 250000
}
```

`GET /api/dich-vu-ks/:id/ton?soNgay=7` (khách sạn, chỉ đọc):

```json
{
  "data": {
    "dvks_ma": "DVS0000002",
    "dvks_ten": "Buffet sáng",
    "toi_da": 200,
    "tu_ngay": "2026-12-15",
    "den_ngay": "2026-12-21",
    "ton_theo_ngay": [
      { "ngay": "2026-12-15", "toi_da": 200, "da_dung": 0, "con_lai": 200 },
      { "ngay": "2026-12-16", "toi_da": 200, "da_dung": 200, "con_lai": 0 }
    ]
  }
}
```

Công thức (chốt 15/12/2026):

```text
cap     = dichvuks.dvks_soluotphucphutoidatrongngay        -- trần mỗi ngày
con_lai = cap > 0 ? LEAST(COALESCE(dvtn_conlai, cap), cap) : null   -- null = không giới hạn
da_dung = cap - con_lai
```

- **Thiếu dòng** `dichvutonngay` ⇒ `con_lai = cap`.
- Có dòng nhưng **lớn hơn trần** (khách sạn vừa giảm trần) ⇒ kẹp về `cap`.
- `cap = 0` (dữ liệu cũ) ⇒ `con_lai = null`, giao diện ghi “Không giới hạn” và **không** chặn.

Giao diện:

| Vùng | Nội dung |
|---|---|
| Thẻ dịch vụ | Ảnh, tên, danh mục, mô tả 2 dòng, giờ phục vụ, `Tối đa N suất/ngày`, `X đ / suất`; chip tổng `N suất · M ngày` khi đã chọn |
| Dải ngày | Chip cuộn ngang **trong thẻ**: `dd/MM` + `còn N` / `Hết chỗ` / `Đã hết giờ phục vụ` / `Không giới hạn`; chip đang chọn ghi thêm `×N`; ngày có khung giờ phòng đã chọn được viền nổi |
| Ô số lượng | Mỗi ngày đã chọn **một dòng riêng**: `Ngày dd/MM · còn N` + nút − / số / + + số tiền của ngày đó |
| Popup chi tiết | Thêm khối **Tồn 7 ngày tới** (mỗi ngày một chip, ngày đã chọn ghi `×N`); chân popup: `Tạm tính dịch vụ <tổng> đ · N suất / M ngày` |
| Dòng tạm tính | `Đã chọn 2 khung giờ · 3 suất dịch vụ (2 ngày)`, `Tiền phòng … · Dịch vụ …`, `Tạm tính …` |
| Drawer khách sạn | Khối **Tồn 7 ngày tới** dưới ô “Số lượt phục vụ tối đa / ngày” + dòng `trần N suất/ngày`; đủ loading / rỗng / lỗi |

## §6. Luồng chính

1. Khách mở `/phong/:phongMa`; trang gọi `GET /api/cong-khai/phong/:phongMa?soNgay=14` (một request,
   không thêm request nào cho tồn).
2. Service dựng cửa sổ ngày bằng `dsNgay(tuNgay, soNgay)` (`formatDateOnly` theo giờ server), lấy
   `dichVuRows` của khu rồi gọi `TonDichVuModel.getTheoKhoang(dvksMaList, tuNgay, denNgay)` —
   **một** truy vấn `WHERE dvks_ma = ANY($1) AND dvtn_ngay BETWEEN $2 AND $3`, không N+1.
3. `gomTonTheoDichVu` gom rows thành `Map<dvks_ma, Map<ngay, con_lai>>`; `buildTonTheoNgay` dựng
   `ton_theo_ngay` cho **từng** dịch vụ, đúng bộ ngày của `lichGia`.
4. Trang khách vẽ dải chip ngày cho mỗi dịch vụ; chip ngày hôm nay đã qua `gio_ket_thuc` bị khoá.
   Chip của ngày **chưa chọn khung giờ phòng** cũng khoá, ghi “Chọn phòng trước”; ngày trả phòng
   của khung qua đêm **cũng khoá** (L5, chốt 18/12/2026) và khối dịch vụ hiện ghi chú nhắc khách.
5. Khách bấm một chip còn chỗ ⇒ `soLuongTheoNgay["<ma>|<ngay>"] = 1`, hiện dòng số lượng của ngày đó.
6. Bấm `+` / `−` cập nhật số suất của **đúng ngày đó**; nút `+` khoá khi chạm `min(con_lai, 99)`;
   giảm về 0 ⇒ bỏ ngày khỏi lựa chọn.
7. Tạm tính cộng lại ngay tại trình duyệt (`tongTienDichVuTheoNgay`), không gọi API.
8. Bấm **tên dịch vụ** ⇒ popup hiện bảng tồn 7 ngày; nút chọn nhanh lấy **ngày còn chỗ đầu tiên**.
9. Đổi “Số ngày xem” ⇒ trang tải lại và khối chọn được dựng lại (khoá `key`), lựa chọn dịch vụ về rỗng
   (giống quy tắc A6 của `UC-KH-DATPHONG-01`).
10. Khách sạn mở drawer **Sửa dịch vụ** ⇒ `useTonDichVuKS` gọi `GET /api/dich-vu-ks/:id/ton?soNgay=7`,
    hiện khối tồn (chỉ đọc).

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Ngày `con_lai = 0` | Chip `disabled` + nhãn **“Hết chỗ”**; nút `+` không mở được cho ngày đó |
| A2 | Hôm nay đã qua `gio_ket_thuc` phục vụ | Chip hôm nay `disabled` + **“Đã hết giờ phục vụ”**, kể cả khi còn suất |
| A3 | Trần `0` (dữ liệu cũ) | `con_lai = null` ⇒ nhãn **“Không giới hạn”**, chọn bình thường, không kẹp theo tồn |
| A4 | Ngày không có dòng `dichvutonngay` | `con_lai = cap` ⇒ nhãn `còn <cap>` |
| A14 | Ngày chưa chọn khung giờ phòng | Chip `disabled` + **“Chọn phòng trước”**, tiêu đề “Chọn khung giờ phòng ngày này trước”; khối dịch vụ có liên kết nhảy xuống bảng giá |
| A15 | Bỏ hết khung giờ phòng của ngày đang có suất dịch vụ | Suất **không bị xoá** (L7′); dòng số lượng viền đỏ + “Chưa có khung giờ phòng — chọn phòng lại ngày này hoặc bỏ suất”, nút `+` khoá; gửi đơn bị chặn (`UC-KH-DATPHONG-03` E7) |
| A16 | Popup, ngày chưa chọn phòng | Chip tồn ghi “Chưa chọn phòng”; nút **Chọn ngày còn chỗ** chỉ chọn ngày có phòng, không còn ngày thì khoá + ghi “Chọn phòng trước” |
| A5 | Khách sạn giảm trần dưới số đã ghi | `con_lai` kẹp về trần mới; **không hồi tố** các ngày đã phát sinh |
| A6 | Dịch vụ chưa có giá (`gia = null`) | Toàn bộ chip `disabled`, ghi “Chưa có giá”, không cộng tạm tính |
| A7 | Bấm lại chip đang chọn | Bỏ ngày đó khỏi lựa chọn (về 0) |
| A8 | Chọn nhiều ngày cho một dịch vụ | Mỗi ngày một dòng số lượng; chip tổng ghi `N suất · M ngày` |
| A9 | Đổi “Số ngày xem” | Dựng lại khối chọn: lựa chọn ô giá + dịch vụ đều về rỗng |
| A10 | Popup mở, dịch vụ chưa chọn | Nút **Chọn ngày còn chỗ** thêm 1 suất cho ngày còn chỗ đầu tiên; không có ngày nào ⇒ nút khoá, ghi “Hết chỗ” |
| A11 | Popup mở, đã chọn nhiều ngày | Chip `Đang chọn N suất · M ngày`; **Bỏ chọn** xoá mọi ngày của dịch vụ đó |
| A12 | Cửa sổ ngày đổi mà state còn khoá cũ | `tongTienDichVuTheoNgay` bỏ qua khoá không còn trong `dichVu`/ngày ⇒ không cộng nhầm |
| A13 | Mở drawer **Thêm dịch vụ** | Không hiện khối tồn (chưa có `dvks_ma`); ô số lượt/ngày mặc định **1** |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message / kết quả |
|---|---|---|---|---|
| E1 | 404 / 500 | `NOT_FOUND` / `INTERNAL_ERROR` | Không tải được chi tiết phòng | Trang hiện lỗi + “Thử lại”, không có khối chọn |
| E2 | 422 | `VALIDATION_ERROR` | `soNgay` của API tồn ngoài 1..30 hoặc không nguyên | `Số ngày phải là số nguyên trong khoảng 1 - 30` |
| E3 | 404 | `NOT_FOUND` | `:id` dịch vụ không thuộc khách sạn đang đăng nhập | `Không tìm thấy dịch vụ` (`BE-AUTH-10`) |
| E4 | — | — | `dvtn_conlai` dữ liệu bẩn (âm/chữ) | Kẹp `0` (`buildTonTheoNgay`), không crash |
| E5 | — | — | Số suất không phải số nguyên dương | `chuanHoaSoLuong` đưa về `0` (bỏ chọn) hoặc kẹp `99` |

Không có request ghi nào từ khối này nên chưa có lỗi `409` tranh suất.

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Migration | `backend/db/migrations/011_dichvutonngay.sql` (+ `.down.sql`), dữ liệu mẫu `011_dichvutonngay_mau.sql` |
| Model (dùng chung) | `backend/src/models/shared/tonDichVuModel.js` → `getTheoKhoang` |
| Model (khách) | `backend/src/models/khachhang/phongCongKhaiModel.js` → `getDichVuTheoKhu` (đã có `dvks_soluotphucphutoidatrongngay`) |
| Util thuần | `backend/src/shared/utils/tonDichVu.js` → `buildTonTheoNgay`, `gomTonTheoDichVu` (+ `tonDichVu.test.js`) |
| Service (khách) | `backend/src/services/khachhang/phongCongKhaiService.js` → `getChiTietPhong` |
| Service (khách sạn) | `backend/src/services/khachsan/dichVuKSService.js` → `getTon` |
| Controller / Route | `backend/src/controllers/khachsan/dichVuKSController.js` → `getTon`; `backend/src/routes/khachsan/dichVuKSRoutes.js` → `GET /:id/ton` |
| Validator | `backend/src/validators/khachsan/dichVuKSValidator.js` → `validateDichVuKSTonQuery`, `dvks_soluotphucphutoidatrongngay` bắt buộc `>= 1` |
| Frontend (khách) | `frontend/src/components/khachhang/ChonDichVu.jsx`, `datPhong.js` (`khoaDichVu`, `tinhTrangNgayDichVu`, `soLuongToiDaNgay`, `tongTienDichVuTheoNgay`, `tapNgayPhongHopLe`, `ngayThieuPhongCuaDichVu`), `KhoiDatPhong.jsx`, `ChiTietDichVuModal.jsx`, `frontend/src/pages/khachhang/ChiTietPhong.jsx` |
| Frontend (khách sạn) | `frontend/src/hooks/useTonDichVuKS.js`, `frontend/src/components/hotel/dichvuks/TonDichVuKSBlock.jsx`, `DichVuKSForm.jsx`, `frontend/src/pages/hotel/DichVuKSCRUD.jsx`, `frontend/src/services/khachsan/dichVuKSService.js` |
| Liên quan | `UC-KH-DATPHONG-01` (tạm tính), `UC-KH-PHONG-02` (payload `dichVu`), `UC-KS-DICHVUKS-01` (trần/ngày + endpoint tồn) |

## §10. Tiêu chí nghiệm thu

- [x] Given `DVS0000002` trần 200, không có dòng `dichvutonngay`, Then `GET /api/cong-khai/phong/P0000140`
  trả `ton_theo_ngay` đủ 14 phần tử, mỗi phần tử `con_lai = 200`, `da_dung = 0` (kiểm 15/12/2026).
- [x] Given có dòng `(DVS0000002, ngày mai, 0)` và `(DVS0000002, ngày kia, 3)`, Then ngày mai hiện
  **“Hết chỗ”** (chip `disabled`), ngày kia hiện **“còn 3”** và `+` khoá ở 3 (kiểm 15/12/2026 trên UI).
- [x] Given ngày kia còn 3, When chọn ngày đó rồi bấm `+` 3 lần, Then số suất dừng ở **3**, nút `+`
  `disabled`, dòng tạm tính `3 suất dịch vụ (1 ngày)`, tiền dịch vụ `750.000 đ` (kiểm 15/12/2026).
- [ ] Given chọn 2 ngày cho cùng dịch vụ, Then chip tổng `N suất · 2 ngày` và mỗi ngày một dòng số lượng.
- [ ] Given bấm lại chip đang chọn, Then ngày đó bị bỏ, số suất và tạm tính giảm tương ứng.
- [ ] Given hôm nay đã qua `09:00`, Then chip hôm nay `disabled` + “Đã hết giờ phục vụ”.
- [ ] Given đổi “Số ngày xem” 14 → 7, Then lựa chọn dịch vụ về rỗng và dải chip còn 7 ngày.
- [ ] Given mở `/hotel/dich-vu`, sửa `DVS0000002`, Then khối “Tồn 7 ngày tới” hiện đủ 7 chip, có
  “Hết chỗ” ở ngày có dòng `0`, không có request ghi nào.
- [ ] Given bề rộng 320 → 2560, Then `documentElement.scrollWidth - clientWidth = 0` (dải chip cuộn
  trong thẻ, không tràn trang); chip ngày và nút `−`/`+` cao ≥ 40px (đo 43px ở iframe 320px).
- [ ] `npm test` backend pass toàn bộ; `npx eslint` các file FE đã sửa exit 0; `npm run build` thành công.

## §11. Chênh lệch với code hiện tại

- **Chưa có API ghi/giữ chỗ** (UC này chỉ đọc): không có endpoint nào trừ `dichvutonngay`. Hai khách cùng
  thấy “còn 1” vẫn cùng chọn được trên giao diện; chặn cứng nằm ở luồng đặt phòng
  (`UC-KH-DATPHONG-03`, transaction + `409` + trừ `dichvutonngay`).
- **Tồn theo dịch vụ + ngày**, không theo khu: một dịch vụ phục vụ nhiều khu dùng chung một pool.
- **Đổi trần không hồi tố**: `dvks_soluotphucphutoidatrongngay` mới chỉ áp cho lần đọc (kẹp `LEAST`),
  không ghi lại các dòng `dichvutonngay` đã có.
- **Huỷ/hoàn suất** phải cộng lại thủ công bằng SQL (chưa có luồng nghiệp vụ).
- Bảng **không** FK sang `chitiethd_dvks`/`hoadonkhachsan`: bảng tồn chỉ là số tổng hợp theo ngày,
  hoá đơn lo phần tiền; muốn đối soát từng dòng phải làm bảng sử dụng riêng.
- Khối “Tồn 7 ngày tới” của khách sạn **chỉ đọc** — chưa cho khách sạn sửa tay số còn lại.

## §12. Câu hỏi mở

- Đã chốt 15/12/2026: bảng `dichvutonngay(dvks_ma, dvtn_ngay, dvtn_conlai, dvtn_capnhat)` — **không**
  có `dvsd_ma`/`dadung`; trần đọc từ `dichvuks`; thiếu dòng = đủ trần.
- Đã chốt 15/12/2026: đợt này **chỉ đọc**, dữ liệu mẫu nạp bằng SQL (`011_dichvutonngay_mau.sql`).
- Đã chốt 15/12/2026: `dvks_soluotphucphutoidatrongngay = 0` **bị chặn khi lưu** (validator `>= 1`);
  dữ liệu cũ `0` vẫn đọc được và hiểu là “không giới hạn”.
- Đã chốt 15/12/2026: hôm nay đã qua giờ phục vụ ⇒ khoá ngày hôm nay.
- Đã chốt 15/12/2026: đổi “Số ngày xem” ⇒ reset lựa chọn (giống A6 của `UC-KH-DATPHONG-01`).
- Đã chốt 17/12/2026: dịch vụ chỉ mua cho ngày khách **đã chọn khung giờ phòng** (không cần đủ mọi
  khung giờ trong ngày). Bỏ hết phòng của một ngày thì suất dịch vụ **không tự xoá** — chặn ở bước
  gửi (`UC-KH-DATPHONG-03`), để khách không mất lựa chọn do bấm nhầm.
- Đã chốt 18/12/2026: bỏ nhánh `D+1` — khung qua đêm chỉ mua được dịch vụ của **ngày nhận phòng**;
  ngày trả phòng muốn có dịch vụ thì phải thuê thêm khung giờ ngày đó. Khối dịch vụ hiện ghi chú khi
  lựa chọn có ô qua đêm (`coQuaDem`), không chỉ khoá chip im lặng.
