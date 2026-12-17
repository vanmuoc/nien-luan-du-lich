# UC-KS-TAIKHOAN-02 — Khách sạn cấu hình tài khoản nhận tiền và webhook SePay

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-TAIKHOAN-02` |
| Actor | `khachsan` (role `hotel`) |
| API | `GET /api/tai-khoan-nhan-tien`; `POST /api/tai-khoan-nhan-tien`; `GET/PUT/DELETE /api/tai-khoan-nhan-tien/:nhgMa`; `PUT /api/tai-khoan-nhan-tien/:nhgMa/mac-dinh`; `PUT /api/tai-khoan-nhan-tien/:nhgMa/secret` |
| Màn hình | `/hotel/thong-tin-khach-san` — khối **Tài khoản nhận tiền** + **Cấu hình tự động nhận tiền (SePay)** nằm dưới form hồ sơ; `/hotel/tai-khoan-nhan-tien` chỉ còn `Navigate` về hồ sơ |
| Quy tắc liên quan | `SEC-04`, `SEC-10`, `BE-AUTH-10`, `BE-SV-04`, `BE-MD-01`, `BE-VL-06..08`, `FE-RSP-01..18`, `FE-PAG-01..14`, `FE-LZY-01..08`, `E2E-01..07`, `DB-RO-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn khai báo tài khoản ngân hàng **của mình** để khách chuyển khoản trực tiếp (tiền không qua sàn), bật một tài khoản làm mặc định, lấy **URL webhook** để dán vào my.sepay.vn và **dán Secret Key do SePay sinh** vào ô mã bảo mật — nhờ đó webhook tự ghi nhận thanh toán (`UC-KH-THANHTOAN-01`).

## §2. Tiền điều kiện

- Đã đăng nhập với role `hotel` (`verifyToken` + `requireRole('hotel')`); `ks_ma` luôn lấy từ token (`getHotelId`), **không** nhận từ query/body.
- Danh mục `nganhang` có dòng tương ứng và (để sinh QR) có `nhg_bin`.
- Mỗi khách sạn tối đa **10** tài khoản nhận tiền.

## §3. Hậu điều kiện

- Tài khoản đầu tiên của khách sạn **tự động** là mặc định; luôn có tối đa **một** tài khoản mặc định (unique bộ phận `uq_ttnt_ks_macdinh`).
- Dòng mới **chưa có secret** (`ttnt_ks_webhook_secret = NULL`): secret do **SePay sinh**, khách sạn phải dán vào thì mới có.
- `PUT .../secret` lưu chuỗi khách sạn dán dưới dạng **đã mã hoá** AES-256-GCM (`ttnt_ks_webhook_secret`) + mốc `ttnt_ks_webhook_secret_saved_at = now()`. Secret cũ **mất hiệu lực ngay**, webhook ký bằng secret cũ bị trả `401`.
- Không endpoint nào trả lại secret (kể cả bản đã giải mã); FE chỉ nhận cờ `webhook_secret_set` + `webhook_secret_saved_at`.
- Xoá tài khoản đang là mặc định ⇒ tự chuyển mặc định cho tài khoản còn lại; tài khoản đã có giao dịch (`thanhtoan_hdks`) **không** xoá được (FK), để giữ lịch sử đối soát.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `nhg_ma` | chuỗi ≤10 | có khi **thêm** | `^[A-Za-z0-9_]{1,10}$`, phải tồn tại trong `nganhang`; **không** đổi được khi sửa |
| `sotaikhoan` | chuỗi ≤19 | có | `^[0-9A-Za-z]{6,19}$` (khớp CHECK `chk_ttnt_ks_sotaikhoan`) |
| `chutaikhoan` | chuỗi ≤80 | không | để trống ⇒ `NULL` |
| `macdinh` | boolean | không | nhận `true/false/1/0/"true"/"false"`; `undefined` ⇒ không đổi |
| `secret` | chuỗi 8–255 | có (chỉ `PUT .../secret`) | Chuỗi **do SePay sinh** (Secret Key trong mục Bảo mật của webhook); `trim()` hai đầu, **không** chứa khoảng trắng ở giữa |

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
      "webhook_url": "https://abc.trycloudflare.com/api/webhook/sepay/ks/KS00000002/NHG01",
      "webhook_secret_set": true,
      "webhook_secret_saved_at": "2026-12-16T02:10:00.000Z"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

