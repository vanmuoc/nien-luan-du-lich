# UC-KS-TAIKHOAN-02 — Khách sạn cấu hình tài khoản nhận tiền và webhook SePay

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-TAIKHOAN-02` |
| Actor | `khachsan` (role `hotel`) |
| API | `GET /api/tai-khoan-nhan-tien`; `POST /api/tai-khoan-nhan-tien`; `GET/PUT/DELETE /api/tai-khoan-nhan-tien/:nhgMa`; `PUT /api/tai-khoan-nhan-tien/:nhgMa/mac-dinh`; `POST /api/tai-khoan-nhan-tien/:nhgMa/secret` |
| Màn hình | `/hotel/tai-khoan-nhan-tien` (menu **Quản lý kinh doanh → Tài khoản nhận tiền**) |
| Quy tắc liên quan | `SEC-04`, `SEC-10`, `BE-AUTH-10`, `BE-SV-04`, `BE-MD-01`, `BE-VL-06..08`, `FE-RSP-01..18`, `FE-PAG-01..14`, `FE-LZY-01..08`, `E2E-01..07`, `DB-RO-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn khai báo tài khoản ngân hàng **của mình** để khách chuyển khoản trực tiếp (tiền không qua sàn), bật một tài khoản làm mặc định, và lấy **URL webhook + secret** để dán vào my.sepay.vn hầu cho webhook tự ghi nhận thanh toán (`UC-KH-THANHTOAN-01`).

## §2. Tiền điều kiện

- Đã đăng nhập với role `hotel` (`verifyToken` + `requireRole('hotel')`); `ks_ma` luôn lấy từ token (`getHotelId`), **không** nhận từ query/body.
- Danh mục `nganhang` có dòng tương ứng và (để sinh QR) có `nhg_bin`.
- Mỗi khách sạn tối đa **10** tài khoản nhận tiền.

## §3. Hậu điều kiện

- Tài khoản đầu tiên của khách sạn **tự động** là mặc định; luôn có tối đa **một** tài khoản mặc định (unique bộ phận `uq_ttnt_ks_macdinh`).
- Mỗi dòng mới có `ttnt_ks_webhook_secret` là secret **đã mã hoá** AES-256-GCM cùng `ttnt_ks_webhook_secret_saved_at`.
- Xoá tài khoản đang là mặc định ⇒ tự chuyển mặc định cho tài khoản còn lại; tài khoản đã có giao dịch (`thanhtoan_hdks`) **không** xoá được (FK), để giữ lịch sử đối soát.
- `POST .../secret` sinh secret mới ⇒ secret cũ **mất hiệu lực ngay**, webhook ký bằng secret cũ bị trả `401`.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `nhg_ma` | chuỗi ≤10 | có khi **thêm** | `^[A-Za-z0-9_]{1,10}$`, phải tồn tại trong `nganhang`; **không** đổi được khi sửa |
| `sotaikhoan` | chuỗi ≤19 | có | `^[0-9A-Za-z]{6,19}$` (khớp CHECK `chk_ttnt_ks_sotaikhoan`) |
| `chutaikhoan` | chuỗi ≤80 | không | để trống ⇒ `NULL` |
| `macdinh` | boolean | không | nhận `true/false/1/0/"true"/"false"`; `undefined` ⇒ không đổi |

Query danh sách: `page`, `pageSize` (mặc định 20, tối đa 100 — kẹp phía server).

## §5. Dữ liệu ra

`GET /api/tai-khoan-nhan-tien` (phân trang phía server):

