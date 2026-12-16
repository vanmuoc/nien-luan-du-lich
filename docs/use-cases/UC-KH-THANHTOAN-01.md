# UC-KH-THANHTOAN-01 — Khách thanh toán đơn bằng QR, webhook SePay tự ghi nhận đã thanh toán

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-THANHTOAN-01` |
| Actor | `khachhang` (role `customer`); SePay gọi vào route công khai |
| API | `POST /api/auth/customer/orders/:hdksMa/payment`; `GET /api/auth/customer/orders/:hdksMa/payment`; `POST /api/auth/customer/orders/:hdksMa/cancel`; `POST /api/webhook/sepay/ks/:ksMa/:nhgMa` (không token) |
| Màn hình | `/phong/:phongMa` (popup đặt phòng hiện QR ngay sau khi tạo đơn), `/tai-khoan/don-hang` (chip trạng thái tiền), `/tai-khoan/don-hang/:hdksMa` (nút **Thanh toán QR** + hộp thoại QR) |
| Quy tắc liên quan | `GIA-05`, `PERF-07`, `BE-SV-04`, `BE-MD-01`, `BE-GEN-04`, `BE-SQL-04`, `SEC-04`, `SEC-10`, `FE-RSP-01..18`, `FE-PAG-01..14`, `FE-LZY-01..08`, `E2E-01..07`, `DB-RO-01..07`, `NOFAB-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách mở chi tiết đơn chưa thanh toán, bấm **Thanh toán QR**, quét VietQR bằng ứng dụng ngân hàng và chuyển đúng số tiền + nội dung; khi tiền vào tài khoản của khách sạn, SePay gọi webhook để hệ thống tự chuyển đơn sang **Đã thanh toán** mà không cần khách sạn thao tác.

Luồng đặt phòng dùng lại đúng hộp thoại này: tạo đơn xong hiện **mã QR ngay trong popup** (`FormDatPhong`), và đóng hộp thoại khi chưa trả tiền thì **huỷ giữ chỗ** (`POST .../cancel`) thay vì để đơn treo (chốt 16/12/2026).

## §2. Tiền điều kiện

- Đơn thuộc **chính** khách đang đăng nhập (`hoadonkhachsan.kh_ma = req.auth.id`) và chưa bị huỷ.
- `hoadonkhachsan.hdks_trangthai_tt = 'CHUA_THANH_TOAN'` và còn hạn giữ chỗ: `hdks_hanthanhtoan > now()`.
- Khách sạn đã có **một** tài khoản nhận tiền mặc định (`thongtinnhantien_khachsan.ttnt_ks_macdinh`) và ngân hàng đó có `nganhang.nhg_bin` (mã BIN 6 số) — xem `UC-KS-TAIKHOAN-02`.
- Khi chạy thật: khách sạn đã dán **URL webhook** + **secret** vào my.sepay.vn.

## §3. Hậu điều kiện

- Có đúng **một** dòng `thanhtoan_hdks` còn hiệu lực cho đơn (`tt_trangthai = 'CHO_THANH_TOAN'`), nội dung `tt_noidung = "<tt_ma> <hdks_ma>"`.
- Khi webhook hợp lệ và đủ tiền: `thanhtoan_hdks.tt_trangthai = 'DA_THANH_TOAN'` + `tt_ma_giaodich` + `tt_raw`; `hoadonkhachsan.hdks_trangthai_tt = 'DA_THANH_TOAN'`, `pttt_ma = 'PTTT01'`, `hdks_hanthanhtoan = NULL`.
- Mỗi giao dịch SePay xử lý đúng **một lần** (unique `webhook_sepay_log.whl_sepay_id`) và mỗi đơn chỉ có tối đa một giao dịch `DA_THANH_TOAN` (unique bộ phận `uq_tt_da_tt`).
- Quá hạn giữ chỗ: đơn sang trạng thái **Đã huỷ** (`TTD02`), tồn phòng/dịch vụ được hoàn, giao dịch QR còn treo ⇒ `HET_HAN`.
- Khách **chủ động huỷ** khi chưa trả tiền (đóng hộp thoại ở bước đặt phòng): hoàn tồn phòng/dịch vụ, giao dịch treo ⇒ `HUY` (khác `HET_HAN`, để phân biệt khi đối soát), đơn `TTD02`; gọi lại nhiều lần vẫn `200` (idempotent).

