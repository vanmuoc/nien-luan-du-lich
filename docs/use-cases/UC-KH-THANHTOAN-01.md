# UC-KH-THANHTOAN-01 — Khách thanh toán đơn bằng QR trong 2 phút giữ chỗ; chưa trả tiền thì không có đơn

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-THANHTOAN-01` |
| Actor | `khachhang` (role `customer`); SePay gọi vào route công khai |
| API | `POST /api/auth/customer/orders/:hdksMa/payment`; `GET /api/auth/customer/orders/:hdksMa/payment`; `POST /api/auth/customer/orders/:hdksMa/cancel`; `POST /api/webhook/sepay/ks/:ksMa/:nhgMa` (không token) |
| Màn hình | `/phong/:phongMa` (popup đặt phòng hiện QR ngay sau khi tạo đơn), `/tai-khoan/don-hang` (chỉ đơn **đã trả tiền**), `/tai-khoan/don-hang/:hdksMa` (nút **Thanh toán QR** + hộp thoại QR cho đơn còn hạn) |
| Quy tắc liên quan | `TT-01..TT-14` (§7.21), `GIA-05`, `TON-09`, `TON-13`, `CI-06`, `PERF-07`, `BE-SV-04`, `BE-MD-01`, `BE-GEN-04`, `BE-SQL-04`, `SEC-04`, `SEC-10`, `FE-RSP-01..18`, `FE-PAG-01..14`, `FE-LZY-01..08`, `E2E-01..07`, `DB-RO-01..07`, `NOFAB-01..07` |
| Trạng thái | `implemented` (đã kiểm API + UI trên DB dev 18/12/2026 sau khi chạy migration `040_lan_thanh_toan.sql`) |

## §1. Mục tiêu

Khách bấm **Đặt phòng**, hệ thống giữ phòng **đúng 2 phút** và hiện ngay mã VietQR. Chỉ khi tiền vào tài khoản của khách sạn (SePay gọi webhook) thì đơn mới thật sự tồn tại. Khách đóng hộp thoại — hoặc để hết 2 phút mà không chuyển khoản — thì **không có đơn nào được lưu**, phòng trở lại bình thường ngay lập tức.

Nếu tiền về **sau** khi hết hạn/huỷ (VietQR là ảnh tĩnh nên không chặn được — `TT-12`), hệ thống **không** tạo đơn và **không** chiếm phòng: dòng tiền được ghi vào sổ `lan_thanh_toan` với trạng thái `TRA_TRE`, khách sạn thấy ở tab **Chuyển tiền trễ** (`UC-KS-CHUYENTIENTRE-01`) để hoàn tiền hoặc bỏ qua.

## §2. Tiền điều kiện

- Đơn thuộc **chính** khách đang đăng nhập (`hoadonkhachsan.kh_ma = req.auth.id`).
- `hoadonkhachsan.hdks_trangthai_tt = 'CHUA_THANH_TOAN'` và còn hạn giữ chỗ: `hdks_hanthanhtoan > now()`.
- Bảng `lan_thanh_toan` đã có (migration `040` — **AI không tự chạy**, `DB-RO-03..05`); mọi mã `TT` đã cấp trước đây đã được backfill vào sổ.
- Khách sạn đã có **một** tài khoản nhận tiền mặc định (`thongtinnhantien_khachsan.ttnt_ks_macdinh`) và ngân hàng đó có `nganhang.nhg_bin` — xem `UC-KS-TAIKHOAN-02`.
- Khi chạy thật: khách sạn đã dán **URL webhook** + **secret** vào my.sepay.vn.

## §3. Hậu điều kiện

- Có đúng **một** dòng `lan_thanh_toan` cho lần cấp mã (`ltt_ma` = mã `TT`), `ltt_trangthai` đi theo vòng đời: `DANG_GIU` → `DA_THANH_TOAN` | `DA_HUY` | `HET_HAN` → (`TRA_TRE` →) `DA_HOAN_TIEN` | `BO_QUA`.
- Có đúng **một** dòng `thanhtoan_hdks` còn hiệu lực cho đơn (`tt_ma = ltt_ma`, `tt_trangthai = 'CHO_THANH_TOAN'`, `tt_hethanluc = ltt_han`), FK `tt_ma → lan_thanh_toan.ltt_ma`.
- Khi webhook hợp lệ và đủ tiền **trong hạn**: `thanhtoan_hdks` + `hoadonkhachsan` sang `DA_THANH_TOAN` (`pttt_ma = 'PTTT01'`, `hdks_hanthanhtoan = NULL`); sổ `DA_THANH_TOAN`.
- Khi **huỷ** (`TT-04`) hoặc **quá hạn** (`TT-05`): **không còn** dòng `hoadonkhachsan`, `chitiethd_phong`, `chitiethd_dvks`, `chitiettrangthai_hdks`, `phong_da_dat`, `thanhtoan_hdks` của lần đặt đó; `phong_ton_ngay.ptn_daban` và `dichvutonngay.dvtn_conlai` đã hoàn; sổ `DA_HUY` / `HET_HAN`.
- Khi tiền về **muộn** (`TT-08`): không đơn mới, không đổi tồn; sổ `TRA_TRE` + `ltt_sepay_id`, `ltt_sotiennhan`, `ltt_thoidiemtt`; webhook trả `200 { success: true }`.
- Mỗi giao dịch SePay xử lý đúng **một lần** (`webhook_sepay_log.whl_sepay_id` UNIQUE + `uq_ltt_sepay`).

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
| `id` | số | có | id giao dịch SePay — khoá chống trùng (`ltt_sepay_id`) |
| `accountNumber` | chuỗi | có | phải khớp `ltt_sotaikhoan` của dòng sổ tìm được |
| `transferAmount` | số | có | `> 0`; `>= ltt_sotien` mới ghi nhận thanh toán |
| `content` / `description` | chuỗi | có | chứa mã thanh toán `TT########` |
| `code` / `referenceCode` | chuỗi | không | dự phòng khi ngân hàng cắt `content` |

