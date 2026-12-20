# UC-KS-PHISAN-01 — Khách sạn trả phí sàn trong 15 ngày bằng VietQR (mã QR sống 15 phút), webhook SePay tự xác nhận

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-PHISAN-01` |
| Actor | `khachsan` (role `hotel`) |
| API | `GET /api/phi-san-ks`, `GET /api/phi-san-ks/tong-hop`, `POST /api/phi-san-ks/lap-phieu`, `GET /api/phi-san-ks/:ttpsMa`, `GET /api/phi-san-ks/:ttpsMa/don`, `POST /api/phi-san-ks/:ttpsMa/ma-moi`; webhook do phía sàn nhận: `POST /api/webhook/sepay/stmdt/:stmdtlMa/:nhgMa` |
| Màn hình | `/hotel/phi-san` (danh sách phiếu + khối “đơn chưa lập phiếu”), `/hotel/phi-san/:ttpsMa` (chi tiết + QR có đếm ngược + đơn trong phiếu) |
| Quy tắc liên quan | `PHISAN-01..13`, `GIA-01..08`, `SEC-10`, `BE-AUTH-10`, `BE-CT-01`, `BE-SV-04`, `FE-PAG-01..14`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07`, `DB-RO-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn biết **còn nợ sàn bao nhiêu, hạn trả ngày nào và đơn nào đã trễ**, mở phiếu để quét VietQR trả đúng số tiền/nội dung; mã QR chỉ hiện **15 phút** mỗi lần tạo (giống hạn giữ chỗ khi khách đặt phòng), hết hạn thì bấm **Tạo mã mới** — số tiền không đổi. Khi tiền về, webhook SePay tự chuyển phiếu sang “Đã thanh toán” mà khách sạn không phải báo lại. Khách sạn cũng **trả sớm** được bằng nút “Trả ngay”.

## §2. Tiền điều kiện

- Đã đăng nhập với role `hotel`; `ks_ma` luôn lấy từ token (`getHotelId`), **không** nhận từ query/body (`SEC-10`).
- Có ít nhất một đơn của khách sạn đã thanh toán và còn nợ phí sàn: `hdks_trangthai_tt = 'DA_THANH_TOAN'`, `hdks_phisan > 0`, `hdks_ttps_ma IS NULL`.
- Đã chạy `backend/db/migrations/017_phi_san_thu.sql` **và** `018_phi_san_han_tra.sql` (cột `hdks_phisan_han`, `ttps_han`, unique `uq_ttps_ks_mo`). `020_phi_san_han_qr.sql` (cột `ttps_han_qr` — hạn hiệu lực mã QR, `PHISAN-13`) **chờ người dùng chạy**. Người dùng tự chạy — AI không chạy DDL/DML (`DB-RO-01..07`).
- Muốn có QR: sàn đã cấu hình tài khoản nhận phí mặc định có `nganhang.nhg_bin`.

## §3. Hậu điều kiện

- Danh sách phiếu của **đúng** khách sạn đang đăng nhập, phân trang phía server, sắp xếp theo hạn gần nhất.
- Mở trang ⇒ BE quét lazy lập phiếu cho các đơn **đã đến hạn** (`hdks_phisan_han <= current_date`, dùng chung `PhiSanThuService.quetDenHan`), nên khách sạn thấy phiếu mà không phải chờ sàn bấm tay.
- Mỗi khách sạn tối đa **một phiếu mở** (`uq_ttps_ks_mo`); phiếu gom **mọi** đơn chưa trả, `ttps_han` = hạn sớm nhất.
- `POST /api/phi-san-ks/lap-phieu` (“Trả ngay”) lập phiếu **dù chưa đến hạn** (gom mọi đơn chưa trả); nếu đang có phiếu mở thì trả lại đúng phiếu đó với `da_co: true` — không tạo phiếu thứ hai, không đổi QR/số tiền.
- Xem chi tiết ⇒ `qr_url` dựng từ **snapshot** trên phiếu; nếu sàn chưa cấu hình tài khoản, BE bù snapshot đúng một lần rồi QR cố định.
- **Mã QR có hạn 15 phút** (`PHISAN-13`): lần đọc đầu tiên đặt `ttps_han_qr = now() + 15 phút`, các lần sau giữ nguyên; hết hạn ⇒ `qr_url: null` + `qr_het_han: true`, khách sạn bấm **Tạo mã mới** để gia hạn thêm 15 phút với **đúng** số tiền/nội dung cũ. Hết hạn mã **không** ảnh hưởng webhook: tiền về muộn vẫn được ghi nhận (`PHISAN-09`).
- Trang còn nợ tự hỏi lại mỗi 15 giây; webhook xác nhận ⇒ trang tự đổi sang “Đã thanh toán” (không cần tải lại).
- Quá hạn **chỉ cảnh báo**: `tre: true` + `so_ngay_tre` (và `so_don_tre` ở cấp phiếu), không phạt, không chặn nhận đơn.
- Khách sạn **không** sửa được số tiền, nội dung, hạn, tài khoản nhận — chỉ đọc.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `page`, `pageSize` (query) | số | không | mặc định 20, tối đa 100 — kẹp phía server (`FE-PAG-04`) |
| `trangThai` (query) | `CHUA_THANH_TOAN` \| `DA_THANH_TOAN` | không | giá trị lạ bị bỏ |
| `han` (query) | `QUA_HAN` \| `SAP_DEN_HAN` | không | lọc phiếu chưa trả quá hạn / đến hạn trong ≤3 ngày; giá trị lạ bị bỏ |
| `:ttpsMa` (param) | `PT########` | có | sai ⇒ `422` `Mã phiếu thu không hợp lệ` |