## §4. Dữ liệu vào

### §4.1. `POST /api/auth/customer/orders/:hdksMa/payment`

Không có body. `:hdksMa` khớp `^[A-Za-z0-9_]{1,10}$` (dùng lại `validateHdksMa`).

### §4.2. `POST /api/webhook/sepay/ks/:ksMa/:nhgMa`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `:ksMa` | chuỗi | có | `^[A-Za-z0-9_]{1,10}$` |
| `:nhgMa` | chuỗi | có | `^[A-Za-z0-9_]{1,10}$` |
| `X-SePay-Signature` | chuỗi | có | `sha256=<hex>`, HMAC-SHA256 trên `{timestamp}.{raw_body}` |
| `X-SePay-Timestamp` | số giây | có | lệch so với server ≤ 300 giây |
| `id` | số | có | id giao dịch SePay — dùng làm khoá chống trùng |
| `accountNumber` | chuỗi | có | phải khớp `thanhtoan_hdks.tt_sotaikhoan` |
| `transferAmount` | số | có | `> 0`, phải `>= tt_sotien` mới ghi nhận |
| `content` / `description` | chuỗi | có | chứa mã thanh toán `TT########` |
| `code` / `referenceCode` | chuỗi | không | dự phòng khi ngân hàng cắt `content` |

### §4.3. `POST /api/auth/customer/orders/:hdksMa/cancel`

Không có body. `:hdksMa` khớp `^[A-Za-z0-9_]{1,10}$` (dùng lại `validateHdksMa`). Chỉ huỷ được đơn **chưa thanh toán** của chính khách đang đăng nhập.

## §5. Dữ liệu ra

`POST /payment` (200) — idempotent, trả lại giao dịch còn hiệu lực nếu có:

```json
{
  "data": {
    "tt_ma": "TT00000001",
    "hdks_ma": "HD00000001",
    "so_tien": 878900,
    "noi_dung": "TT00000001 HD00000001",
    "trang_thai": "CHO_THANH_TOAN",
    "het_han_luc": "2026-12-16 09:15:00",
    "thoi_diem_tt": null,
    "ma_giao_dich": null,
    "ngan_hang": { "ma": "NHG01", "ten": "Vietcombank", "bin": "970436" },
    "so_tai_khoan": "0123456789",
    "chu_tai_khoan": "NGUYEN VAN A",
    "qr_url": "https://img.vietqr.io/image/970436-0123456789-compact.png?amount=878900&addInfo=TT00000001%20HD00000001&accountName=NGUYEN%20VAN%20A"
  }
}
```

`GET /payment` (200):

```json
{
  "data": {
    "hdks_ma": "HD00000001",
    "trang_thai_tt": "CHUA_THANH_TOAN",
    "han_thanh_toan": "2026-12-16T09:15:00.000Z",
    "ttd_ma": "TTD01",
    "ttd_ten": "Đã đặt",
    "thanh_toan": { "tt_ma": "TT00000001", "trang_thai": "CHO_THANH_TOAN" }
  }
}
```

Webhook: **luôn** `200` + `{ "success": true }` cho các trường hợp đã/không xử lý được (sai mã, sai tài khoản, thiếu tiền, trùng, đơn đã huỷ); `401` khi sai chữ ký; `5xx` khi lỗi hệ thống để SePay gửi lại.

`POST /cancel` (200) — idempotent, gọi lại khi đơn đã huỷ vẫn `200`:

```json
{
  "data": { "hdks_ma": "HD00000001", "da_huy": true },
  "message": "Đã huỷ đơn giữ chỗ"
}
```

## §6. Luồng chính