### §4.3. `POST /api/auth/customer/orders/:hdksMa/cancel`

Không có body. `:hdksMa` khớp `^[A-Za-z0-9_]{1,10}$` (dùng lại `validateHdksMa`). Chỉ huỷ đơn **chưa thanh toán** của chính khách đang đăng nhập.

## §5. Dữ liệu ra

`POST /payment` (200) — idempotent, trả lại giao dịch còn hiệu lực nếu có:

```json
{
  "data": {
    "tt_ma": "TT00000009",
    "hdks_ma": "HD00000009",
    "so_tien": 878900,
    "noi_dung": "TT00000009 HD00000009",
    "trang_thai": "CHO_THANH_TOAN",
    "het_han_luc": "2026-12-18 09:17:00",
    "thoi_diem_tt": null,
    "ma_giao_dich": null,
    "ngan_hang": { "ma": "NHG01", "ten": "Vietcombank", "bin": "970436" },
    "so_tai_khoan": "0123456789",
    "chu_tai_khoan": "NGUYEN VAN A",
    "qr_url": "https://img.vietqr.io/image/970436-0123456789-compact.png?amount=878900&addInfo=TT00000009%20HD00000009&accountName=NGUYEN%20VAN%20A"
  }
}
```

`GET /payment` (200):

```json
{
  "data": {
    "hdks_ma": "HD00000009",
    "trang_thai_tt": "CHUA_THANH_TOAN",
    "han_thanh_toan": "2026-12-18T09:17:00.000Z",
    "ttd_ma": "TTD01",
    "ttd_ten": "Đã đặt",
    "thanh_toan": { "tt_ma": "TT00000009", "trang_thai": "CHO_THANH_TOAN" }
  }
}
```

- `het_han_luc` / `han_thanh_toan` = giờ server **+ 2 phút**, cùng một mốc với `lan_thanh_toan.ltt_han` (`TT-02`). Không đẩy hạn khi gọi lại.
- Đơn tạm **đã bị xoá** (hết hạn/huỷ) ⇒ `GET /payment` trả `404 NOT_FOUND`; FE hiểu là "phiên giữ chỗ đã kết thúc".

Webhook: **luôn** `200` + `{ "success": true }` cho các trường hợp đã/không xử lý được (sai mã, sai tài khoản, thiếu tiền, trùng, đơn đã huỷ, tiền về muộn); `401` khi sai chữ ký; `5xx` khi lỗi hệ thống để SePay gửi lại.

`POST /cancel` (200) — idempotent; gọi lại khi đơn đã bị xoá vẫn `200`:

```json
{
  "data": { "hdks_ma": "HD00000009", "da_huy": true },
  "message": "Đã huỷ giữ chỗ"
}
```

## §6. Luồng chính

