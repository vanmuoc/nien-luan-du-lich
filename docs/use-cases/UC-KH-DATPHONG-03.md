# UC-KH-DATPHONG-03 — Đặt phòng + dịch vụ trong cùng một đơn (trừ tồn theo ngày)

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-DATPHONG-03` |
| Actor | `khachhang` (role `customer`) |
| API | `POST /api/auth/customer/orders`; `GET /api/cong-khai/phong/:phongMa` (thêm `mucGia[].con_lai`); sau khi tạo đơn: `POST /api/auth/customer/orders/:hdksMa/payment` (mã QR) + `POST /api/auth/customer/orders/:hdksMa/cancel` (huỷ giữ chỗ — chi tiết ở `UC-KH-THANHTOAN-01`) |
| Màn hình | `/phong/:phongMa` — nút **Đặt phòng** ở dòng tạm tính + popup xác nhận; tạo đơn xong popup đổi ngay sang **mã QR thanh toán** |
| Quy tắc liên quan | `GIA-01..08`, `PERF-07`, `BE-SV-04`, `BE-MD-01`, `BE-GEN-04`, `BE-SQL-04`, `FE-RSP-01..18`, `FE-PAG-01..14`, `E2E-01..07`, `DB-RO-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách đang đăng nhập chọn các ô (ngày + khung giờ) và số suất dịch vụ theo ngày rồi bấm **Đặt phòng** — hệ thống ghi **một đơn** gồm cả phòng và dịch vụ, trừ tồn đúng (phòng, khung giờ, ngày) và (dịch vụ, ngày) trong **cùng một transaction**.

Đơn vừa tạo **chưa** phải đơn hoàn tất: popup hiện ngay mã VietQR của đơn đó và chỉ chuyển sang **Đặt phòng thành công** khi webhook SePay xác nhận đã nhận đủ tiền (chốt 16/12/2026, chi tiết `UC-KH-THANHTOAN-01`).

## §2. Tiền điều kiện

- Phòng đang công khai (`WHERE_PHONG_CONG_KHAI` + `TTDP03`) và có dòng giá `MẶC ĐỊNH` phủ ngày được chọn.
- Khách **đã đăng nhập** (`verifyToken` + `requireRole('customer')`) — chốt 16/12/2026: khách vãng lai phải tạo tài khoản mới đặt được.
- Bảng `phong_ton_ngay`, `dichvutonngay`, `hoadonkhachsan`, `chitiethd_phong`, `chitiethd_dvks`, `chitiettrangthai_hdks` đã có (migration `013_dat_phong.sql`).

## §3. Hậu điều kiện

- `hoadonkhachsan` có 1 dòng `HD########` (`kh_ma`, snapshot tên/SĐT/email, `hdks_tongtienphong`, `hdks_tongtiendichvu`, `hdks_tongtienthanhtoan`, `pttt_ma = NULL`).
- `hoadonkhachsan.hdks_trangthai_tt` giữ mặc định `CHUA_THANH_TOAN`, `hdks_hanthanhtoan = now() + 15 phút` — đơn chỉ được coi là **đặt xong** khi `hdks_trangthai_tt = 'DA_THANH_TOAN'`; quá hạn ⇒ tự huỷ `TTD02` + hoàn tồn (`UC-KH-THANHTOAN-01`).
- `chitiethd_phong`: mỗi (ngày, khung giờ) 1 dòng, `cthd_phong_dongia` = giá khách trả, `cthd_phong_giathue` = giá khách sạn nhận.
- `chitiethd_dvks`: mỗi (dịch vụ, ngày) 1 dòng.
- `phong_ton_ngay.ptn_daban` tăng đúng số phòng; `dichvutonngay.dvtn_conlai` giảm đúng số suất (chỉ khi trần > 0).
- `chitiettrangthai_hdks` có 1 dòng `TTD01 = Đã đặt`.

## §4. Dữ liệu vào