1. Khách mở `/tai-khoan/don-hang/:hdksMa`; trang gọi `GET /api/auth/customer/orders/:hdksMa` và hiện nút **Thanh toán QR** khi `coTheThanhToan(don)` (chưa trả tiền, chưa huỷ, còn hạn).
2. Khách bấm nút → hộp thoại mở → hook gọi `POST .../payment`.
3. BE quét đơn quá hạn (`quetDonQuaHan`), khoá đơn của khách (`FOR UPDATE OF h`), kiểm trạng thái, tìm giao dịch `CHO_THANH_TOAN` còn hạn — có thì trả lại, không thì sinh `TT########`, ghi `thanhtoan_hdks` với `tt_sotien = hdks_tongtienthanhtoan`, rồi đồng bộ `hdks_hanthanhtoan`.
4. FE hiện ảnh `qr_url`, số tiền, số tài khoản, chủ tài khoản và **nội dung chuyển khoản**; đếm ngược hạn giữ chỗ mỗi giây; hỏi `GET .../payment` mỗi 5 giây.
5. Khách quét QR và chuyển khoản; ngân hàng → SePay → `POST /api/webhook/sepay/ks/:ksMa/:nhgMa`.
6. BE xác thực HMAC trên **body thô**, ghi `webhook_sepay_log` (chống trùng theo `whl_sepay_id`), trích mã `TT########` từ nội dung, khoá giao dịch, đối chiếu khách sạn / số tài khoản / số tiền, rồi ghi `DA_THANH_TOAN` cho giao dịch và cho hoá đơn.
7. Lần hỏi kế tiếp của FE thấy `trang_thai_tt = 'DA_THANH_TOAN'` ⇒ hộp thoại chuyển sang trạng thái “Đã nhận thanh toán”, trang tải lại chi tiết đơn.
8. Khách đóng hộp thoại khi **chưa** trả tiền (nút **Huỷ đơn** / `X` / `Esc`) ⇒ FE gọi `POST .../cancel`: BE khoá đơn, hoàn tồn phòng/dịch vụ, giao dịch treo ⇒ `HUY`, ghi `TTD02`, rồi đóng hộp thoại. Đơn đã trả tiền thì BE trả `409` — FE **không** huỷ, giữ hộp thoại và nhịp hỏi 5 giây kế tiếp chuyển sang “Đặt phòng thành công”.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Đơn còn giao dịch `CHO_THANH_TOAN` chưa hết hạn | Trả lại đúng giao dịch đó, **không** sinh mã mới (idempotent) |
| A2 | Khách chuyển **nhiều hơn** số tiền | Ghi nhận `DA_THANH_TOAN`, log `THANH_CONG` (phần thừa khách sạn tự xử lý) |
| A3 | Đơn đã bị huỷ do quá hạn nhưng tiền vẫn về | Vẫn ghi `DA_THANH_TOAN` cho giao dịch + hoá đơn, log `DA_HUY_HOAN_TIEN`, **không** hồi sinh đơn ⇒ khách sạn hoàn tiền tay |
| A4 | Hai request `POST /payment` đồng thời | Request sau xếp hàng trên `FOR UPDATE OF h` rồi nhận lại giao dịch vừa tạo |
| A5 | Hộp thoại đóng rồi mở lại | Gọi lại `POST` — nhận lại QR cũ, nội dung chuyển khoản không đổi |
| A6 | Đóng hộp thoại ở bước **đặt phòng** khi chưa trả tiền | Huỷ ngay: hoàn tồn + `TTD02` + giao dịch `HUY`; khách phải chọn lại khung giờ và đặt lại |
| A7 | Bấm huỷ đúng lúc tiền vừa về | BE trả `409 Đơn đã thanh toán, không thể huỷ`; đơn **không** bị huỷ, hộp thoại chuyển sang “Đặt phòng thành công” |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 404 | `NOT_FOUND` | Đơn không tồn tại hoặc của khách khác | `Không tìm thấy đơn` |
| E2 | 409 | `CONFLICT` | Đơn đã huỷ | `Đơn đã huỷ, không thể thanh toán` |
| E3 | 409 | `CONFLICT` | Đơn đã thanh toán / đã hoàn tiền | `Đơn đã được thanh toán` / `Đơn đã được hoàn tiền` |
| E4 | 409 | `CONFLICT` | Quá hạn giữ chỗ | `Đơn đã quá hạn giữ chỗ, vui lòng đặt lại` |
| E5 | 409 | `CONFLICT` | Khách sạn chưa cấu hình tài khoản nhận tiền | `Khách sạn chưa cấu hình tài khoản nhận tiền. Vui lòng liên hệ khách sạn.` |
| E6 | 409 | `CONFLICT` | Ngân hàng chưa có `nhg_bin` | `Ngân hàng nhận tiền chưa có mã BIN nên chưa tạo được QR…` |
| E7 | 422 | `VALIDATION_ERROR` | `:hdksMa` sai định dạng | `Mã đơn không hợp lệ` |
| E8 | 401 | — | Chưa đăng nhập / sai role | (middleware `verifyToken`/`requireRole`) |
| E9 | 401 | — | Webhook sai chữ ký / quá 300 giây | `Chữ ký webhook không hợp lệ` (vẫn ghi log `SAI_CHU_KY`) |
| E10 | 200 | — | Webhook đúng chữ ký nhưng không tìm thấy mã thanh toán | `{ success: true }`, log `KHONG_TIM_THAY` |
| E11 | 200 | — | Chuyển **thiếu** tiền | `{ success: true }`, log `THIEU_TIEN`, giao dịch vẫn `CHO_THANH_TOAN` để khách chuyển bù |
| E12 | 200 | — | Sai `accountNumber` / sai khách sạn trên URL | `{ success: true }`, log `SAI_TAIKHOAN` / `SAI_KHACH_SAN` |
| E13 | 5xx | `INTERNAL_ERROR` | Lỗi hệ thống khi xử lý webhook | (SePay gửi lại; khoá chống trùng được nhả) |
| E14 | 409 | `CONFLICT` | Huỷ đơn đã thanh toán / đã hoàn tiền | `Đơn đã thanh toán, không thể huỷ` / `Đơn đã được hoàn tiền, không thể huỷ` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `src/routes/khachhang/authRoutes.js` (`/customer/orders/:hdksMa/payment`, `/customer/orders/:hdksMa/cancel`), `src/routes/webhookSepayRoutes.js` (`/sepay/ks/:ksMa/:nhgMa`), `server.js` (mount `/api/webhook` **trước** `express.json`) |
| Controller | `src/controllers/khachhang/thanhToanController.js` (`taoThanhToan`, `getTrangThai`, `huyDon`), `src/controllers/webhookSepayController.js` |
| Service | `src/services/khachhang/thanhToanService.js` (`taoThanhToan`, `getTrangThaiCuaKhach`, `huyDonCuaKhach`, `huyDonQuaHan`, `quetDonQuaHan`), `src/services/shared/webhookSepayService.js` (`nhanWebhook`) |
| Model | `src/models/shared/thanhToanModel.js` (`danhDauHuyGiaoDich`, `hoanTonPhong`, `hoanTonDichVu`, `ghiHuyDon`), `src/models/khachhang/datPhongModel.js` (cột thanh toán), `src/models/khachsan/taiKhoanNhanTienModel.js` |
| Validator | `src/validators/khachhang/datPhongValidator.js` (`validateHdksMa`), `src/validators/khachsan/taiKhoanNhanTienValidator.js` (`validateKsMa`, `validateNhgMa`) |
| Hàm thuần | `src/shared/utils/vietqr.js`, `src/shared/utils/sepaySignature.js`, `src/shared/constants/thanhToan.js` |
| Frontend | `src/services/khachhang/thanhToanService.js` (`create`, `getTrangThai`, `huyDon`), `src/hooks/useThanhToanDon.js`, `src/components/datphong/ThanhToanQR.jsx` (`huyKhiDong`, `laDatPhong`), `src/components/datphong/FormDatPhong.jsx` (hiện QR ngay sau khi tạo đơn), `src/components/datphong/ChiTietDon.jsx` (`thanhToanSlot`), `src/pages/khachhang/ChiTietDonHang.jsx`, `src/pages/khachhang/DonHang.jsx`, `src/utils/donDatPhong.js` |
| CSDL | `db/migrations/015_thanh_toan_qr.sql` |