1. Khách bấm **Đặt phòng** trong form ⇒ cửa sổ **Xác nhận khung giờ** (`DP-03`) ⇒ **Xác nhận & thanh toán** ⇒ `POST /api/auth/customer/orders` tạo **đơn tạm** `CHUA_THANH_TOAN` với `hdks_hanthanhtoan = now() + 2 phút` (`UC-KH-DATPHONG-03`).
2. FE mở ngay hộp thoại QR; hook gọi `POST .../payment`.
3. BE quét phiên quá hạn (`quetDonQuaHan`) → khoá đơn của khách (`FOR UPDATE OF h`) → kiểm trạng thái → tìm dòng sổ `DANG_GIU` còn hạn (có thì trả lại, **không** sinh mã mới) → nếu chưa có: sinh `ltt_ma` từ `lan_thanh_toan` (`nextCodeWithLock`), ghi sổ `DANG_GIU` (`ltt_han = hdks_hanthanhtoan`, snapshot tài khoản/khách/mô tả đơn), ghi `thanhtoan_hdks` cùng `tt_ma`.
4. FE hiện `qr_url`, số tiền, số tài khoản, chủ tài khoản, **nội dung chuyển khoản**; đếm ngược 2 phút mỗi giây (đọc `het_han_luc` của server); hỏi `GET .../payment` mỗi 5 giây.
5. Khách quét QR và chuyển khoản; ngân hàng → SePay → `POST /api/webhook/sepay/ks/:ksMa/:nhgMa`.
6. BE xác thực HMAC trên **body thô**, ghi `webhook_sepay_log` (chống trùng `whl_sepay_id`), trích mã `TT########`, tra `lan_thanh_toan`, khoá dòng sổ, đối chiếu khách sạn / số tài khoản / số tiền.
7. **Tiền về trong hạn** (đơn tạm còn tồn tại): ghi `DA_THANH_TOAN` cho `thanhtoan_hdks` + `hoadonkhachsan`, sổ `DA_THANH_TOAN`; lần hỏi kế tiếp của FE thấy `DA_THANH_TOAN` ⇒ hộp thoại chuyển **Đặt phòng thành công** (`TT-07`).
8. Khách đóng hộp thoại khi **chưa** trả tiền (nút **X**, `Esc`, bấm nền, nút **Huỷ đơn**) ⇒ FE gọi `POST .../cancel`; BE khoá đơn, hoàn tồn phòng/dịch vụ, xoá `phong_da_dat`, xoá **cứng** đơn tạm (dòng lịch sử `chitiettrangthai_hdks` bị xoá theo), sổ `DA_HUY`, rồi FE đóng hộp thoại và tải lại lịch giá — ô vừa giữ chọn lại được ngay (`TT-04`).
9. Khách để nguyên 2 phút ⇒ FE tự đóng hộp thoại + gọi `cancel` (BE cũng tự dọn ở lần đọc kế tiếp) ⇒ không còn đơn, phòng trở lại bình thường (`TT-05`).
10. Tiền về **muộn** ⇒ sổ `TRA_TRE`; **không** tạo đơn, **không** chiếm phòng; khách sạn thấy ở `/hotel/chuyen-tien-tre` (`TT-08`, `UC-KS-CHUYENTIENTRE-01`).

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Đơn còn dòng sổ `DANG_GIU` chưa hết hạn | Trả lại đúng mã `TT` đó, **không** sinh mã mới, **không** đẩy hạn (idempotent) |
| A2 | Khách chuyển **nhiều hơn** số tiền | Ghi nhận `DA_THANH_TOAN`, log `THANH_CONG`; `ltt_sotiennhan` lớn hơn `ltt_sotien`, phần thừa khách sạn tự xử lý |
| A3 | Tiền về **sau** khi đơn tạm bị xoá / quá hạn / đã huỷ | Sổ `TRA_TRE` + `ltt_sepay_id`, `ltt_sotiennhan`; log `TRA_TRE`; **không** tạo đơn, **không** đổi tồn (`TT-08`) |
| A4 | Hai request `POST /payment` đồng thời | Request sau xếp hàng trên `FOR UPDATE OF h` rồi nhận lại dòng sổ vừa tạo |
| A5 | Hộp thoại đóng rồi mở lại **trong** 2 phút | Gọi lại `POST` — nhận lại QR cũ, nội dung không đổi, hạn **không** đổi |
| A6 | Đóng hộp thoại khi chưa trả tiền | Huỷ ngay: hoàn tồn + xoá đơn tạm + sổ `DA_HUY`; khách phải chọn lại khung giờ và đặt lại |
| A7 | Bấm huỷ đúng lúc tiền vừa về | BE trả `409 Đơn đã thanh toán, không thể huỷ`; đơn **không** bị huỷ, hộp thoại chuyển sang **Đặt phòng thành công** |
| A8 | Hết 2 phút mà chưa chuyển khoản | Hộp thoại tự đóng, gọi `cancel`; sổ `HET_HAN` (nếu FE không kịp) — phòng nhả ngay khi BE quét |
| A9 | Gửi lại **cùng** giao dịch SePay | `200 {success:true}`, kết quả `TRUNG`, không cộng tiền lần hai (`TT-11`) |
| A10 | Giao dịch **khác** về sau khi sổ đã `DA_HOAN_TIEN`/`BO_QUA` | Sổ về `TRA_TRE`, giữ ghi chú cũ, khách sạn xử lý tiếp (`TT-11`) |
| A11 | Đóng hộp thoại **hai lần** (mất mạng, bấm liên tục) | `cancel` idempotent: lần hai `200 {da_huy:true}`, không lỗi |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 404 | `NOT_FOUND` | Đơn không tồn tại (đã bị xoá) hoặc của khách khác | `Không tìm thấy đơn` |
| E2 | 409 | `CONFLICT` | Đơn đã huỷ | `Đơn đã huỷ, không thể thanh toán` |
| E3 | 409 | `CONFLICT` | Đơn đã thanh toán / đã hoàn tiền | `Đơn đã được thanh toán` / `Đơn đã được hoàn tiền` |
| E4 | 409 | `CONFLICT` | Quá hạn giữ chỗ | `Đơn đã quá hạn giữ chỗ, vui lòng đặt lại` |
| E5 | 409 | `CONFLICT` | Khách sạn chưa cấu hình tài khoản nhận tiền | `Khách sạn chưa cấu hình tài khoản nhận tiền. Vui lòng liên hệ khách sạn.` |
| E6 | 409 | `CONFLICT` | Ngân hàng chưa có `nhg_bin` | `Ngân hàng nhận tiền chưa có mã BIN nên chưa tạo được QR…` |
| E7 | 422 | `VALIDATION_ERROR` | `:hdksMa` sai định dạng | `Mã đơn không hợp lệ` |
| E8 | 401 | — | Chưa đăng nhập / sai role | (middleware `verifyToken`/`requireRole`) |
| E9 | 401 | — | Webhook sai chữ ký / quá 300 giây | `Chữ ký webhook không hợp lệ` (vẫn ghi log `SAI_CHU_KY`) |
| E10 | 200 | — | Webhook đúng chữ ký nhưng không tìm thấy mã trong sổ | `{ success: true }`, log `KHONG_TIM_THAY` |
| E11 | 200 | — | Chuyển **thiếu** tiền | `{ success: true }`, log `THIEU_TIEN`, sổ vẫn `DANG_GIU` để khách chuyển bù (nếu còn hạn) |
| E12 | 200 | — | Sai `accountNumber` / sai khách sạn trên URL | `{ success: true }`, log `SAI_TAIKHOAN` / `SAI_KHACH_SAN` |
| E13 | 5xx | `INTERNAL_ERROR` | Lỗi hệ thống khi xử lý webhook | (SePay gửi lại; khoá chống trùng được nhả) |
| E14 | 409 | `CONFLICT` | Huỷ đơn đã thanh toán / đã hoàn tiền | `Đơn đã thanh toán, không thể huỷ` / `Đơn đã được hoàn tiền, không thể huỷ` |
| E15 | 409 | `CONFLICT` | Huỷ đơn đã phát sinh ràng buộc khác (FK `23503`, ví dụ phiếu sự cố) | `Đơn đã phát sinh dữ liệu liên quan, không thể huỷ` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `src/routes/khachhang/authRoutes.js` (`/customer/orders/:hdksMa/payment`, `.../cancel`), `src/routes/webhookSepayRoutes.js` (`/sepay/ks/:ksMa/:nhgMa`), `server.js` (mount `/api/webhook` **trước** `express.json`) |
| Controller | `src/controllers/khachhang/thanhToanController.js` (`taoThanhToan`, `getTrangThai`, `huyDon`), `src/controllers/webhookSepayController.js` |
| Service | `src/services/khachhang/thanhToanService.js` (`taoThanhToan`, `getTrangThaiCuaKhach`, `huyDonCuaKhach`, `quetDonQuaHan`), `src/services/shared/webhookSepayService.js` (`nhanWebhook`, nhánh `TRA_TRE`) |
| Model | `src/models/shared/lanThanhToanModel.js` (**mới** — `taoSo`, `getTheoMa`, `getDangGiuCuaDon`, `danhDau`, `ghiTienVe`, `quetQuaHan`, `getPageCuaKS`, `danhDauXuLy`, `demTheoTrangThai`), `src/models/shared/thanhToanModel.js` (`xoaDonTam`, `hoanTonPhong`, `hoanTonDichVu`, `danhDauHuyGiaoDich`, `ghiHuyDon`) |
| Validator | `src/validators/khachhang/datPhongValidator.js` (`validateHdksMa`), `src/validators/khachsan/taiKhoanNhanTienValidator.js` (`validateKsMa`, `validateNhgMa`) |
| Hằng số | `src/shared/constants/thanhToan.js` (`GIU_CHO_PHUT = 2`, `LTT_DANG_GIU`, `LTT_TRA_TRE`, …), `src/shared/constants/webhook.js` (`KET_QUA.TRA_TRE`) |
| Hàm thuần | `src/shared/utils/vietqr.js`, `src/shared/utils/sepaySignature.js` |
| Frontend | `src/services/khachhang/thanhToanService.js` (`create`, `getTrangThai`, `huyDon`), `src/hooks/useThanhToanDon.js` (404 ⇒ phiên đã kết thúc), `src/components/datphong/ThanhToanQR.jsx` (đếm ngược 2 phút, tự đóng + huỷ, `huyKhiDong`, `laDatPhong`), `src/components/datphong/FormDatPhong.jsx` (hiện QR ngay sau khi tạo đơn), `src/components/datphong/ChiTietDon.jsx` (`thanhToanSlot`), `src/pages/khachhang/ChiTietDonHang.jsx`, `src/pages/khachhang/DonHang.jsx`, `src/utils/donDatPhong.js` |
| CSDL | `db/migrations/015_thanh_toan_qr.sql` (bảng cũ), `db/migrations/040_lan_thanh_toan.sql` + `.down.sql` (**mới, chờ chạy**) |