`POST /api/phi-san-ks/lap-phieu` **không nhận body**: hạn nằm trên từng đơn.
`POST /api/phi-san-ks/:ttpsMa/ma-moi` **không nhận body**: chỉ gia hạn mã QR thêm 15 phút (`PHISAN-13`).

## §5. Dữ liệu ra

`GET /api/phi-san-ks`:

```json
{
  "data": [
    {
      "ttps_ma": "PT00000001",
      "ttps_ky": "2026-12",
      "ttps_tungay": "2026-12-16",
      "ttps_denngay": "2026-12-16",
      "ttps_han": "2026-12-31",
      "ttps_sotien": 294900,
      "ttps_trangthai": "CHUA_THANH_TOAN",
      "ttps_thoidiemtt": null,
      "so_don": 4,
      "so_don_tre": 0,
      "so_ngay_tre": 0,
      "tre": false
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

`GET /api/phi-san-ks/tong-hop`:

```json
{
  "chua_tra": 294900,
  "qua_tra": 0,
  "da_tra": 0,
  "so_phieu_chua_tra": 1,
  "so_phieu_qua_tra": 0,
  "don_cho": {
    "so_don": 2,
    "tong_tien": 15000,
    "han_gan_nhat": "2026-12-31",
    "so_don_tre": 0
  },
  "tai_khoan_san": { "nhg_ten": "Vietcombank", "nhg_bin": "970436",
                     "sotaikhoan": "0123456789", "chutaikhoan": "CONG TY ABC" }
}
```

`chua_tra` = **tổng còn nợ phí sàn** = `SUM(ttps_sotien)` của phiếu `CHUA_THANH_TOAN` **+** `don_cho.tong_tien` (đơn đã thanh toán nhưng **chưa lập phiếu**). Hai tập rời nhau — đơn trong phiếu có `hdks_ttps_ma`, đơn chưa lập phiếu thì `hdks_ttps_ma IS NULL` — nên cộng lại không trùng tiền; nhờ vậy khách sạn có đơn chưa đến hạn vẫn thấy số còn phải trả thay vì `0`.

`don_cho` = các đơn **chưa lập phiếu** (khối “sắp đến hạn” + nút **Trả ngay**); `so_don = 0` ⇒ FE ẩn khối này.

`GET /api/phi-san-ks/:ttpsMa` = chi tiết + `qr_url` + `con_no`:

```json
{
  "ttps_ma": "PT00000001",
  "ks_ma": "KS00000002",
  "ttps_ky": "2026-12",
  "ttps_tungay": "2026-12-16",
  "ttps_denngay": "2026-12-16",
  "ttps_han": "2026-12-31",
  "ttps_han_qr": "2026-12-16T16:05:12.870Z",
  "ttps_sotien": 294900,
  "ttps_trangthai": "CHUA_THANH_TOAN",
  "ttps_sotaikhoan": "0123456789",
  "ttps_chutaikhoan": "CONG TY ABC",
  "ttps_noidung": "PT00000001 KS00000002",
  "nhg_ten": "Vietcombank",
  "nhg_bin": "970436",
  "qr_url": "https://img.vietqr.io/image/970436-0123456789-compact.png?amount=294900&addInfo=PT00000001%20KS00000002&accountName=CONG%20TY%20ABC",
  "qr_het_han": false,
  "so_don": 4,
  "so_don_tre": 0,
  "so_ngay_tre": 0,
  "tre": false,
  "con_no": true
}
```

`ttps_han_qr` là mốc **hết hiệu lực mã QR** (KHÔNG phải hạn trả phí sàn — hạn trả là `ttps_han`): BE đặt `now() + 15 phút` ở lần đọc đầu tiên và giữ nguyên; `qr_het_han = true` ⇒ `qr_url = null` và FE hiện **Tạo mã mới** (`PHISAN-13`). Phiếu đã thanh toán không có hạn mã.

`POST /api/phi-san-ks/:ttpsMa/ma-moi` ⇒ `200` với **đúng** payload chi tiết ở trên (hạn mã mới, `qr_url` mới cùng số tiền/nội dung); phiếu đã thanh toán ⇒ `409`.

`GET /api/phi-san-ks/:ttpsMa/don` trả `{ hdks_ma, hdks_thoidiemlaphd, hdks_tongtienthanhtoan, hdks_phisan, hdks_trangthai_tt, hdks_phisan_han, so_ngay_tre, tre }` + `meta`.

`POST /api/phi-san-ks/lap-phieu` ⇒ `200 { data: { tao_moi, da_co, phieu: [{ ttps_ma, ks_ma, ttps_han, ttps_sotien, so_don }] }, message }`.

## §6. Luồng chính

1. Khách sạn mở menu **Phí sàn phải trả** (`/hotel/phi-san`); trang gọi `GET /api/phi-san-ks/tong-hop` + `GET /api/phi-san-ks?page=1&pageSize=20` (route lazy + skeleton, đủ loading/rỗng/lỗi).
2. BE quét lazy lập phiếu cho đơn đã đến hạn rồi trả danh sách phiếu của chính khách sạn (hạn gần nhất trước).
3. Thẻ đầu trang hiện “Còn phải trả” / “Đã trả” / “Quá hạn”; “Còn phải trả” **gộp cả tiền đơn chưa lập phiếu**, chú thích dưới thẻ ghi số phiếu chưa thanh toán và số đơn chưa lập phiếu (phần nào bằng 0 thì ẩn); nếu sàn chưa cấu hình tài khoản, trang hiện cảnh báo “chờ sàn cấu hình tài khoản nhận phí”.
4. Có đơn chưa lập phiếu ⇒ khối “N đơn chưa lập phiếu · số tiền” + “còn X ngày / đã trễ X ngày” + nút **Trả ngay** (trả sớm).
5. Bấm **Trả ngay** ⇒ `POST /api/phi-san-ks/lap-phieu`; BE lập phiếu (hoặc trả lại phiếu đang mở) ⇒ FE điều hướng sang `/hotel/phi-san/:ttpsMa`.
6. Chi tiết phiếu: số tiền, hạn trả, số tài khoản, chủ tài khoản, nội dung chuyển khoản và **ảnh VietQR** (`qr_url` do BE dựng; FE chỉ hiển thị) kèm **đồng hồ đếm ngược 15 phút** (`ttps_han_qr`). Dưới đó là bảng đơn trong phiếu (phân trang server, có hạn từng đơn + “Trễ N ngày”).
7. Khách sạn quét QR bằng ứng dụng ngân hàng, giữ nguyên số tiền + nội dung `PT######## KS########`.
8. Quá 15 phút: mã hết hiệu lực ⇒ trang **ẩn ảnh QR**, hiện “Mã QR đã hết hạn sau 15 phút” + nút **Tạo mã mới**; bấm nút ⇒ `POST /api/phi-san-ks/:ttpsMa/ma-moi` ⇒ mã mới hiệu lực 15 phút, số tiền/nội dung/hạn trả **không đổi** (`PHISAN-13`).
9. SePay gọi webhook của sàn ⇒ phiếu `DA_THANH_TOAN`; trang đang mở tự cập nhật trong ~15 giây kèm thông báo “Đã nhận …”.
10. Phiếu đã thanh toán: ẩn QR + đồng hồ đếm ngược, hiện giờ nhận tiền + mã giao dịch SePay.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Chưa có đơn nào đến hạn và khách sạn chưa bấm **Trả ngay** | Danh sách rỗng; khối “đơn chưa lập phiếu” vẫn hiện để khách sạn trả sớm |
| A2 | Đang có phiếu mở, bấm **Trả ngay** lần nữa | Trả lại đúng phiếu đó (`da_co: true`, `tao_moi: 0`); số tiền/QR không đổi |
| A3 | Hai tab cùng bấm **Trả ngay** | Unique `uq_ttps_ks_mo` chặn phiếu thứ hai; request sau trả phiếu đang mở, không 500 |
| A4 | Sàn chưa cấu hình tài khoản nhận phí | Chi tiết trả `qr_url = null`; trang báo “chưa có QR vì sàn chưa cấu hình tài khoản”; khi sàn cấu hình xong, mở lại chi tiết là có QR |
| A5 | Ngân hàng thiếu `nhg_bin` | `qr_url = null` (không hiện ảnh sai ngân hàng); vẫn hiện số tài khoản + nội dung để chuyển tay |
| A6 | Chuyển thiếu tiền | Phiếu giữ `CHUA_THANH_TOAN` (log `THIEU_TIEN`); khách sạn chuyển bù phần còn lại |
| A7 | Chuyển thừa tiền | Phiếu `DA_THANH_TOAN`; phần dư do sàn xử lý tay |
| A8 | Chuyển sai nội dung | Webhook không khớp phiếu (`KHONG_TIM_THAY`); sàn đối soát tay |
| A9 | Phiếu của khách sạn khác | `404` `Không tìm thấy phiếu thu phí sàn` (không lộ dữ liệu) |
| A10 | Trang đang mở khi tiền về | Hook hỏi lại 15 giây/lần; thấy `con_no = false` thì dừng hỏi, giao diện đổi trạng thái |
| A11 | Đơn phát sinh **sau** khi phiếu đang mở | Không nhảy vào phiếu đang mở (giữ QR/số tiền cố định); hiện ở khối “đơn chưa lập phiếu” và vào phiếu **kế tiếp** |
| A12 | Trả sau hạn | Phiếu vẫn thanh toán được; hiện badge “Đã trả trễ N ngày”, không phạt (`PHISAN-08`) |
| A13 | Mã QR quá 15 phút | Trang ẩn ảnh QR, hiện “Mã QR đã hết hạn sau 15 phút” + nút **Tạo mã mới**; bảng đơn và hạn trả vẫn hiện bình thường (`PHISAN-13`) |
| A14 | Bấm **Tạo mã mới** | `POST /:ttpsMa/ma-moi` gia hạn `ttps_han_qr = now() + 15 phút`, trả lại chi tiết; số tiền/nội dung/hạn trả không đổi nên tiền chuyển theo mã cũ vẫn khớp phiếu |
| A15 | Chuyển khoản khi mã đã hết hạn | Webhook vẫn ghi nhận bình thường (`PHISAN-09`); phiếu chuyển “Đã thanh toán”, không cần bấm Tạo mã mới |
| A16 | Bấm **Tạo mã mới** khi phiếu đã thanh toán | `409` `Phiếu đã thanh toán — không tạo được mã mới`; trang đang chờ nhịp hỏi 15 giây để đổi sang “Đã thanh toán” |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | `:ttpsMa` không phải `PT########` | `Mã phiếu thu không hợp lệ` |
| E2 | 404 | `NOT_FOUND` | Phiếu không tồn tại hoặc của khách sạn khác | `Không tìm thấy phiếu thu phí sàn` |
| E3 | 401/403 | — | Chưa đăng nhập / không phải role `hotel` | (middleware `verifyToken`/`requireRole`) |
| E4 | 500 | `INTERNAL_ERROR` | Chưa chạy migration `017`/`018`/`020` (thiếu bảng `thanhtoan_phisan`, cột `hdks_phisan_han`/`ttps_han`/`ttps_han_qr`) | Lỗi hệ thống — người dùng chạy migration rồi thử lại |
| E5 | 409 | `CONFLICT` | Bấm **Tạo mã mới** khi phiếu đã `DA_THANH_TOAN` | `Phiếu đã thanh toán — không tạo được mã mới` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `src/routes/khachsan/phiSanKhachSanRoutes.js` (`/`, `/tong-hop`, `/lap-phieu`, `/:ttpsMa/ma-moi`, `/:ttpsMa`, `/:ttpsMa/don`); mount `app.use('/api/phi-san-ks', …)` trong `server.js` |
| Controller | `src/controllers/khachsan/phiSanKhachSanController.js` (`getPage`, `getTongHop`, `lapPhieuNgay`, `getChiTiet`, `getDonCuaPhieu`, `taoMaMoi`) |
| Service | `src/services/khachsan/phiSanKhachSanService.js` (`lapPhieuNgay`, `taoMaMoi`, `getChiTiet`), dùng lại `src/services/san/phiSanThuService.js` (`quetDenHan`, `layDonCuaPhieu`, `chuanBiThanhToan`, `chotHanQr`, `kemQr`) |
| Model | `src/models/shared/phieuThuPhiSanModel.js` (`listTheoKs`, `countTheoKs`, `getCuaKs`, `getMoCuaKs`, `donChuaLapPhieu`, `listDonCuaPhieu`, `tongHopTheoKs`, `chotHanQr`, `datLaiHanQr`), `src/models/san/taiKhoanNhanTienSanModel.js` |
| Validator | `src/validators/san/phiSanValidator.js` (`validateTtpsMa`, `validatePhiSanQuery` với lọc `han`) |
| Tiện ích | `src/shared/utils/hanQrMa.js` (`conHieuLuc` — mã QR còn hạn?), `src/shared/constants/phiSan.js` (`SO_PHUT_HAN_QR = 15`) |
| Frontend | `src/pages/hotel/PhiSan.jsx`, `src/pages/hotel/ChiTietPhieuThuKS.jsx` (đồng hồ đếm ngược + nút **Tạo mã mới**), `src/hooks/usePhiSanKhachSan.js`, `src/hooks/useChiTietPhieuThuKhachSan.js` (`taoMaMoi`, `dangTaoMa`), `src/services/khachsan/phiSanKhachSanService.js`, `src/utils/donDatPhong.js` (`giayConLai`, `formatDemNguoc`, `soNgayToiHan`), `src/routes/HotelRoutes.jsx`, `src/pages/hotel/Dashboard.jsx` (menu) |
| CSDL | `db/migrations/017_phi_san_thu.sql`, `db/migrations/018_phi_san_han_tra.sql`, `db/migrations/020_phi_san_han_qr.sql` (+ `.down.sql`) |