**Không** có trường nào chứa secret. `webhook_secret_set` = `true` khi cột secret giải mã được; `webhook_secret_saved_at` = `null` nếu chưa từng lưu.

`POST` ⇒ `201 { data, message: "Đã thêm tài khoản nhận tiền" }`; `PUT` ⇒ `200 { data, message: "Đã lưu tài khoản nhận tiền" }`; `PUT .../mac-dinh` ⇒ `200 { data, message: "Đã đặt làm tài khoản nhận tiền mặc định" }`; `PUT .../secret` ⇒ `200 { data, message: "Đã lưu webhook secret — hãy kiểm tra bằng “Gửi thử” trên my.sepay.vn" }`; `DELETE` ⇒ `204` không body.

## §6. Luồng chính

1. Khách sạn mở **Thông tin khách sạn** (`/hotel/thong-tin-khach-san`); khối **Tài khoản nhận tiền** gọi `GET /api/tai-khoan-nhan-tien?page=1&pageSize=20` (route lazy + skeleton, đủ loading/rỗng/lỗi). Tham số trang dùng khoá riêng `taiKhoanPage`/`taiKhoanPageSize` để không đụng danh sách khác trên cùng trang.
2. Bấm **Thêm tài khoản**, chọn ngân hàng (chỉ hiện ngân hàng chưa dùng), nhập số tài khoản + chủ tài khoản, có thể bật “mặc định”.
3. `POST /api/tai-khoan-nhan-tien` → BE kiểm trần 10, tự đặt mặc định nếu là tài khoản đầu, ghi DB trong một transaction. Dòng mới **chưa có secret**.
4. Trang hiện thẻ tài khoản với khối SePay đánh số: **1. Đường link Webhook** (ô chỉ đọc + nút **Copy**), **2. Mã bảo mật (Webhook Secret)** — ô `type="password"` để khách sạn **dán Secret Key do SePay sinh** + nút **Lưu secret**.
5. Ở my.sepay.vn: dán URL webhook (bước 1); ở bước “Bảo mật” chọn **HMAC-SHA256**, SePay sinh **Secret Key** — chép và dán vào ô bước 2 rồi bấm **Lưu secret** (`PUT .../secret` ⇒ BE mã hoá + lưu, trả `webhook_secret_set = true`).
6. Khi cần đổi máy/đổi domain tunnel, khách sạn tải lại trang để lấy URL mới; nếu muốn đổi secret thì tạo secret mới trên SePay rồi dán lại vào ô bước 2 (để trống = giữ secret cũ).

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Tài khoản đầu tiên của khách sạn | Tự `macdinh = true` dù không tích |
| A2 | Đặt mặc định tài khoản khác | Bỏ cờ mặc định của tài khoản cũ trong **cùng** transaction |
| A3 | Xoá tài khoản đang mặc định | Tự đặt tài khoản còn lại (mã nhỏ nhất) làm mặc định |
| A4 | Chạy sau tunnel `cloudflared` | URL webhook dựng từ `x-forwarded-proto`/`x-forwarded-host` nên đúng domain công khai |
| A5 | Secret cũ không giải mã được (đổi `JWT_SECRET`) | `webhook_secret_set = false` ⇒ khách sạn dán lại secret (lấy ở my.sepay.vn) vào ô bước 2 |
| A6 | Bấm **Lưu secret** khi ô để trống | Nút bị vô hiệu (`disabled`) — không gọi API, secret cũ giữ nguyên |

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
| E11 | 422 | `VALIDATION_ERROR` | `secret` rỗng/quá ngắn (<8)/quá dài (>255)/có khoảng trắng | `Bắt buộc nhập webhook secret` · `Webhook secret phải dài ít nhất 8 ký tự` · `Webhook secret tối đa 255 ký tự` · `Webhook secret không được chứa khoảng trắng` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `src/routes/khachsan/taiKhoanNhanTienRoutes.js`; mount `app.use('/api/tai-khoan-nhan-tien', …)` trong `server.js` |
| Controller | `src/controllers/khachsan/taiKhoanNhanTienController.js` (`getPage`, `getById`, `create`, `update`, `datMacDinh`, `luuSecret`, `remove`) |
| Service | `src/services/khachsan/taiKhoanNhanTienService.js` (`luuSecret` + `getSecretForWebhook` chỉ webhook dùng) |
| Model | `src/models/khachsan/taiKhoanNhanTienModel.js` (`saveSecret` ghi secret đã mã hoá + `saved_at`) |
| Validator | `src/validators/khachsan/taiKhoanNhanTienValidator.js` (`validateWebhookSecretBody`) |
| Hàm thuần | `src/shared/utils/secretCrypto.js` (`encryptSecret`, `decryptSecret`), `src/shared/http/baseUrl.js` (`getBaseUrl`) |
| Frontend | `src/pages/hotel/HotelProfile.jsx` (nhúng khối), `src/components/hotel/TaiKhoanNhanTienSection.jsx`, `src/hooks/useTaiKhoanNhanTien.js`, `src/hooks/useNganHangOptions.js`, `src/utils/clipboard.js` (Copy có fallback), `src/routes/HotelRoutes.jsx` (redirect link cũ) |
| CSDL | `db/migrations/015_thanh_toan_qr.sql` (bảng `thongtinnhantien_khachsan`, `nganhang.nhg_bin`) |