## §10. Tiêu chí nghiệm thu

- [ ] Given đơn tạm `CHUA_THANH_TOAN` còn hạn, when khách mở QR, then `lan_thanh_toan` có **một** dòng `DANG_GIU` với `ltt_ma` = `tt_ma`, `ltt_noidung = "<ltt_ma> <hdks_ma>"`, `ltt_han` = `hdks_hanthanhtoan` = lúc tạo + **2 phút**.
- [ ] Given cùng một lần giữ chỗ, when khách bấm lại **Thanh toán QR**, then trả lại đúng `tt_ma` đó và **không** đẩy `ltt_han`.
- [ ] Given khách đóng hộp thoại khi chưa trả tiền, when bấm **X** / `Esc` / bấm nền / **Huỷ đơn**, then: **không còn** dòng nào trong `hoadonkhachsan`/`chitiethd_phong`/`chitiethd_dvks`/`phong_da_dat`/`thanhtoan_hdks`; `phong_ton_ngay.ptn_daban` trả lại đúng số; sổ `DA_HUY`; lưới tồn phòng trả ô về `TRONG`; ô giá chọn lại được ngay.
- [ ] Given khách để nguyên 2 phút, then hộp thoại tự đóng và gọi `cancel`; nếu FE đóng muộn/không gọi được thì lần đọc kế tiếp BE quét và dọn (sổ `HET_HAN`), không còn đơn.
- [ ] Given đơn tạm đang giữ chỗ, then đơn **không** xuất hiện ở `GET /api/auth/customer/orders`, `GET /api/dat-phong-ks`, `GET /api/le-tan`, `/hotel/thong-ke-doanh-thu`; chỉ ô `GIU_CHO` của lưới tồn phòng hiện "Giữ chỗ HH:MM".
- [ ] Given webhook đúng chữ ký, đúng tài khoản, đủ tiền **trong hạn**, then `thanhtoan_hdks` + `hoadonkhachsan` + sổ đều `DA_THANH_TOAN`, `hdks_hanthanhtoan = NULL`, `pttt_ma = 'PTTT01'`; đơn hiện lại ở mọi danh sách.
- [ ] Given webhook đủ tiền nhưng đơn tạm **đã bị xoá** (hết hạn/huỷ), then **không** có đơn mới, **không** đổi `ptn_daban`/`phong_da_dat`, sổ `TRA_TRE` có `ltt_sepay_id` + `ltt_sotiennhan`, webhook trả `200 {success:true}`.
- [ ] Given cùng một `id` SePay gửi hai lần, then lần hai `200`, kết quả `TRUNG`, tiền không cộng hai lần (`uq_ltt_sepay`).
- [ ] Given `transferAmount < ltt_sotien`, then log `THIEU_TIEN`, sổ vẫn `DANG_GIU`.
- [ ] Given webhook sai chữ ký, then HTTP `401`, log `SAI_CHU_KY`, sổ không đổi.
- [ ] Given bấm **Huỷ đơn** đúng lúc tiền vừa về, then BE trả `409`, đơn **không** bị xoá, hộp thoại chuyển **Đặt phòng thành công**.
- [ ] Given gọi `POST /cancel` hai lần, then cả hai `200 {da_huy:true}` (idempotent), không lỗi `404`.
- [ ] Given đơn đã bị xoá, then `GET /payment` trả `404`; FE đóng hộp thoại với thông báo "phiên giữ chỗ đã kết thúc", không treo spinner.
- [ ] Mã `TT` **không bao giờ** trùng: xoá một đơn tạm rồi đặt đơn mới ⇒ mã `TT` mới lớn hơn mã cũ, `ltt_noidung` cũ vẫn tra được trong sổ.
- [ ] Màn khách **không** hiện tên/số phòng vật lý, **không** trả `phi_san`, **không** trả bất kỳ khoá nào của sổ thanh toán.
- [ ] Hộp thoại QR dùng được 320px → 3440px, không cuộn ngang; ảnh QR có `alt`; đóng bằng `Esc`; hộp thoại nổi giữa vùng nội dung, cao theo nội dung, trần `80dvh` (`FE-RSP-12/23`).

