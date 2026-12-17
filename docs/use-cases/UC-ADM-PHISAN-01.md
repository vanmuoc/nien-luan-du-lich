# UC-ADM-PHISAN-01 — Sàn lập phiếu thu phí sàn theo hạn trả và nhận tiền qua VietQR/SePay

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-ADM-PHISAN-01` |
| Actor | `admin` (quản trị sàn, role `admin`) |
| API | `GET /api/phi-san`, `GET /api/phi-san/tong-hop`, `POST /api/phi-san/chot`, `GET /api/phi-san/:ttpsMa`, `GET /api/phi-san/:ttpsMa/don`; `GET/POST /api/tai-khoan-nhan-tien-san`, `GET/PUT/DELETE /api/tai-khoan-nhan-tien-san/:nhgMa`, `PUT /api/tai-khoan-nhan-tien-san/:nhgMa/mac-dinh`, `PUT /api/tai-khoan-nhan-tien-san/:nhgMa/secret`; `POST /api/webhook/sepay/stmdt/:stmdtlMa/:nhgMa` |
| Màn hình | `/admin/phi-san` (sổ thu), `/admin/phi-san/:ttpsMa` (chi tiết + QR), `/admin/tai-khoan-nhan-tien-san` (tài khoản nhận phí + webhook) |
| Quy tắc liên quan | `PHISAN-01..12`, `GIA-01..08`, `SEC-04`, `SEC-10`, `BE-AUTH-10`, `BE-CT-01`, `BE-SV-04`, `BE-MD-01`, `FE-PAG-01..14`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07`, `DB-RO-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn có **15 ngày** kể từ lúc khách thanh toán xong một đơn để trả phí sàn của đơn đó. Sàn gom các đơn khách sạn **chưa trả** thành **một phiếu mở cho mỗi khách sạn** (không còn theo kỳ tháng); khách sạn quét VietQR trả vào tài khoản của sàn, webhook SePay tự chuyển phiếu sang “Đã thu” — sàn đối soát được từng đơn và biết đơn nào trả trễ.

## §2. Tiền điều kiện

- Đã đăng nhập với role `admin` (`verifyToken` + `requireRole('admin')`); `stmdtl_ma` luôn lấy từ token (`req.auth.id`), **không** nhận từ query/body.
- Chỉ **sàn gốc** `ST00000002` (`STMDTL_MAC_DINH` — sàn đã dùng để tính `hdks_phisan`) được thu phí; admin của sàn khác nhận `403 FORBIDDEN` ở `POST /chot` và xem chi tiết; danh sách trả rỗng + `duoc_thu: false` để trang hiện thông báo thay vì lỗi.
- Có đơn `hoadonkhachsan.hdks_trangthai_tt = 'DA_THANH_TOAN'`, `hdks_phisan > 0`, chưa thuộc phiếu nào (`hdks_ttps_ma IS NULL`). Đơn đã thanh toán có `hdks_phisan_han = ngày khách trả tiền + 15`.
- Đã chạy `backend/db/migrations/017_phi_san_thu.sql` (bảng `thanhtoan_phisan`, cột `hoadonkhachsan.hdks_ttps_ma`, cột tài khoản/webhook của sàn, `webhook_sepay_log.whl_stmdtl_ma`) **và** `018_phi_san_han_tra.sql` (cột `hdks_phisan_han`, `ttps_han`, bỏ unique `uq_ttps_ks_ky`, thêm unique `uq_ttps_ks_mo`). `020_phi_san_han_qr.sql` (cột `ttps_han_qr` — hạn hiệu lực **mã QR** của màn khách sạn, `PHISAN-13`) **chờ người dùng chạy**. **AI không chạy migration** — người dùng tự chạy (`DB-RO-01..07`).
- Muốn có QR: sàn đã cấu hình **một** tài khoản nhận phí mặc định và ngân hàng đó có `nganhang.nhg_bin` (6 số).

## §3. Hậu điều kiện

- Mỗi khách sạn có tối đa **một phiếu mở**: unique `uq_ttps_ks_mo` trên `(ks_ma) WHERE ttps_trangthai = 'CHUA_THANH_TOAN'`. Mỗi đơn vào **đúng một** phiếu (`hoadonkhachsan.hdks_ttps_ma`), nhờ vậy không thu hai lần.
- Phiếu gom **mọi** đơn đã thanh toán chưa thuộc phiếu của khách sạn (kể cả đơn chưa đến hạn nếu khách sạn trả sớm).
- `ttps_han = MIN(hdks_phisan_han)` của các đơn trong phiếu; `ttps_tungay/ttps_denngay` = ngày lập hóa đơn sớm nhất/muộn nhất; `ttps_ky = tháng của ttps_han` (**chỉ để báo cáo, không còn là khoá** — đã bỏ `uq_ttps_ks_ky`).
- `ttps_sotien = SUM(hdks_phisan)` **snapshot** trên đơn tại thời điểm lập phiếu — không tính lại theo % hiện tại, không hồi tố (`GIA-07`).
- `ttps_trangthai` chỉ có `CHUA_THANH_TOAN` → `DA_THANH_TOAN` (do webhook SePay).
- Phiếu tạo khi sàn **chưa** cấu hình tài khoản có `ttps_nhg_ma = NULL`; khi sàn cấu hình xong, lần mở chi tiết đầu tiên **bù snapshot** đúng một lần rồi QR cố định.
- `ttps_noidung = "PT######## KS########"` (≤30 ký tự) và **duy nhất** (`uq_ttps_noidung`) để webhook tra đúng một phiếu.
- Quá hạn **chỉ cảnh báo**: phiếu chưa trả có `ttps_han < current_date` trả `tre: true`, `so_ngay_tre`, `so_don_tre`; không phạt, không chặn khách sạn nhận đơn.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `page`, `pageSize` (query) | số | không | mặc định 20, tối đa 100 — kẹp phía server (`FE-PAG-04`) |
| `trangThai` (query) | `CHUA_THANH_TOAN` \| `DA_THANH_TOAN` | không | giá trị lạ **bị bỏ** (không lỗi) để link cũ vẫn mở được |
| `han` (query) | `QUA_HAN` \| `SAP_DEN_HAN` | không | lọc phiếu chưa trả quá hạn / đến hạn trong ≤3 ngày; giá trị lạ bị bỏ |
| `nhg_ma` | chuỗi ≤10 | có khi **thêm** tài khoản | `^[A-Za-z0-9_]{1,10}$`, phải có trong `nganhang`; không đổi được khi sửa |
| `sotaikhoan` | chuỗi 6–15 | có | **chỉ chữ số** (CHECK `chk_ttnt_stmdtl_stk` `^[0-9]{6,15}$`) |
| `chutaikhoan` | chuỗi ≤80 | không | để trống ⇒ `NULL` |
| `macdinh` | boolean | không | nhận `true/false/1/0/"true"/"false"`; `undefined` ⇒ không đổi |
| `secret` (chỉ `PUT .../secret`) | chuỗi 8–255 | có | Secret Key do **SePay sinh**; trim hai đầu, không khoảng trắng ở giữa |

`POST /api/phi-san/chot` **không nhận body/kỳ**: hạn nằm trên từng đơn.

## §5. Dữ liệu ra

`GET /api/phi-san` (phân trang phía server):

```json
{
  "data": [
    {
      "ttps_ma": "PT00000001",
      "stmdtl_ma": "ST00000002",
      "ks_ma": "KS00000002",
      "ks_ten": "Khách Sạn Châu Á",
      "ttps_ky": "2026-12",
      "ttps_tungay": "2026-12-16",
      "ttps_denngay": "2026-12-16",
      "ttps_han": "2026-12-31",
      "ttps_nhg_ma": "NHG01",
      "nhg_ten": "Vietcombank",
      "nhg_bin": "970436",
      "ttps_sotaikhoan": "0123456789",
      "ttps_chutaikhoan": "CONG TY ABC",
      "ttps_sotien": 294900,
      "ttps_trangthai": "CHUA_THANH_TOAN",
      "ttps_noidung": "PT00000001 KS00000002",
      "ttps_thoidiemtt": null,
      "ttps_ma_giaodich": null,
      "ttps_taoluc": "2026-12-31T00:00:05.000Z",
      "so_don": 4,
      "so_don_tre": 0,
      "so_ngay_tre": 0,
      "tre": false
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

`GET /api/phi-san/tong-hop`:

```json
{
  "duoc_thu": true,
  "chua_thu": 294900,
  "qua_han": 0,
  "da_thu": 0,
  "so_phieu_chua_thu": 1,
  "so_phieu_qua_han": 0,
  "tai_khoan": { "nhg_ma": "NHG01", "nhg_ten": "Vietcombank", "nhg_bin": "970436",
                 "sotaikhoan": "0123456789", "chutaikhoan": "CONG TY ABC" }
}
```

`GET /api/phi-san/:ttpsMa` = một dòng như trên + `qr_url` (link ảnh VietQR, `null` khi đã thu / chưa có tài khoản / thiếu BIN).

`GET /api/phi-san/:ttpsMa/don` trả `{ hdks_ma, hdks_thoidiemlaphd, hdks_tongtienthanhtoan, hdks_phisan, hdks_trangthai_tt, hdks_phisan_han, so_ngay_tre, tre }` + `meta`.

`POST /api/phi-san/chot` ⇒ `200 { data: { tao_moi, phieu: [{ ttps_ma, ks_ma, ttps_han, ttps_sotien, so_don }] }, message }`.

## §6. Luồng chính

1. Sàn mở `/admin/phi-san`; trang gọi `GET /api/phi-san/tong-hop` + `GET /api/phi-san?page=1&pageSize=20` (route lazy + skeleton, đủ loading/rỗng/lỗi).
2. BE **quét lazy**: `lapPhieuDenHan()` lập phiếu cho khách sạn có ≥1 đơn **đến hạn** (`hdks_phisan_han <= current_date`), tối đa 200 khách sạn/lần, mỗi khách sạn một `SAVEPOINT`; lỗi quét chỉ `console.warn`, không làm hỏng trang.
3. Không có tài khoản nhận phí ⇒ thẻ “Tài khoản nhận phí” hiện cảnh báo + link sang `/admin/tai-khoan-nhan-tien-san`.
4. Sàn thêm tài khoản: `POST /api/tai-khoan-nhan-tien-san` (tài khoản đầu tự thành mặc định, trần 10); trang hiện **URL webhook** `…/api/webhook/sepay/stmdt/ST00000002/NHG01` + ô dán **Secret Key do SePay sinh**.
5. Ở my.sepay.vn: dán URL webhook, chọn HMAC-SHA256, chép Secret Key → dán vào ô bước 2 → `PUT .../secret` (BE mã hoá AES-256-GCM, không trả lại secret).
6. Muốn lập ngay không chờ lượt quét: bấm **Lập phiếu đến hạn** ⇒ `POST /api/phi-san/chot` (kèm hộp xác nhận).
7. Bấm một phiếu ⇒ `/admin/phi-san/:ttpsMa`: xem hạn trả, QR, số tiền, nội dung, tài khoản snapshot và danh sách đơn trong phiếu (phân trang server, có hạn + số ngày trễ từng đơn).
8. Khách sạn mở “Phí sàn phải trả”, quét QR (hoặc bấm **Trả ngay** nếu muốn trả sớm) và chuyển đúng số tiền/nội dung; SePay gọi `POST /api/webhook/sepay/stmdt/:stmdtlMa/:nhgMa` ⇒ phiếu sang `DA_THANH_TOAN` + `ttps_thoidiemtt`, `ttps_ma_giaodich`, `ttps_congtt = 'SEPAY'`.
9. **Tài khoản dùng chung** (dev: khách sạn `KS0000001` và sàn `ST00000002` cùng dùng `0798239093`): SePay chỉ có một webhook cho tài khoản đó nên đặt URL về **webhook khách sạn** `…/api/webhook/sepay/ks/KS0000001/NHG10`; luồng nhận `PT########` vẫn chạy — ghi nhận khi tiền vào đúng `ttps_sotaikhoan` và đủ `ttps_sotien` (`PHISAN-09`).

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Chưa có đơn nào đến hạn | **Không** lập phiếu; danh sách có thể rỗng. Khách sạn vẫn trả sớm được bằng nút **Trả ngay** |
| A2 | Hai request lập phiếu cùng khách sạn | Unique `uq_ttps_ks_mo` chặn; request sau bỏ qua (`23505` ⇒ `continue`), không 500 |
| A3 | Sàn chưa cấu hình tài khoản | Phiếu vẫn lập (`ttps_nhg_ma = NULL`), chưa có QR; khi cấu hình xong, lần xem chi tiết đầu **bù** snapshot một lần |
| A4 | Webhook báo thiếu tiền | Giữ `CHUA_THANH_TOAN`, ghi log `THIEU_TIEN`; không ghi nhận một phần |
| A5 | Chuyển thừa tiền | Ghi nhận `DA_THANH_TOAN` (không hoàn lại tự động — người chuyển dư liên hệ sàn) |
| A6 | SePay gửi lại cùng một giao dịch | Lần trước **đã thu** (`THANH_CONG`/`TRUNG`/`DA_HUY_HOAN_TIEN`) ⇒ trả `200`, không cộng tiền lần hai. Lần trước **chưa thu** (`KHONG_TIM_THAY`, `THIEU_TIEN`, `SAI_TAIKHOAN`, `THIEU_CAU_HINH`, `LOI`…) ⇒ **xử lý lại** trên dòng log cũ (`nenXuLyLai`) — sửa cấu hình/xong URL rồi gửi lại là phiếu tự tất toán |
| A7 | Admin của sàn khác mở sổ | `GET /` trả danh sách rỗng + `duoc_thu: false`; `POST /chot`, xem chi tiết trả `403` |
| A8 | Đơn bị huỷ/hoàn tiền **sau** khi khách đã trả | Chưa xử lý: phiếu giữ nguyên số đã chốt (xem §11, `PHISAN-12`) |
| A9 | Khách sạn trả trước hạn | Phiếu gom mọi đơn chưa trả; hạn phiếu = hạn sớm nhất; không có đơn trễ |
| A10 | Sàn và khách sạn **dùng chung một tài khoản** nhận tiền | Webhook khách sạn `…/sepay/ks/:ksMa/:nhgMa` cũng nhận `PT########`: ghi nhận khi `payload.accountNumber` = `ttps_sotaikhoan` của phiếu và đủ tiền; sai tài khoản ⇒ `SAI_TAIKHOAN`, thiếu ⇒ `THIEU_TIEN` |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | `:ttpsMa` không phải `PT########` | `Mã phiếu thu không hợp lệ` |
| E2 | 404 | `NOT_FOUND` | Phiếu không tồn tại hoặc thuộc sàn khác | `Không tìm thấy phiếu thu phí sàn` |
| E3 | 403 | `FORBIDDEN` | Sàn không phải sàn gốc | `Chỉ sàn gốc được thu phí sàn — tài khoản quản trị này không có quyền` |
| E4 | 422 | `VALIDATION_ERROR` | Số tài khoản sai CHECK | `Số tài khoản chỉ gồm chữ số, dài 6-15 ký tự (không dấu cách)` |
| E5 | 422 | `VALIDATION_ERROR` | Đã đủ 10 tài khoản nhận phí | `Mỗi sàn tối đa 10 tài khoản nhận phí` |
| E6 | 409 | `DUPLICATE_RESOURCE` | Ngân hàng đã có tài khoản nhận phí | `Ngân hàng này đã có tài khoản nhận phí — hãy sửa tài khoản đang có` |
| E7 | 409 | `FK_CONSTRAINT` | Xoá tài khoản đã snapshot vào phiếu | `Không thể xoá vì tài khoản này đã dùng cho phiếu thu phí sàn` |
| E8 | 401/403 | — | Chưa đăng nhập / không phải role `admin` | (middleware `verifyToken`/`requireRole`) |
| E9 | 401 | — | Webhook ký sai HMAC | `Chữ ký webhook không hợp lệ` (SePay dừng gửi lại) |
| E10 | 422 | `VALIDATION_ERROR` | `secret` rỗng / <8 / >255 / có khoảng trắng | `Bắt buộc nhập webhook secret` · `Webhook secret phải dài ít nhất 8 ký tự` · `Webhook secret tối đa 255 ký tự` · `Webhook secret không được chứa khoảng trắng` |

Webhook **luôn** trả `200 { success: true }` cho các trường hợp đã xử lý/không xử lý được (sai mã, thiếu tiền, trùng, thiếu cấu hình) để SePay ngừng gửi lại; chỉ `401` khi chữ ký sai và `500` khi lỗi hệ thống.

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `src/routes/san/phiSanThuRoutes.js`, `src/routes/san/taiKhoanNhanTienSanRoutes.js`, `src/routes/webhookSepayRoutes.js`; mount `app.use('/api/phi-san' …)`, `app.use('/api/tai-khoan-nhan-tien-san' …)` trong `server.js` |
| Controller | `src/controllers/san/phiSanThuController.js` (`chotDenHan`), `src/controllers/san/taiKhoanNhanTienSanController.js`, `src/controllers/webhookSepayController.js` (`nhanPhiSan`) |
| Service | `src/services/san/phiSanThuService.js` (`lapPhieuDenHan`, `quetDenHan`, `lapPhieuNgay`, `layDonCuaPhieu`, `chuanBiThanhToan`, `kemQr`), `src/services/san/taiKhoanNhanTienSanService.js`, `src/services/shared/webhookSepayService.js` (`nhanWebhookPhiSan`, `xuLyPhieuThuChungTaiKhoan` — nhận `PT…` trên webhook khách sạn) |
| Model | `src/models/shared/phieuThuPhiSanModel.js` (`khoaDonChuaThu`, `ganDonVaoPhieu`, `nhomDonDenHan`, `donChuaLapPhieu`), `src/models/shared/thanhToanModel.js` (`capNhatDonDaThanhToan` đặt `hdks_phisan_han`, `getLogTheoSePayId`), `src/models/san/taiKhoanNhanTienSanModel.js` |
| Validator | `src/validators/san/phiSanValidator.js` (lọc `han`), `src/validators/san/taiKhoanNhanTienSanValidator.js` |
| Hàm thuần | `src/shared/constants/phiSan.js` (`SO_NGAY_HAN_PHI_SAN`, `HAN_*`), `src/shared/constants/webhook.js` (`KET_QUA`, `nenXuLyLai` — gửi lại thì xử lý lại hay bỏ qua), `src/shared/utils/vietqr.js` (`timMaPhieuThu`, `buildQrUrl`), `src/shared/utils/codeGenerator.js` (`PT########`) |
| Frontend | `src/pages/admin/PhiSanThu.jsx`, `src/pages/admin/ChiTietPhieuThu.jsx`, `src/pages/admin/TaiKhoanNhanTienSan.jsx`, `src/hooks/usePhiSanThu.js`, `src/hooks/useChiTietPhieuThu.js`, `src/hooks/useTaiKhoanNhanTienSan.js`, `src/services/san/phiSanThuService.js`, `src/services/san/taiKhoanNhanTienSanService.js`, `src/components/common/TaiKhoanNhanTienSection.jsx`, `src/routes/AdminRoutes.jsx`, `src/pages/admin/Dashboard.jsx` |
| CSDL | `db/migrations/017_phi_san_thu.sql`, `db/migrations/018_phi_san_han_tra.sql`, `db/migrations/020_phi_san_han_qr.sql` (+ `.down.sql`) |

## §10. Tiêu chí nghiệm thu

- [ ] Given khách trả tiền đơn lúc `T`, when webhook xác nhận, then `hoadonkhachsan.hdks_phisan_han = (T)::date + 15`.
- [ ] Given đơn đến hạn và chưa thuộc phiếu, when sàn mở `/admin/phi-san`, then hệ thống tự lập phiếu với `ttps_han = MIN(hdks_phisan_han)` và `ttps_sotien = SUM(hdks_phisan)`; mọi đơn đó có `hdks_ttps_ma = ttps_ma`.
- [ ] Given khách sạn đang có phiếu mở, when quét lại hoặc bấm **Lập phiếu đến hạn**, then không tạo phiếu thứ hai (`uq_ttps_ks_mo`).
- [ ] Given đơn chưa đến hạn, when khách sạn bấm **Trả ngay**, then phiếu vẫn được lập (gom mọi đơn chưa trả) và `POST /api/phi-san-ks/lap-phieu` lần hai trả lại đúng phiếu đó (`da_co: true`).
- [ ] Given sàn chưa cấu hình tài khoản, when lập phiếu, then phiếu có `ttps_nhg_ma = NULL` và chi tiết trả `qr_url = null`; sau khi thêm tài khoản mặc định, mở lại chi tiết ⇒ `qr_url` có và `ttps_sotaikhoan` được ghi đúng một lần.
- [ ] Given webhook hợp lệ chuyển đủ tiền với nội dung `PT00000001 KS00000002`, then phiếu sang `DA_THANH_TOAN`, `ttps_thoidiemtt` có giá trị, log `THANH_CONG`.
- [ ] Given webhook chuyển **thiếu** tiền, then phiếu vẫn `CHUA_THANH_TOAN` và log `THIEU_TIEN`.
- [ ] Given gửi lại cùng `id` giao dịch SePay **đã thu** (`THANH_CONG`), then HTTP `200` và không cộng tiền lần hai.
- [ ] Given giao dịch phí sàn rơi vào webhook khách sạn khi lần trước log `KHONG_TIM_THAY`, when SePay gửi lại (sau khi xong URL), then xử lý lại trên dòng log cũ và phiếu sang `DA_THANH_TOAN`.
- [ ] Given webhook khách sạn nhận nội dung `PT00000001 KS0000001` với `accountNumber` = `ttps_sotaikhoan` và đủ tiền, then phiếu `DA_THANH_TOAN`; sai số tài khoản ⇒ `SAI_TAIKHOAN`, thiếu tiền ⇒ `THIEU_TIEN`.
- [ ] Given phiếu quá hạn chưa trả, when lọc `han=QUA_HAN`, then thấy đúng phiếu đó với `tre: true` và `so_ngay_tre > 0`.
- [ ] Given admin của `ST00000001`, when mở `/admin/phi-san`, then thấy thông báo “không phải sàn gốc” và danh sách rỗng (không 500); `POST /chot` trả `403`.
- [ ] Không endpoint nào trả `ttnt_stmdtl_webhook_secret`; URL webhook dựng từ `getBaseUrl(req)` (đúng domain tunnel).
- [ ] Danh sách/đơn trong phiếu phân trang **phía server** (`page`, `pageSize`, `meta`); đổi trang nhanh không bị response cũ ghi đè.
- [ ] Trang dùng được 320px → 3440px (≥ 1920px chia 3–4 cột thẻ, bảng đơn `overflow-x-auto` + sticky cột mã đơn), không cuộn ngang; route lazy qua `lazyPage`.

## §11. Chênh lệch với code hiện tại

- Đã chạy migration `018` (xác minh 16/12/2026). Migration `020_phi_san_han_qr.sql` (`ttps_han_qr`) **chờ người dùng chạy**; chỉ ảnh hưởng màn khách sạn — màn sàn vẫn hiện QR để đối soát, **không** có đồng hồ đếm ngược (`PHISAN-13`).
- Đơn bị **huỷ / hoàn tiền sau khi khách đã trả** chưa có luồng điều chỉnh: phiếu giữ số đã chốt, sàn phải xử lý tay (`PHISAN-12`).
- Chưa có job nền: “đến hạn tự lập” hiện là **quét lazy** khi mở trang (không thêm `node-cron`).
- Chưa gửi thông báo/thư nhắc khách sạn khi phiếu mới hoặc khi trễ hạn (chỉ hiện trong trang “Phí sàn phải trả”).
- Chưa có màn đối soát `webhook_sepay_log` theo phiếu; nhật ký “ai lập phiếu” chỉ có `ttps_taoluc`.

## §12. Câu hỏi mở

- Không có.