```json
{
  "data": [
    {
      "nhg_ma": "NHG01",
      "nhg_ten": "Vietcombank",
      "nhg_bin": "970436",
      "nhg_logo": null,
      "sotaikhoan": "0123456789",
      "chutaikhoan": "NGUYEN VAN A",
      "macdinh": true,
      "webhook_url": "https://abc.trycloudflare.com/api/webhook/sepay/ks/KS0000002/NHG01",
      "webhook_secret": "3fP2…(đã giải mã để khách sạn dán sang SePay)",
      "webhook_secret_saved_at": "2026-12-16T02:10:00.000Z"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

`POST` ⇒ `201 { data, message: "Đã thêm tài khoản nhận tiền" }`; `PUT` ⇒ `200 { data, message: "Đã lưu tài khoản nhận tiền" }`; `PUT .../mac-dinh` ⇒ `200 { data, message: "Đã đặt làm tài khoản nhận tiền mặc định" }`; `POST .../secret` ⇒ `200 { data, message: "Đã tạo webhook secret mới — hãy dán vào my.sepay.vn" }`; `DELETE` ⇒ `204` không body.

## §6. Luồng chính

1. Khách sạn mở **Tài khoản nhận tiền**; trang gọi `GET /api/tai-khoan-nhan-tien?page=1&pageSize=20` (route lazy + skeleton, đủ loading/rỗng/lỗi).
2. Bấm **Thêm tài khoản**, chọn ngân hàng (chỉ hiện ngân hàng chưa dùng), nhập số tài khoản + chủ tài khoản, có thể bật “mặc định”.
3. `POST /api/tai-khoan-nhan-tien` → BE kiểm trần 10, tự đặt mặc định nếu là tài khoản đầu, sinh secret, mã hoá bằng khoá suy từ `JWT_SECRET` (HKDF-SHA256) rồi ghi DB trong một transaction.
4. Trang hiện thẻ tài khoản kèm **URL webhook** và **secret** (ẩn mặc định, có nút hiện/sao chép).
5. Khách sạn dán URL + secret vào my.sepay.vn (xác thực HMAC-SHA256) là xong.
6. Khi cần đổi máy/đổi domain tunnel, khách sạn tải lại trang để lấy URL mới; nếu secret bị lộ thì bấm **Tạo lại secret** rồi cập nhật lại SePay.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Tài khoản đầu tiên của khách sạn | Tự `macdinh = true` dù không tích |
| A2 | Đặt mặc định tài khoản khác | Bỏ cờ mặc định của tài khoản cũ trong **cùng** transaction |
| A3 | Xoá tài khoản đang mặc định | Tự đặt tài khoản còn lại (mã nhỏ nhất) làm mặc định |
| A4 | Chạy sau tunnel `cloudflared` | URL webhook dựng từ `x-forwarded-proto`/`x-forwarded-host` nên đúng domain công khai |
| A5 | Secret cũ không giải mã được (đổi `JWT_SECRET`) | Trả `webhook_secret = null` ⇒ khách sạn bấm **Tạo lại secret** |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | `nhg_ma` thiếu/sai định dạng | `Bắt buộc chọn ngân hàng` |
| E2 | 422 | `VALIDATION_ERROR` | Số tài khoản sai CHECK | `Số tài khoản chỉ gồm chữ và số, dài 6-19 ký tự (không dấu cách)` |
| E3 | 422 | `VALIDATION_ERROR` | Chủ tài khoản > 80 ký tự | `Không được vượt quá 80 ký tự` |
| E4 | 422 | `VALIDATION_ERROR` | Bỏ cờ mặc định của chính tài khoản đang mặc định | `Đang là tài khoản mặc định — hãy đặt tài khoản khác làm mặc định trước` |
| E5 | 422 | `VALIDATION_ERROR` | Đã đủ 10 tài khoản | `Mỗi khách sạn tối đa 10 tài khoản nhận tiền` |
| E6 | 409 | `DUPLICATE_RESOURCE` | Ngân hàng đã có tài khoản (khoá chính `ks_ma + nhg_ma`) | `Ngân hàng này đã có tài khoản nhận tiền — hãy sửa tài khoản đang có` |
| E7 | 404 | `NOT_FOUND` | `:nhgMa` không thuộc khách sạn | `Không tìm thấy tài khoản nhận tiền` |
| E8 | 409 | `FK_CONSTRAINT` | Xoá tài khoản đã có giao dịch | `Không thể xoá vì tài khoản này đã có giao dịch thanh toán` |
| E9 | 401/403 | — | Chưa đăng nhập / không phải role `hotel` | (middleware `verifyToken`/`requireRole`) |
| E10 | 422 | `VALIDATION_ERROR` | `:nhgMa` sai định dạng | `Mã ngân hàng không hợp lệ` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `src/routes/khachsan/taiKhoanNhanTienRoutes.js`; mount `app.use('/api/tai-khoan-nhan-tien', …)` trong `server.js` |
| Controller | `src/controllers/khachsan/taiKhoanNhanTienController.js` (`getPage`, `getById`, `create`, `update`, `datMacDinh`, `taoLaiSecret`, `remove`) |
| Service | `src/services/khachsan/taiKhoanNhanTienService.js` (kèm `getSecretForWebhook` chỉ webhook dùng) |
| Model | `src/models/khachsan/taiKhoanNhanTienModel.js` |
| Validator | `src/validators/khachsan/taiKhoanNhanTienValidator.js` |
| Hàm thuần | `src/shared/utils/secretCrypto.js` (`encryptSecret`, `decryptSecret`, `generateSecret`), `src/shared/http/baseUrl.js` (`getBaseUrl`) |
| Frontend | `src/services/khachsan/taiKhoanNhanTienService.js`, `src/hooks/useNganHangOptions.js`, `src/pages/hotel/TaiKhoanNhanTien.jsx`, `src/routes/HotelRoutes.jsx`, `src/pages/hotel/Dashboard.jsx` (menu) |
| CSDL | `db/migrations/015_thanh_toan_qr.sql` (bảng `thongtinnhantien_khachsan`, `nganhang.nhg_bin`) |

## §10. Tiêu chí nghiệm thu

- [ ] Given khách sạn chưa có tài khoản, when thêm tài khoản đầu, then dòng đó có `macdinh = true` dù không tích.
- [ ] Given đã có tài khoản A mặc định, when đặt B làm mặc định, then chỉ còn **một** dòng `macdinh = true` (kiểm bằng `SELECT count(*) … WHERE ttnt_ks_macdinh`).
- [ ] Given thêm trùng ngân hàng, then HTTP `409` và không tạo dòng thứ hai.
- [ ] Given tài khoản đã có giao dịch, when xoá, then HTTP `409` `FK_CONSTRAINT` và dòng vẫn còn.
- [ ] Given bấm **Tạo lại secret**, then `ttnt_ks_webhook_secret` đổi, `ttnt_ks_webhook_secret_saved_at` mới, webhook ký bằng secret cũ bị `401`.
- [ ] Given `JWT_SECRET` không đổi, when đọc lại danh sách, then `webhook_secret` giải mã ra đúng chuỗi đã sinh.
- [ ] Không endpoint nào trả `ttnt_ks_webhook_secret` dạng đã mã hoá, không log secret (SEC-04).
- [ ] Trang dùng được 320px → 3440px (≥ 2560px chia 3 cột thẻ), không cuộn ngang; route lazy.

## §11. Chênh lệch với code hiện tại

- `JWT_SECRET` đổi ⇒ secret cũ không giải mã được; khi đó khách sạn phải **tạo lại secret**. Chưa có cơ chế tự xoay khoá.
- Khi chạy tunnel `cloudflared` quick tunnel, domain đổi mỗi phiên ⇒ phải cập nhật URL trên my.sepay.vn mỗi lần; chưa có màn lưu nhiều URL.
- Chưa có nhật ký “ai đổi secret lúc nào” ngoài cột `ttnt_ks_webhook_secret_saved_at`.
- Chưa có kiểm tra “tài khoản ngân hàng có thật” (không gọi API ngân hàng).

## §12. Câu hỏi mở

- Không có.