## §11. Chênh lệch với code hiện tại

- **Hạn giữ chỗ 15 phút → 2 phút** (`GIU_CHO_PHUT`), áp dụng cho **đơn đặt phòng**; phiếu phí sàn giữ 15 phút (`PHISAN-13`).
- **Đơn chưa thanh toán không còn được lưu**: hiện tại đơn `CHUA_THANH_TOAN` tồn tại tới khi quá hạn (`TTD02`); sau đợt này nó bị **xoá cứng** ngay khi khách đóng hộp thoại hoặc hết hạn, và **ẩn** khỏi mọi danh sách trong lúc còn giữ chỗ.
- **Bảng mới `lan_thanh_toan`** + FK `thanhtoan_hdks.tt_ma`: mã `TT` sinh từ sổ để không bao giờ tái sử dụng. Trước đây mã sinh từ `MAX(thanhtoan_hdks.tt_ma)` nên xoá đơn là mã bị cấp lại.
- **Kết quả webhook mới `TRA_TRE`** (`whl_ketqua` varchar(20), vừa đủ) và tab **Chuyển tiền trễ** cho khách sạn — trước đây tiền về muộn rơi vào `DA_HUY_HOAN_TIEN` và không có màn nào xem.
- **Job quét quá hạn vẫn lazy** (chạy khi đọc danh sách/chi tiết/tạo QR), không có tiến trình nền ⇒ trễ tối đa bằng lần đọc kế tiếp. `node-cron` **chưa được duyệt** (§12.8).
- Chưa lưu ảnh QR về server: FE tải trực tiếp từ `img.vietqr.io`.
- **Điều kiện dữ liệu**: 4 đơn `CHUA_THANH_TOAN` cũ (`HD00000001`, `HD00000002`, `HD00000007`, `HD00000008`, đã `TTD02`) không tự biến mất — cần câu DML dọn riêng (ghi trong báo cáo bàn giao), không nằm trong migration `040`.

## §12. Câu hỏi mở

- Chốt 18/12/2026: hạn giữ chỗ **2 phút**; đóng hộp thoại = huỷ **ngay**; chưa trả tiền ⇒ **không** có đơn; tiền về muộn ⇒ **không** tạo đơn, chỉ ghi sổ + tab **Chuyển tiền trễ**; mã `TT` cấp từ `lan_thanh_toan` (không tái sử dụng), mã `HD` được tái sử dụng.
- Migration `040_lan_thanh_toan.sql` **đã chạy** trên DB dev 18/12/2026 (8 dòng backfill, chỉ mục + FK); `039_checkin_khach.sql` cũng đã chạy. AI không tự chạy DDL (`DB-RO-03..05`).
- Không còn câu hỏi mở.