`POST /api/auth/customer/orders`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phong_ma` | string | có | 1..10 ký tự, `[A-Za-z0-9_]`, phòng công khai |
| `phong[]` | array | có | 1..30 phần tử; mỗi phần tử `{ ngay: YYYY-MM-DD, kg_ma, soLuong? 1..10 }` |
| `phong[].ngay` | date | có | `>= hôm nay`, `<= hôm nay + 60` |
| `dichVu[]` | array | không | 0..100 phần tử; `{ dvks_ma, ngay, soLuong: 1..99 }`, dịch vụ phải thuộc khu của phòng |
| `tenKhach` | string | có | 2..50 ký tự |
| `sdt` | string | có | 9..14 ký tự `[0-9+\-]` |
| `email` | string | không | đúng định dạng, ≤ 100 ký tự |
| `ghiChu` | string | không | ≤ 500 ký tự |

Không nhận giá từ client: mọi đơn giá lấy từ CSDL (`gia_phong.gp_giathue`, `gia_dich_vu.gdv_gia`) rồi đi qua `giaKhachTra` (`GIA-01..08`).

## §5. Dữ liệu ra

`201` — cùng cấu trúc `GET /api/auth/customer/orders/:hdksMa`:

```json
{
  "data": {
    "hdks_ma": "HD00000001",
    "hdks_thoidiemlaphd": "2026-12-16T09:12:00.000Z",
    "ks_ma": "KS00000002",
    "ks_ten": "Khách Sạn Châu Á",
    "hdks_tenkhach": "Nguyễn Văn A",
    "hdks_sdt": "0912345678",
    "hdks_email": "a@example.com",
    "hdks_ghichu": "Đến muộn",
    "tong_tien_phong": 1598000,
    "tong_tien_dichvu": 200000,
    "tong_tien_thanhtoan": 1798000,
    "ttd_ma": "TTD01",
    "ttd_ten": "Đã đặt",
    "phong": [{ "phong_ma": "P0000140", "kg_ma": "KG03", "kg_ten": "Qua đêm", "ngay": "2026-12-20", "so_luong": 1, "dongia": 1598000, "thanh_tien": 1598000 }],
    "dichVu": [{ "dvks_ma": "DVS0000002", "dvks_ten": "Buffet sáng", "ngay": "2026-12-20", "so_luong": 2, "dongia": 100000, "thanh_tien": 200000 }],
    "lichSuTrangThai": [{ "ttd_ma": "TTD01", "ttd_ten": "Đã đặt", "thoidiem": "...", "ghi_chu": "Khách đặt trực tuyến" }]
  },
  "message": "Đã giữ phòng, chờ thanh toán"
}
```

API của **khách** chỉ trả `dongia` (giá khách trả) và **không** trả `giathue` (giá khách sạn
nhận) lẫn `phong_ten`/`phong_so`, để không lộ phí sàn qua tab Network (chốt 16/12/2026).
`giathue` chỉ có trong `GET /api/dat-phong-ks/:hdksMa` của khách sạn (UC-KS-DONHANG-01).
Dữ liệu vẫn ghi đủ hai giá xuống `chitiethd_phong`/`chitiethd_dvks` — chỉ ẩn ở lớp trả ra.

`GET /api/cong-khai/phong/:phongMa` giữ nguyên shape cũ, **thêm** `lichGia[].mucGia[].con_lai` (`null` = chưa có giá; `0` = hết chỗ).

## §6. Luồng chính

1. FE gửi đơn; validator chuẩn hoá, chặn trùng cặp (ngày, khung giờ) và (dịch vụ, ngày).
2. Service mở transaction, đọc lại phòng công khai + dòng giá phủ khoảng ngày + dịch vụ của khu (1 lượt).
3. Mỗi dòng phòng: trần = `gia_phong.so_luong` của dòng giá phủ ngày (`NULL` ⇒ 1); `dongia = giaKhachTra(gp_giathue, phí ngành)`, `giathue = gp_giathue`.
4. Trừ tồn phòng bằng UPSERT có điều kiện; 0 dòng trả về ⇒ `409` hết chỗ, rollback cả đơn.
5. Mỗi dòng dịch vụ: trần = `dichvuks.dvks_soluotphucphutoidatrongngay`; trần `0` ⇒ **không giới hạn, không ghi tồn**; ngược lại trừ `dichvutonngay` như trên.
6. Sinh `hdks_ma` bằng `nextCodeWithLock(client, 'HD', 'hoadonkhachsan', 'hdks_ma', 8)`.
7. Ghi hoá đơn → chi tiết phòng → chi tiết dịch vụ → `TTD01`; COMMIT.
8. Đọc lại đơn trong cùng client đã commit và trả `201`.
9. FE nhận `201` ⇒ **mở ngay hộp thoại QR** của đơn vừa tạo (`ThanhToanQR`), hỏi trạng thái tiền mỗi 5 giây; chỉ khi webhook xác nhận tiền về mới hiện **Đặt phòng thành công** + nút “Xem đơn vừa đặt”.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Chưa đăng nhập | Chưa gọi API; popup chỉ mời **Đăng nhập** / **Tạo tài khoản**, kèm `state.from` là trang phòng đang xem để đăng nhập xong quay lại đúng phòng |
| A2 | Không chọn dịch vụ | Vẫn đặt được, `hdks_tongtiendichvu = 0`, không có dòng `chitiethd_dvks` |
| A3 | `con_lai = 0` trên bảng giá | Ô giá khoá ở FE, không chọn được; nếu vẫn gửi lên thì `409` |
| A4 | Khách đóng hộp thoại QR khi chưa chuyển khoản | FE gọi `POST /api/auth/customer/orders/:hdksMa/cancel` ⇒ BE hoàn tồn phòng/dịch vụ, giao dịch treo ⇒ `HUY`, đơn `TTD02`; trang tải lại lịch giá để ô vừa giữ hiện lại |
| A5 | Khách để nguyên mà không chuyển khoản | Quá 15 phút, lần đọc đơn kế tiếp tự huỷ + hoàn tồn (`TTD02`, giao dịch `HET_HAN`) — `UC-KH-THANHTOAN-01` |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | Thiếu/sai trường, trùng cặp ngày+khung giờ | "Dữ liệu không hợp lệ" |
| E2 | 404 | `NOT_FOUND` | Phòng không công khai/không tồn tại | "Không tìm thấy phòng" |
| E3 | 422 | `VALIDATION_ERROR` | Ngày/khung giờ chưa có giá | "Ngày 20/12 khung giờ Qua đêm chưa có giá" |
| E4 | 422 | `VALIDATION_ERROR` | Dịch vụ không thuộc khu của phòng | "Dịch vụ không thuộc khu của phòng" |
| E5 | 409 | `CONFLICT` | Hết phòng hoặc hết suất dịch vụ | "Khung giờ này đã hết phòng" / "Dịch vụ ngày 20/12 đã hết suất" |
| E6 | 401 | `UNAUTHORIZED` | Thiếu/hết hạn token | "Vui lòng đăng nhập" |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachhang/authRoutes.js` — `POST /customer/orders` |
| Controller | `backend/src/controllers/khachhang/datPhongController.js` — `taoDon` |
| Service | `backend/src/services/khachhang/datPhongService.js` — `taoDon` |
| Model | `backend/src/models/khachhang/datPhongModel.js` |
| Validator | `backend/src/validators/khachhang/datPhongValidator.js` — `validateTaoDon` |
| Frontend | `ChiTietPhong.jsx` → `KhoiDatPhong.jsx` (nút) → `FormDatPhong.jsx` (popup) → `ThanhToanQR.jsx` (QR ngay sau khi tạo đơn) → `services/khachhang/datPhongService.js` + `services/khachhang/thanhToanService.js`; `pages/khachhang/Login.jsx` + `Register.jsx` đọc `state.from` |