## §10. Tiêu chí nghiệm thu

- [ ] Given khách sạn có đơn đã thanh toán **chưa lập phiếu** (chưa đến hạn) và chưa có phiếu nào, when mở `/hotel/phi-san`, then “Còn phải trả” bằng `SUM(hdks_phisan)` của các đơn đó (không phải `0`) và chú thích ghi “N đơn chưa lập phiếu”.
- [ ] Given khách sạn vừa có phiếu chưa trả vừa có đơn chưa lập phiếu, then “Còn phải trả” = tổng hai phần, **không** cộng trùng đơn đã nằm trong phiếu.
- [ ] Given khách trả tiền đơn lúc `T`, when webhook xác nhận, then `hdks_phisan_han = (T)::date + 15` và đơn hiện trong khối “đơn chưa lập phiếu” với “còn 15 ngày”.
- [ ] Given đơn đã đến hạn (`hdks_phisan_han <= current_date`), when mở `/hotel/phi-san`, then có phiếu gom **mọi** đơn chưa trả với `ttps_han` = hạn sớm nhất và `ttps_sotien = SUM(hdks_phisan)`.
- [ ] Given đơn **chưa** đến hạn, when bấm **Trả ngay**, then phiếu được lập ngay, `POST /lap-phieu` lần hai trả `da_co: true` + đúng `ttps_ma` cũ.
- [ ] Given sàn đã cấu hình tài khoản mặc định, when mở chi tiết, then có `qr_url` với `amount` = `ttps_sotien` và `addInfo` = `PT######## KS########`.
- [ ] Given sàn chưa cấu hình tài khoản, when mở chi tiết, then `qr_url = null` và trang báo “chờ sàn cấu hình tài khoản” (không phải ảnh QR sai).
- [ ] Given khách sạn mở chi tiết phiếu chưa trả, then `ttps_han_qr = now() + 15 phút` (chỉ đặt một lần), trang hiện đồng hồ “Còn 14:59…” và ảnh QR (`PHISAN-13`).
- [ ] Given mã QR đã quá 15 phút, then `qr_url = null`, `qr_het_han = true`, trang ẩn ảnh QR và hiện nút **Tạo mã mới**; bấm nút ⇒ `ttps_han_qr` mới +15 phút, `ttps_sotien`/`ttps_noidung`/`ttps_han` **không đổi**.
- [ ] Given phiếu đã `DA_THANH_TOAN`, when gọi `POST /:ttpsMa/ma-moi`, then `409` `Phiếu đã thanh toán — không tạo được mã mới`.
- [ ] Given webhook SePay xác nhận đủ tiền, when trang đang mở, then sau ≤15 giây phiếu đổi “Đã thanh toán”, QR ẩn, hiện giờ nhận + mã giao dịch.
- [ ] Given phiếu quá hạn chưa trả, when lọc `han=QUA_HAN`, then thấy đúng phiếu đó với `tre: true` và `so_ngay_tre > 0`; bảng đơn hiện “Trễ N ngày” theo từng đơn.
- [ ] Given khách sạn A mở `ttpsMa` của khách sạn B, then HTTP `404` và không lộ số tiền/nội dung.
- [ ] Danh sách + đơn trong phiếu phân trang **phía server** (`meta`), đổi trang nhanh không bị response cũ ghi đè; đổi bộ lọc về trang 1.
- [ ] Trang dùng được 320px → 3440px (≥ 2560px hai cột QR + thông tin, bảng đơn `overflow-x-auto` + sticky cột mã đơn), không cuộn ngang; route lazy.
- [ ] Menu khách sạn có mục **Phí sàn phải trả** trỏ `/hotel/phi-san`.