## §10. Tiêu chí nghiệm thu

- [ ] Given khách sạn chưa có tài khoản, when thêm tài khoản đầu, then dòng đó có `macdinh = true` dù không tích.
- [ ] Given đã có tài khoản A mặc định, when đặt B làm mặc định, then chỉ còn **một** dòng `macdinh = true` (kiểm bằng `SELECT count(*) … WHERE ttnt_ks_macdinh`).
- [ ] Given thêm trùng ngân hàng, then HTTP `409` và không tạo dòng thứ hai.
- [ ] Given tài khoản đã có giao dịch, when xoá, then HTTP `409` `FK_CONSTRAINT` và dòng vẫn còn.
- [ ] Given bấm **Lưu secret** với chuỗi dán từ SePay, then `ttnt_ks_webhook_secret` là bản mã hoá khác chuỗi gốc, `ttnt_ks_webhook_secret_saved_at` = thời điểm lưu, `webhook_secret_set = true`.
- [ ] Given `JWT_SECRET` không đổi, when webhook gọi vào và ký HMAC bằng đúng secret đã dán, then chữ ký hợp lệ; ký bằng secret khác ⇒ `401`.
- [ ] Không endpoint nào trả `ttnt_ks_webhook_secret` (kể cả bản giải mã), không log secret (SEC-04).
- [ ] Thẻ tài khoản hiện đúng 2 bước: **1. Đường link Webhook** (ô chỉ đọc + Copy) và **2. Mã bảo mật (Webhook Secret)** (ô `type="password"` dán được + nút **Lưu secret**); ô để trống thì nút bị vô hiệu.
- [ ] Sau khi lưu, ô trở về rỗng với placeholder “Đã lưu secret — để trống nếu không đổi” và dòng “Đã lưu secret lúc …”; không có nút Hiện/Copy secret, không có nút Tạo lại secret.
- [ ] Tài khoản mới thêm hiện “Chưa có secret — webhook sẽ bị từ chối cho tới khi bạn dán secret”.
- [ ] Bấm Copy khi mở app bằng IP LAN (`http://192.168.x.x:5173`, không phải secure context) vẫn chép được (fallback `execCommand`).
- [ ] Vào `/hotel/tai-khoan-nhan-tien` (link cũ) thì được đưa về `/hotel/thong-tin-khach-san`.
- [ ] Admin xem hồ sơ khách sạn qua drawer (`isReadOnly`) **không** thấy khối tài khoản/secret.
- [ ] Trang dùng được 320px → 3440px (≥ 1920px chia 2–3 cột thẻ), không cuộn ngang; route lazy.

## §11. Chênh lệch với code hiện tại

- `JWT_SECRET` đổi ⇒ secret cũ không giải mã được (`webhook_secret_set = false`); khi đó khách sạn **dán lại secret** lấy từ my.sepay.vn. Chưa có cơ chế tự xoay khoá.
- Secret là **chuỗi bên ngoài** (SePay sinh): hệ thống không kiểm tra được secret có đúng với webhook trên SePay hay không, chỉ kiểm được chữ ký khi SePay gọi vào.
- Khi chạy tunnel `cloudflared` quick tunnel, domain đổi mỗi phiên ⇒ phải cập nhật URL trên my.sepay.vn mỗi lần; chưa có màn lưu nhiều URL.
- Chưa có nhật ký “ai đổi secret lúc nào” ngoài cột `ttnt_ks_webhook_secret_saved_at`.
- Chưa có kiểm tra “tài khoản ngân hàng có thật” (không gọi API ngân hàng).

## §12. Câu hỏi mở

- Không có.