## §10. Tiêu chí nghiệm thu

- [ ] Chọn 2 ô phòng + 2 suất dịch vụ ⇒ tạo 1 đơn, `phong` 2 dòng, `dichVu` 1 dòng (số lượng 2).
- [ ] `phong_ton_ngay` tăng đúng số phòng; đặt lại quá trần ⇒ `409`, **không** có hoá đơn mới.
- [ ] Dịch vụ trần `0` ⇒ không có dòng `dichvutonngay`, khách vẫn đặt được.
- [ ] Giá trên đơn = giá khách trả (`giaKhachTra`); `cthd_*_giathue` ghi giá gốc nhưng **không** trả ra API của khách.
- [ ] Ô giá đã hết chỗ hiện "Hết" và **không bấm được**.
- [ ] Chưa đăng nhập ⇒ bấm Đặt phòng ra trang đăng nhập, đăng nhập xong quay lại đúng phòng.
- [ ] Tạo đơn xong, popup hiện **ngay** mã QR của đơn vừa tạo — khách không phải vào “Tài khoản của tôi” rồi bấm **Thanh toán QR**.
- [ ] Chưa chuyển khoản thì **chưa** hiện “Đặt phòng thành công”; đóng hộp thoại ⇒ đơn `TTD02`, tồn phòng/dịch vụ hoàn lại, ô giá chọn lại được.
- [ ] Webhook xác nhận đủ tiền ⇒ popup đổi sang **Đặt phòng thành công** + nút “Xem đơn vừa đặt”; đơn ở `DA_THANH_TOAN`.

## §11. Chênh lệch với code hiện tại

- `POST /api/auth/customer/orders` là endpoint mới; trước đây chưa có đơn đặt phòng nào.
- Popup trước đây báo **“Đơn … đã được ghi nhận”** ngay khi tạo đơn; nay đổi thành **mở QR ngay** và chỉ báo **Đặt phòng thành công** khi tiền về (chốt 16/12/2026). `message` của API đổi thành `Đã giữ phòng, chờ thanh toán` cho khớp nghĩa; shape `data` không đổi.
- `cross-check` tồn: trần phòng tính **trước** transaction nên nếu khách sạn đổi `so_luong` đúng lúc đặt thì có thể lệch 1 nhịp; chấp nhận (chặn bán âm vẫn đúng ở tầng UPSERT).

## §12. Câu hỏi mở

- Không có.