## §11. Chênh lệch với code hiện tại

- Đã chạy migration `018` + `020` (xác minh 16/12/2026: `hdks_phisan_han`, `ttps_han`, `uq_ttps_ks_mo`, `ttps_han_qr`).
- Hạn mã QR là lớp **giao diện**: hết hạn chỉ ẩn ảnh, không chặn webhook nhận tiền về muộn (`PHISAN-13`, `PHISAN-09`). Muốn chặn thật thì phải đổi hợp đồng webhook — chưa làm.
- **Trỏ webhook SePay**: khi sàn và khách sạn dùng **chung một tài khoản nhận tiền** (dev: `0798239093`), phải để URL webhook là `…/api/webhook/sepay/ks/KS0000001/NHG10` (webhook khách sạn) — luồng đó nhận cả `PT########` (`PHISAN-09`); đổi sang URL `…/sepay/stmdt/…` thì tiền khách trả đơn phòng sẽ không được ghi nhận.
- Chưa có nút “Tôi đã chuyển khoản” / tải ảnh biên lai: chỉ dựa vào webhook SePay; chuyển sai nội dung phải đối soát tay với sàn.
- Chưa có nhắc nợ qua email/thông báo khi đến hạn hoặc khi trễ; khách sạn chỉ thấy khi mở trang.
- Chưa có job nền tự lập phiếu: “đến hạn tự lập” là **quét lazy** khi mở trang (không thêm `node-cron`).
- Đơn bị huỷ/hoàn tiền sau khi khách đã trả chưa được trừ khỏi phiếu (chờ chốt phương án điều chỉnh — `PHISAN-12`).

## §12. Câu hỏi mở

- Không có.