## §10. Tiêu chí nghiệm thu

- [ ] Given đơn `CHUA_THANH_TOAN` còn hạn, when khách bấm **Thanh toán QR**, then BE tạo **một** giao dịch `CHO_THANH_TOAN` với `tt_noidung = "<tt_ma> <hdks_ma>"` và trả `qr_url` chứa đúng `amount` + `addInfo`.
- [ ] Given giao dịch còn hiệu lực, when khách bấm lại, then trả lại đúng `tt_ma` đó (không sinh mã mới).
- [ ] Given webhook đúng chữ ký, đúng tài khoản, đủ tiền, when SePay gửi, then giao dịch và hoá đơn đều `DA_THANH_TOAN`, `hdks_hanthanhtoan = NULL`, `pttt_ma = 'PTTT01'`.
- [ ] Given cùng một `id` SePay gửi hai lần, when xử lý, then lần hai trả `200 {success:true}` và **không** cộng tiền lần hai.
- [ ] Given webhook sai chữ ký, then HTTP `401`, log `SAI_CHU_KY`, giao dịch không đổi.
- [ ] Given `transferAmount < tt_sotien`, then log `THIEU_TIEN`, giao dịch vẫn `CHO_THANH_TOAN`.
- [ ] Given đơn quá `hdks_hanthanhtoan`, when bất kỳ màn đơn nào được đọc, then đơn sang `TTD02`, tồn phòng/dịch vụ được hoàn, giao dịch treo ⇒ `HET_HAN`.
- [ ] Màn khách **không** hiện tên/số phòng vật lý và **không** trả `phi_san`; màn khách sạn hiện đủ.
- [ ] Hộp thoại QR dùng được ở 320px → 3440px, không cuộn ngang; ảnh QR có `alt`; đóng bằng `Esc`.
- [ ] Given khách bấm **Đặt phòng** và đơn được tạo, then popup hiện **ngay** mã QR của đơn đó (không phải mở “Đơn của tôi” rồi bấm **Thanh toán QR**).
- [ ] Given khách đóng hộp thoại khi chưa trả tiền, when bấm **Huỷ đơn** / `X` / `Esc`, then đơn `TTD02`, tồn phòng/dịch vụ hoàn lại, giao dịch `CHO_THANH_TOAN` ⇒ `HUY`; ô giá vừa giữ chọn lại được.
- [ ] Given tiền về đúng lúc khách bấm huỷ, then BE trả `409`, đơn **không** bị huỷ và hộp thoại chuyển sang “Đặt phòng thành công”.

