# UC-KS-TRAPHONG-01 — Khách sạn ghi nhận trả phòng thực tế theo từng suất phòng

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-TRAPHONG-01` |
| Actor | `khachsan` (role `hotel`) |
| API | `GET /api/le-tan` (dùng chung), `POST /api/dat-phong-ks/:hdksMa/checkout`, `DELETE /api/dat-phong-ks/:hdksMa/checkout/:donVi` |
| Màn hình | `/hotel/le-tan` — nhóm menu **Quản lý kinh doanh**; khối **Trả phòng** trong `/hotel/dat-phong/:hdksMa`; dòng trả phòng trong chi tiết ô của `/hotel/tra-cuu-phong` |
| Quy tắc liên quan | `CI-13..CI-20`, `CI-01..CI-12` (§7.19), `DG-01`, `DG-16` (§7.15), `TON-04`, `TON-06`, `TON-08`, `BE-AUTH-10`, `BE-SQL-04`, `BE-SQL-05`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `E2E-01..07`, `DB-RO-03..05` |
| Trạng thái | `implemented` (đã code + test; đã kiểm live 18/12/2026 trên DB dev sau khi chạy migration `037`) |

## §1. Mục tiêu

Lễ tân bấm **Trả phòng** cho một hay nhiều suất ngay trên màn **Lễ tân** — kể cả trả sớm trong ngày — để biết **phòng vật lý nào đã trả lúc mấy giờ**, **suất nào còn ở mà đã quá giờ trả**, và để khách **đánh giá được ngay** sau khi trả phòng.

Đơn vị trả phòng là **suất** = `(hoadonkhachsan.hdks_ma, phong_da_dat.pdd_donvi)` = một phòng vật lý (`CI-01`, `CI-13`), không phải đầu đơn.

## §2. Tiền điều kiện

- Đăng nhập role `hotel`; `ks_ma` lấy từ token (`getHotelId`), **không** nhận từ client (`BE-AUTH-10`).
- Đã chạy `backend/db/migrations/036_checkin_hdks.sql` và `037_checkout_hdks.sql` trên DB dev (18/12/2026). **AI không tự chạy DDL** (`DB-RO-03..05`); môi trường khác phải chạy đủ `036`, `037` trước khi dùng.
- Đã chạy `backend/db/migrations/050_trang_thai_hoan_thanh.sql` (chỉ DML, thêm `TTD03 Hoàn thành`) trên DB dev; thiếu bước này thì mốc hoàn thành bị bỏ qua an toàn (không lỗi, đơn giữ trạng thái cũ) — `DH-03`.
- Suất **đã nhận phòng** (`checkin_hdks.cki_luc` có giá trị). Suất chưa nhận ⇒ `409`; đơn có suất chưa nhận thì chỉ trả được các suất đã nhận.
- Đơn `hoadonkhachsan.hdks_trangthai_tt = 'DA_THANH_TOAN'`, trạng thái mới nhất trong `chitiettrangthai_hdks` khác `TTD02`, chưa hoàn tiền.
- Suất **chưa** trả phòng (`checkin_hdks.cko_luc IS NULL`).

## §3. Hậu điều kiện

- **Trả phòng** (`POST`): mỗi suất được chọn có `cko_luc = now()`, `cko_ghi_chu`, `cko_ks_ma`, ghi trên **đúng dòng** `checkin_hdks` của suất, trong **một transaction** — suất nào lỗi thì **không** suất nào được ghi (`CI-16`).
- **Trả đủ mọi suất** của đơn (tính cả suất chưa nhận) ⇒ ghi mốc `TTD03 Hoàn thành` trong **cùng transaction**, ghi chú bắt đầu bằng `Hệ thống:` (`DH-03`).
- **Huỷ trả phòng** (`DELETE`): ba cột `cko_*` về `NULL`, **giữ** dòng nhận phòng (`CI-19`); nếu đơn đang ở `TTD03` do hệ thống ghi thì **xoá** mốc đó (`DH-05`) — đơn đã qua ngày sẽ được lần quét kế tiếp ghi lại (`DH-04`).
- Suất đã trả có trạng thái suy ra **`DA_TRA`** (ưu tiên cao nhất), vẫn nằm trong danh sách ngày và vẫn cộng vào “Tổng khách” (`CI-17`).
- Trả phòng **không** đụng bảng `checkin_khach`: khách lưu trú đã khai giữ nguyên (`CI-23`); muốn sửa khách của suất đã trả thì phải **huỷ trả phòng** trước (`CI-19`, `CI-24`).
- **Không** đổi `hoadonkhachsan.hdks_trangthai_tt`, `chitiettrangthai_hdks`, `phong_da_dat`, `phong_ton_ngay`, `chitiethd_phong`, `chitiethd_dvks`: không nhả tồn, không hoàn tiền, không đổi phí sàn, không thêm trạng thái đơn (`CI-20`).
- Đánh giá mở đúng luật `DG-01`, `DG-16`: phòng của suất đã trả ⇒ mở ngay; dịch vụ/vệ sinh/phục vụ ⇒ mở khi **mọi** suất của đơn đã trả.
- Màn khách **không** thấy dữ liệu trả phòng **và khách lưu trú**: payload `GET /api/auth/customer/orders/:hdksMa` giữ nguyên (`anThongTinNoiBo = true`, không `phongVatLy`, không `checkout`, không khách — `CI-12`, `CI-25`).
- Đơn của khách sạn khác trả `404` như không tồn tại.

## §4. Dữ liệu vào

### 4.1. `POST /api/dat-phong-ks/:hdksMa/checkout` — trả phòng một hay nhiều suất

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `suat` | mảng | Có | 1..20 phần tử (`CI_SO_SUAT_TOI_DA`); mỗi phần tử `{ donVi }`; `donVi` không trùng nhau |
| `suat[].donVi` | số | Có | số nguyên ≥ 1, phải là `pdd_donvi` của **chính đơn** đó |
| `ghiChu` | chuỗi | Không | ≤ 500 ký tự sau trim; áp cho mọi suất lưu cùng lượt |

`hdksMa` trên URL: `^[A-Za-z0-9_]{1,10}$` (`validateHdksMa` đang có). **Không** nhận `luc` từ client — giờ trả là giờ server (`CI-14`).

### 4.2. `DELETE /api/dat-phong-ks/:hdksMa/checkout/:donVi`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `hdksMa` | chuỗi | Có | `^[A-Za-z0-9_]{1,10}$` |
| `donVi` | số | Có | số nguyên ≥ 1 |

### 4.3. `GET /api/le-tan` — thêm bộ lọc trễ giờ

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `tre_gio` | `1` | Không | chỉ lấy suất còn `DANG_O` mà đã quá `gio_tra` (`CI-18`); giá trị lạ ⇒ `422` |
| `trang_thai` | chuỗi | Không | nhận thêm `DA_TRA` |

Phần còn lại giữ nguyên `UC-KS-CHECKIN-01` §4.1.

## §5. Dữ liệu ra

### 5.1. `POST /api/dat-phong-ks/:hdksMa/checkout`

```json
{
  "data": {
    "hdks_ma": "HD00000012",
    "checkout": [
      { "don_vi": 1, "luc": "2026-12-18T08:10:42.000Z", "ghi_chu": "Trả sớm" }
    ]
  },
  "message": "Đã trả phòng 1 suất"
}
```

### 5.2. `DELETE /api/dat-phong-ks/:hdksMa/checkout/:donVi`

```json
{ "data": { "hdks_ma": "HD00000012", "don_vi": 1, "da_xoa": true }, "message": "Đã huỷ trả phòng" }
```

### 5.3. `GET /api/le-tan`

Mỗi dòng có thêm `gio_tra`, `tre_gio`, `checkout`; `meta.tong_quan` có thêm `da_tra`, `tre_gio`; `trang_thai` có thêm `DA_TRA`. Xem mẫu đầy đủ ở `UC-KS-CHECKIN-01` §5.1.

### 5.4. Chi tiết đơn của khách sạn (`GET /api/dat-phong-ks/:hdksMa`)

`phongVatLy[]` có thêm:

```json
{ "checkout": { "luc": "2026-12-18T08:10:42.000Z", "ghi_chu": "Trả sớm" } }
```

`checkout = null` khi suất chưa trả. API khách **không** có khoá này.

### 5.5. Chi tiết ô tra cứu (`GET /api/ton-phong-ks/chi-tiet`)

`don` có thêm `checkout` của **đúng suất** đang xem: `{ luc, ghi_chu }` hoặc `null`.

## §6. Luồng chính

1. Lễ tân mở **Lễ tân** (`/hotel/le-tan`), chọn ngày như `UC-KS-CHECKIN-01`; bảng suất hiện thêm cột **Trả phòng**.
2. Thẻ tổng quan có thêm **Đã trả** và **Trễ giờ**; bộ lọc trạng thái có `DA_TRA` và mục **Trễ giờ trả** (`tre_gio=1`).
3. Lễ tân tick các suất **đang ở** rồi bấm **Trả phòng**: hộp thoại nổi giữa vùng nội dung, liệt kê suất + phòng + giờ trả dự kiến, ô **ghi chú** dùng chung; suất chưa nhận phòng không tick được và hộp thoại ghi rõ.
4. Bấm **Xác nhận** → mỗi **đơn** trong số suất đã chọn gửi **một** `POST /api/dat-phong-ks/:hdksMa/checkout` (cùng transaction). Chọn suất của nhiều đơn thì FE gửi lần lượt từng đơn và báo lỗi riêng từng đơn.
5. Thành công: đóng hộp thoại, tải lại danh sách; suất hiện nhãn **Đã trả phòng · 08:10**, không còn nút **Trả phòng**.
6. Suất còn đang ở mà đã quá `gio_tra` hiện nhãn **Trễ trả phòng · X phút** (cảnh báo, không chặn).
7. Trả phòng xong, khách mở `/tai-khoan/don-hang/:hdksMa`: phòng vừa trả mở đánh giá ngay; khi **mọi** phòng của đơn đã trả thì dịch vụ/vệ sinh/phục vụ cũng mở (`DG-01`, `DG-16`).
8. Bấm **Huỷ trả phòng** (hỏi lại) trên suất đã trả → `DELETE /api/dat-phong-ks/:hdksMa/checkout/:donVi`; nếu phòng đã có nhận xét thì `409` và FE hiện đúng câu đó.
9. Chi tiết đơn (`/hotel/dat-phong/:hdksMa`) và chi tiết ô tra cứu hiện dòng **Trả phòng** đọc từ `checkout`.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Trả sớm ngay sau khi nhận | Được phép, **không** cảnh báo, **không** hỏi thêm (`CI-15`) |
| A2 | Suất chưa nhận phòng | Không tick được; gọi API ⇒ `409` “Suất X chưa nhận phòng nên chưa trả phòng được” |
| A3 | Suất đã trả phòng | Không còn nút **Trả phòng**; gọi lại ⇒ `409` “Suất X của đơn … đã trả phòng” |
| A4 | Đơn còn suất chưa nhận | Chỉ trả được suất đã nhận; hộp thoại ghi rõ các suất còn lại chưa nhận |
| A5 | Quá giờ trả | Nhãn **Trễ trả phòng · X phút**; vẫn trả được, không phụ phí tự động (`CI-18`) |
| A6 | Trả phòng rồi khách đánh giá phòng | Huỷ trả phòng ⇒ `409` “Phòng đã được khách đánh giá…”; phải giữ nguyên trạng thái đã trả |
| A7 | Huỷ trả phòng khi chưa có đánh giá | Ba cột `cko_*` về `NULL`, suất trở lại `DANG_O`; đánh giá phòng đóng lại nếu ngày chưa qua |
| A8 | Huỷ nhận phòng của suất đã trả | `409` “Suất phòng đã trả phòng, huỷ trả phòng trước…” (`CI-19`) |
| A9 | Hai lễ tân bấm trả cùng một suất | `FOR UPDATE` trên dòng `checkin_hdks` ⇒ người sau `409` |
| A10 | Trả phòng khi đơn chưa thanh toán / đã huỷ / đã hoàn tiền | `409` với message tương ứng |
| A11 | Đơn không có `phong_da_dat` (dữ liệu trước `029`) | `409` “Đơn chưa được gán phòng vật lý, không trả phòng được” |
| A12 | Tab ẩn 60 giây | Không tự làm mới; hiện lại làm mới **một** lần (giữ như `UC-KS-CHECKIN-01`) |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/hết hạn token | `Vui lòng đăng nhập` |
| E2 | 403 | `FORBIDDEN` | Role khác `hotel` | `Bạn không có quyền thực hiện` |
| E3 | 422 | `VALIDATION_ERROR` | `suat` rỗng/quá 20/trùng `donVi`; `ghiChu` > 500; `donVi`/`tre_gio` sai | `Dữ liệu không hợp lệ` |
| E4 | 422 | `VALIDATION_ERROR` | `donVi` không thuộc đơn | `Suất phòng không thuộc đơn này` |
| E5 | 404 | `NOT_FOUND` | Mã đơn không tồn tại hoặc của khách sạn khác | `Không tìm thấy đơn` |
| E6 | 404 | `NOT_FOUND` | Huỷ trả phòng của suất chưa nhận / chưa trả | `Suất phòng chưa nhận phòng` / `Suất phòng chưa trả phòng` |
| E7 | 409 | `CONFLICT` | Đơn chưa thanh toán | `Đơn chưa thanh toán nên chưa trả phòng được` |
| E8 | 409 | `CONFLICT` | Đơn đã huỷ | `Đơn đã huỷ, không trả phòng được` |
| E9 | 409 | `CONFLICT` | Đơn đã hoàn tiền | `Đơn đã hoàn tiền, không trả phòng được` |
| E10 | 409 | `CONFLICT` | Đơn không có `phong_da_dat` | `Đơn chưa được gán phòng vật lý, không trả phòng được` |
| E11 | 409 | `CONFLICT` | Suất chưa nhận phòng | `Suất 1 chưa nhận phòng nên chưa trả phòng được` |
| E12 | 409 | `CONFLICT` | Suất đã trả phòng | `Suất 1 của đơn HD00000012 đã trả phòng` |
| E13 | 409 | `CONFLICT` | Huỷ trả phòng khi phòng đã có đánh giá | `Phòng đã được khách đánh giá nên không huỷ trả phòng được` |
| E14 | 409 | `CONFLICT` | Huỷ nhận phòng của suất đã trả | `Suất phòng đã trả phòng, huỷ trả phòng trước khi huỷ nhận phòng` |
| E15 | 500 | `INTERNAL_ERROR` | Lỗi DB (kể cả chưa chạy migration `037`) | `Đã có lỗi xảy ra, vui lòng thử lại` (chi tiết chỉ ghi log) |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Migration | `backend/db/migrations/037_checkout_hdks.sql` + `037_checkout_hdks.down.sql` (thêm 3 cột `cko_*`, CHECK, FK, index) |
| Hằng số | `backend/src/shared/constants/checkin.js` — thêm `TRANG_THAI_SUAT.DA_TRA`, `CANH_BAO_SUAT.TRE_GIO` |
| Hàm thuần | `backend/src/shared/utils/checkin.js` — `gomPhongVatLy` trả thêm `checkout`; `backend/src/shared/utils/danhGia.js` — `daTraPhong`, `daTraHetPhong`, điều kiện mới của `coTheDanhGiaPhong/DichVu/TieuChi` |
| Model | `backend/src/models/khachsan/checkinKSModel.js` — `getCheckinCuaSuat`, `updateCheckout`, `xoaCheckout`, `coDanhGiaPhongCuaSuat`; `CTE_SUAT` thêm `cko_*`, `DA_TRA`, `gio_tra`, `tre_gio`, lọc `tre_gio` |
| Service | `backend/src/services/khachsan/checkinKSService.js` — `checkout`, `huyCheckout`; `huyCheckin` chặn khi đã trả phòng |
| Validator | `backend/src/validators/khachsan/checkinKSValidator.js` — `validateCheckoutBody`, `validateLeTanQuery` thêm `tre_gio` |
| Controller | `backend/src/controllers/khachsan/checkinKSController.js` — `checkout`, `huyCheckout` |
| Route | `backend/src/routes/khachsan/datPhongKSRoutes.js` — `POST/DELETE /:hdksMa/checkout` |
| Model (sửa) | `backend/src/models/khachhang/datPhongModel.js` — `getPhongVatLy` đọc thêm `cko_luc`, `cko_ghi_chu` |
| Model (sửa) | `backend/src/models/khachhang/danhGiaModel.js` — `getTraPhong` |
| Service (sửa) | `backend/src/services/khachhang/danhGiaService.js` — mở đánh giá theo trả phòng (`DG-01`, `DG-16`) |
| Model (sửa) | `backend/src/models/khachsan/tonPhongKSModel.js` — `getDonCuaO` trả thêm `cko_*` |
| Service (sửa) | `backend/src/services/khachsan/tonPhongKSService.js` — `getChiTietO` trả `don.checkout` |
| FE Service | `frontend/src/services/khachsan/checkinService.js` — `checkout`, `huyCheckout` |
| FE Hook | `frontend/src/hooks/useLeTan.js` — **không sửa**: hook truyền nguyên object bộ lọc nên `tre_gio` đi thẳng lên API |
| FE Hàm thuần | `frontend/src/utils/leTan.js` — nhãn/màu `DA_TRA`, `TRE_GIO`, `gioTraCuaSuat` |
| FE Page | `frontend/src/pages/hotel/LeTan.jsx` — chọn suất, hộp thoại trả phòng, 2 thẻ tổng quan, 2 mục lọc |
| FE Component | `frontend/src/components/letan/BangSuatPhong.jsx` (nút + nhãn), `HopThoaiTraPhong.jsx` (mới) |
| FE sửa | `frontend/src/components/datphong/ChiTietDon.jsx`, `frontend/src/components/hotel/tracuuphong/PanelChiTietO.jsx` (dòng trả phòng) |
| Test | `backend/src/shared/utils/checkin.test.js`, `backend/src/shared/utils/danhGia.test.js`, `backend/src/validators/khachsan/checkinKSValidator.test.js` |

## §10. Tiêu chí nghiệm thu

- [ ] Sau migration `037`, `checkin_hdks` có `cko_luc timestamp`, `cko_ghi_chu text`, `cko_ks_ma varchar(10)`, CHECK `cko_luc >= cki_luc`, FK `khachsan` SET NULL, index `idx_checkin_hdks_cko_ks_ma`.
- [ ] Given suất đã nhận phòng, When `POST` trả phòng, Then dòng `checkin_hdks` có `cko_luc` = giờ server, `cko_ks_ma` = khách sạn trong token; dòng suất có `trang_thai = DA_TRA`, `checkout.luc` khớp.
- [ ] Given trả phòng sớm 2 giờ sau nhận, Then **không** lỗi, không cảnh báo, `phong_ton_ngay` và tra cứu ô **không** đổi.
- [ ] Given suất chưa nhận phòng, Then `409` (E11); không ghi cột nào.
- [ ] Given đã trả phòng, When `POST` lại cùng `donVi`, Then `409` (E12).
- [ ] Given request chọn 2 suất mà suất thứ 2 đã trả, Then `409` và **không** suất nào bị ghi (rollback).
- [ ] Given đơn 2 suất, trả 1 suất, When khách `GET ./danh-gia`, Then phòng của suất đã trả `co_the_danh_gia = true`, phòng còn lại `false`, dịch vụ + vệ sinh + phục vụ `false`.
- [ ] Given trả **cả** 2 suất, When khách `GET ./danh-gia`, Then cả 4 nhóm `co_the_danh_gia = true` trong **cùng ngày**.
- [ ] Given khách đã đánh giá phòng vừa trả, When lễ tân huỷ trả phòng, Then `409` (E13); chưa đánh giá thì `cko_*` về `NULL`, suất về `DANG_O`.
- [ ] Given suất đã trả, When huỷ nhận phòng, Then `409` E14 (không xoá dòng).
- [ ] Given suất `DANG_O` quá `gio_tra` 12 phút, Then dòng có `tre_gio = 12`, `canh_bao` chứa `TRE_GIO`, `meta.tong_quan.tre_gio >= 1`; `?tre_gio=1` chỉ trả các dòng đó.
- [ ] Given suất `QUA_GIO` (no-show) quá `gio_tra`, Then **không** bị tính `TRE_GIO`.
- [ ] Given khung qua đêm 22:00–06:00 ngày 18, Then `gio_tra` = 19/12 06:00.
- [ ] Given API khách `GET /api/auth/customer/orders/:hdksMa`, Then payload **không** có `phongVatLy` và không có `checkout`.
- [ ] Given đơn có 2 suất đều đã nhận, When trả **suất thứ nhất**, Then đơn **chưa** có `TTD03`; When trả **suất thứ hai**, Then `chitiettrangthai_hdks` có mốc `TTD03` ghi chú bắt đầu `Hệ thống:` (`DH-03`).
- [ ] Given đơn đang ở `TTD03` và ngày dùng **chưa** qua, When huỷ trả phòng, Then mốc `TTD03` do hệ thống bị xoá, đơn về trạng thái trước đó (`DH-05`).
- [ ] Màn `/hotel/le-tan` dùng được 320→3440px, không cuộn ngang; hộp thoại trả phòng nổi giữa vùng nội dung, cao theo nội dung, trần 80% vùng nội dung.
- [ ] `npm test` (backend) và `npm run build` (frontend) qua; eslint các file FE đã sửa exit 0.

## §11. Chênh lệch với code hiện tại

- `checkin_hdks` chưa có cột trả phòng; cần migration `037` (AI chỉ đưa file, không tự chạy DDL).
- Điều kiện đánh giá hiện chỉ có “ngày dùng đã qua”; phải thêm nhánh “đã trả phòng” (`DG-01`, `DG-16`) ở cả `shared/utils/danhGia.js` và `danhGiaService`.
- Chưa có endpoint trả phòng; `DELETE .../checkin/:donVi` hiện xoá thẳng dòng nên phải chặn khi suất đã trả.
- Chưa có cảnh báo `TRE_GIO`/trạng thái `DA_TRA` trong danh sách lễ tân.

## §12. Câu hỏi mở

- Không có. Đã chốt 18/12/2026: trả phòng theo **suất**; lưu bằng 3 cột trên `checkin_hdks`; trả sớm luôn được, không nhả tồn; đánh giá mở ngay sau khi trả (dịch vụ/vệ sinh/phục vụ khi cả đơn đã trả); trễ giờ chỉ cảnh báo; huỷ trả phòng được khi phòng chưa có đánh giá; không đổi payload khách.
- Bổ sung 20/12/2026 (`DH-01..DH-06`): trả **đủ** suất ⇒ ghi `TTD03 Hoàn thành`; huỷ trả phòng ⇒ gỡ mốc do hệ thống ghi. Đây là **ngoại lệ duy nhất** của `CI-12`/`CI-17` (trước đây cấm thêm trạng thái đơn); `hoadonkhachsan.hdks_trangthai_tt` vẫn **không** đổi, trạng thái suất (`DA_TRA`) vẫn suy ra như cũ.
- Đã chạy `037` trên DB dev 18/12/2026 (xác minh: 3 cột `cko_*`, CHECK `cko_luc >= cki_luc`, FK `cko_ks_ma`, index `idx_checkin_hdks_cko_ks_ma`); môi trường khác chạy khi triển khai.