## §11. Chênh lệch với code hiện tại

- Job quét quá hạn là **lazy** (chạy khi đọc danh sách/chi tiết/tạo QR), không có tiến trình nền ⇒ đơn quá hạn chỉ bị huỷ khi có người mở màn đơn. Muốn huỷ đúng phút cần `node-cron` — **chưa được duyệt thêm thư viện** (§12.8).
- Đơn đã huỷ mà tiền vẫn về: hệ thống ghi nhận đã thu nhưng **không** tự hoàn tiền; khách sạn xử lý tay (chưa có sổ hoàn tiền).
- Chưa lưu ảnh QR về server: FE tải ảnh trực tiếp từ `img.vietqr.io`.
- Chưa có màn “cần hoàn tiền tay” cho khách sạn; muốn xem phải tra `webhook_sepay_log` với `whl_ketqua = 'DA_HUY_HOAN_TIEN'`.
- Đóng hộp thoại QR ở bước đặt phòng là **huỷ ngay** (chốt 16/12/2026) nên khách lỡ tay đóng phải đặt lại; nếu tiền về sau khi đã huỷ thì webhook ghi `DA_THANH_TOAN` + log `DA_HUY_HOAN_TIEN` nhưng **không** hồi sinh đơn ⇒ khách sạn hoàn tiền tay.
- `POST /cancel` chưa có nút tương ứng ở trang **chi tiết đơn** (`/tai-khoan/don-hang/:hdksMa`) — ở đó đóng hộp thoại vẫn chỉ là đóng, đơn treo tới khi quá hạn (màn đó chưa thuộc phạm vi đợt này).

## §12. Câu hỏi mở

- Không có.
