# UC-KH-DATPHONG-03 — Đặt phòng + dịch vụ trong cùng một đơn (trừ tồn theo ngày)

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-DATPHONG-03` |
| Actor | `khachhang` (role `customer`) |
| API | `POST /api/auth/customer/orders`; `GET /api/cong-khai/phong/:phongMa` (thêm `mucGia[].con_lai`); sau khi tạo đơn: `POST /api/auth/customer/orders/:hdksMa/payment` (mã QR) + `POST /api/auth/customer/orders/:hdksMa/cancel` (huỷ giữ chỗ — chi tiết ở `UC-KH-THANHTOAN-01`) |
| Màn hình | `/phong/:phongMa` - nút **Đặt phòng** ở dòng tạm tính + popup xác nhận; bấm gửi ⇒ cửa sổ **Xác nhận khung giờ** (§6.1) ⇒ bấm xác nhận mới tạo đơn và đổi ngay sang **mã QR thanh toán** |
| Quy tắc liên quan | `GIA-01..08`, `TT-01..TT-14` (§7.21), `PERF-07`, `BE-SV-04`, `BE-MD-01`, `BE-GEN-04`, `BE-SQL-04`, `FE-RSP-01..18`, `FE-PAG-01..14`, `E2E-01..07`, `DB-RO-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách đang đăng nhập chọn các ô (ngày + khung giờ) và số suất dịch vụ theo ngày rồi bấm **Đặt phòng** — hệ thống ghi **một đơn** gồm cả phòng và dịch vụ, trừ tồn đúng (phòng, khung giờ, ngày) và (dịch vụ, ngày) trong **cùng một transaction**.

Đơn vừa tạo **chưa** phải đơn hoàn tất: popup hiện ngay mã VietQR của đơn đó và chỉ chuyển sang **Đặt phòng thành công** khi webhook SePay xác nhận đã nhận đủ tiền (chốt 16/12/2026, chi tiết `UC-KH-THANHTOAN-01`).

Chốt 18/12/2026: đơn vừa tạo là **đơn tạm** giữ phòng **2 phút**. Đóng popup khi chưa trả tiền hoặc để hết 2 phút ⇒ **không có đơn nào được lưu** (xoá cứng, hoàn tồn) và đơn tạm **không** xuất hiện ở bất kỳ danh sách đơn nào (`TT-03..TT-05`).

## §2. Tiền điều kiện

- Phòng đang công khai (`WHERE_PHONG_CONG_KHAI` + `TTDP03`, **không** đang vô hiệu — `VH-03`) và có dòng giá `MẶC ĐỊNH` phủ ngày được chọn.
- Khách **đã đăng nhập** (`verifyToken` + `requireRole('customer')`) — chốt 16/12/2026: khách vãng lai phải tạo tài khoản mới đặt được.
- Bảng `phong_ton_ngay`, `dichvutonngay`, `hoadonkhachsan`, `chitiethd_phong`, `chitiethd_dvks`, `chitiettrangthai_hdks` đã có (migration `013_dat_phong.sql`).

## §3. Hậu điều kiện

- `hoadonkhachsan` có 1 dòng `HD########` (`kh_ma`, snapshot tên/SĐT/email, `hdks_tongtienphong`, `hdks_tongtiendichvu`, `hdks_tongtienthanhtoan`, `pttt_ma = NULL`).
- `hoadonkhachsan.hdks_trangthai_tt` giữ mặc định `CHUA_THANH_TOAN`, `hdks_hanthanhtoan = now() + 2 phút` — đơn chỉ được coi là **đặt xong** khi `hdks_trangthai_tt = 'DA_THANH_TOAN'`; đóng popup hoặc quá hạn ⇒ **xoá cứng** đơn tạm + hoàn tồn (`TT-04`, `TT-05`, `UC-KH-THANHTOAN-01`).
- `chitiethd_phong`: mỗi (ngày, khung giờ) 1 dòng, `cthd_phong_dongia` = giá khách trả, `cthd_phong_giathue` = giá khách sạn nhận.
- `chitiethd_dvks`: mỗi (dịch vụ, ngày) 1 dòng.
- `phong_ton_ngay.ptn_daban` tăng đúng số phòng; `dichvutonngay.dvtn_conlai` giảm đúng số suất (chỉ khi trần > 0).
- `chitiettrangthai_hdks` có 1 dòng `TTD01 = Đã đặt`.

## §4. Dữ liệu vào

`POST /api/auth/customer/orders`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phong_ma` | string | có | 1..10 ký tự, `[A-Za-z0-9_]`, phòng công khai |
| `phong[]` | array | có | 1..30 phần tử; mỗi phần tử `{ ngay: YYYY-MM-DD, kg_ma, soLuong? 1..1000 }` |
| `phong[].ngay` | date | có | `>= hôm nay`, `<= hôm nay + 60` |
| `dichVu[]` | array | không | 0..100 phần tử; `{ dvks_ma, ngay, soLuong: 1..99 }`, dịch vụ phải thuộc khu của phòng và `ngay` phải **có khung giờ phòng trong đơn** (L5) |
| `tenKhach` | string | có | 2..50 ký tự |
| `sdt` | string | có | 9..14 ký tự `[0-9+\-]` |
| `email` | string | không | đúng định dạng, ≤ 100 ký tự |
| `ghiChu` | string | không | ≤ 500 ký tự |

Không nhận giá từ client: mọi đơn giá lấy từ CSDL (`gia_phong.gp_giathue`, `gia_dich_vu.gdv_gia`) rồi đi qua `giaKhachTra` (`GIA-01..08`).

Cảnh báo khung giờ (§6.1) tính hoàn toàn ở FE, **không** gửi lên server và **không** đổi hợp đồng
của endpoint này (`DP-01..DP-06`).

**Trần bán** (chốt 17/12/2026; siết 20/12/2026 — `VH-05`, `VH-09`): `soLuong` của một dòng phòng bị kẹp bởi
`tranBanThucTe(trần khai, số phòng mở bán, tổng số phòng vật lý)` (`shared/utils/tonPhong.js`) — không
phải trần kỹ thuật `1000` ở validator. `số phòng mở bán` = số phòng vật lý **không** vô hiệu ở **đúng
(khung giờ, ngày)** của dòng; `tổng số phòng vật lý` chỉ dùng để phát hiện `LOI_CAU_HINH`. Khai báo bảng
giá vượt số phòng vật lý **không còn** làm đơn `409` cấu hình (`TON-05`): khách chỉ thấy/chọn được tới
số phòng **đang mở bán**. Vô hiệu **phòng đại diện ở mọi khung giờ** ⇒ đơn trả `404` “Không tìm thấy
phòng” (phòng rời khỏi `WHERE_PHONG_CONG_KHAI`); vô hiệu **một khung giờ** ⇒ chỉ dòng phòng của khung
giờ đó bị loại/`409` như hết phòng, khung giờ khác vẫn đặt được (`VH-11`, `VH-12`); vô hiệu **phòng vật
lý** ⇒ trần của đúng khung giờ giảm 1 và bước gán phòng không chọn phòng đó (`VH-02`, `VH-03`).

**Ngày dịch vụ** (L5, chốt 17/12/2026; siết lại 18/12/2026): mỗi dòng `dichVu[]` phải có `ngay`
nằm trong tập ngày khách **đã chọn khung giờ phòng** — **đúng ngày**, không xét giờ trong ngày và
**không** mở thêm ngày trả phòng cho khung qua đêm (bỏ nhánh `D+1`). Vi phạm ⇒ `422` (`E7`), kiểm
**trước** khi trừ tồn (`shared/utils/ngayDichVu.js`).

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
    "phong": [{ "phong_ma": "P0000140", "phong_ten": "Deluxe Hướng Biển", "cong_khai": true, "kg_ma": "KG03", "kg_ten": "Qua đêm", "ngay": "2026-12-20", "so_luong": 1, "dongia": 1598000, "thanh_tien": 1598000 }],
    "dichVu": [{ "dvks_ma": "DVS0000002", "dvks_ten": "Buffet sáng", "ngay": "2026-12-20", "so_luong": 2, "dongia": 100000, "thanh_tien": 200000 }],
    "lichSuTrangThai": [{ "ttd_ma": "TTD01", "ttd_ten": "Đã đặt", "thoidiem": "...", "ghi_chu": "Khách đặt trực tuyến" }]
  },
  "message": "Đã giữ phòng, chờ thanh toán"
}
```

API của **khách** chỉ trả `dongia` (giá khách trả) và **không** trả `giathue` (giá khách sạn
nhận), để không lộ phí sàn qua tab Network (chốt 16/12/2026). Bổ sung 20/12/2026: **có** trả
`phong_ten` (tên hạng phòng) và `cong_khai` để khách thấy mình đã đặt phòng nào và bấm mở
`/phong/:phongMa` ở tab mới (`DH-01`, `DH-02`); vẫn **không** trả `phong_so` (số phòng vật lý),
phòng vật lý, giờ nhận/trả thực tế hay khách lưu trú (`CI-12`).
`giathue` chỉ có trong `GET /api/dat-phong-ks/:hdksMa` của khách sạn (UC-KS-DONHANG-01).
Dữ liệu vẫn ghi đủ hai giá xuống `chitiethd_phong`/`chitiethd_dvks` — chỉ ẩn ở lớp trả ra.

`GET /api/cong-khai/phong/:phongMa` giữ nguyên shape cũ, **thêm** `lichGia[].mucGia[].con_lai`
(`null` = chưa có giá; `0` = hết chỗ). `con_lai = max(tranBanThucTe(trần khai, số phòng mở bán, tổng
số phòng vật lý) − ptn_daban, 0)` — cùng công thức BE dùng lúc tạo đơn, nên số khách thấy không lệch số
bán được (`VH-05`).
FE còn đọc `khungGio[].kg_checkin/kg_checkout` (đã có sẵn) để biết khung nào **qua đêm** và hiện
ghi chú “đơn qua đêm chỉ mua được dịch vụ của ngày nhận phòng” (chốt 18/12/2026).

## §6. Luồng chính

1. Khách bấm **Đặt phòng** trong form ⇒ FE kiểm lựa chọn (`conOHet`, có ít nhất một ô) rồi mở
   cửa sổ **Xác nhận khung giờ** (§6.1). **Chưa** gọi API, **chưa** giữ tồn.
2. Khách bấm **Xác nhận & thanh toán** trong cửa sổ ⇒ FE gửi đơn; validator chuẩn hoá, chặn
   trùng cặp (ngày, khung giờ) và (dịch vụ, ngày).
3. Service mở transaction, đọc lại phòng công khai + dòng giá phủ khoảng ngày + dịch vụ của khu (1 lượt).
4. Service đọc **số phòng vật lý đang mở bán của nhóm theo từng cặp (khung giờ, ngày)** của đơn (1
   lượt, dùng chung cho kẹp trần và gán phòng — `VH-02`, `VH-09`: phòng/cả nhóm đang vô hiệu ở khung
   giờ nào không được gán và không tính vào trần của khung giờ đó)
   rồi kiểm **ngày dịch vụ** có khung giờ phòng (L5): sai ⇒ `422` **trước khi** trừ bất kỳ tồn nào.
5. Mỗi dòng phòng: trần = `tranBanThucTe(gia_phong.so_luong, số phòng mở bán)` (`NULL` ⇒ 1);
   `dongia = giaKhachTra(gp_giathue, phí ngành)`, `giathue = gp_giathue`. Nhóm không còn phòng vật lý
   nào bán được ⇒ `409` kèm lời nhắc mở lại phòng đang vô hiệu hoặc thêm phòng con.
6. Trừ tồn phòng bằng UPSERT có điều kiện; 0 dòng trả về ⇒ `409` hết chỗ, rollback cả đơn.
7. Mỗi dòng dịch vụ: trần = `dichvuks.dvks_soluotphucphutoidatrongngay`; trần `0` ⇒ **không giới hạn, không ghi tồn**; ngược lại trừ `dichvutonngay` như trên.
8. Sinh `hdks_ma` bằng `nextCodeWithLock(client, 'HD', 'hoadonkhachsan', 'hdks_ma', 8)`.
9. Ghi hoá đơn → chi tiết phòng → chi tiết dịch vụ → `TTD01`; COMMIT.
10. Đọc lại đơn trong cùng client đã commit và trả `201`.
11. FE nhận `201` ⇒ **mở ngay hộp thoại QR** của đơn vừa tạo (`ThanhToanQR`), hỏi trạng thái tiền mỗi 5 giây; chỉ khi webhook xác nhận tiền về mới hiện **Đặt phòng thành công** + nút “Xem đơn vừa đặt”. Đếm ngược **2 phút**; hết giờ thì hộp thoại tự đóng và huỷ giữ chỗ.
12. Lỗi khi tạo đơn (`409`/`422`/mất mạng) ⇒ đóng cửa sổ xác nhận và hiện lỗi **trong form** như
    trước; dữ liệu đã nhập còn nguyên để gửi lại.

### §6.1. Cửa sổ xác nhận khung giờ (`DP-01..DP-06`)

Cửa sổ đứng **giữa form liên hệ và lần gọi `POST /api/auth/customer/orders`**: chưa tạo đơn,
chưa giữ tồn. Đóng cửa sổ (`Esc`, bấm nền, nút **Quay lại chọn giờ**) ⇒ về form, dữ liệu đã
nhập còn nguyên.

- Mốc so sánh: **giờ nhận phòng** (`khung_gio.kg_checkin`) của khung **sớm nhất** trong đơn
  (ngày tăng dần, cùng ngày thì theo giờ nhận phòng). Đồng hồ **máy khách**, đọc tại lúc bấm nút.
- Chưa tới giờ: “Khung giờ … sẽ bắt đầu sau **X**”; đã qua giờ nhận phòng: “đã qua giờ nhận
  phòng **X**”. Khung **qua đêm** (18:00–06:00) vẫn tính theo giờ nhận phòng và dùng câu “đã qua
  giờ nhận phòng”, **không** nói “khung giờ đã kết thúc”.
- Chỉ **cảnh báo**: nút **Xác nhận & thanh toán** luôn tạo đơn như cũ; BE vẫn chỉ chặn ngày quá
  khứ/quá 60 ngày, **không** thêm kiểm giờ (`DP-02`).
- Đơn nhiều khung giờ: cửa sổ nói về khung sớm nhất, thêm dòng “Và N khung giờ khác trong đơn.”
- Khối phòng của cửa sổ ghi **số khung giờ · số phòng** (`soKhungGio`, `soPhong`) để khách thấy
  đang đặt nhiều phòng trong cùng khung giờ (chốt 17/12/2026).
- `kg_checkin` hỏng ⇒ không hiện câu đếm ngược, vẫn cho đặt.
- Ngày của khung sớm nhất **< hôm nay** (trang mở từ hôm trước) ⇒ chỉ còn nút **Quay lại chọn
  giờ**, không gửi đơn (BE cũng trả `422 Ngày không được trước hôm nay`).
- Hàm thuần: `frontend/src/components/khachhang/phongLichGia.js` → `khungGioSomNhat()`,
  `moTaKhoangThoiGian()`; giao diện: `frontend/src/components/datphong/XacNhanKhungGio.jsx`
  (chỉ nhận props — `FE-CP-01`).
- Định dạng thời lượng: `≥ 1 ngày` → “X ngày Y giờ”; `≥ 1 giờ` → “X giờ Y phút”; `< 1 giờ` →
  “X phút”; `< 1 phút` → “dưới 1 phút”.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Chưa đăng nhập | Chưa gọi API; popup chỉ mời **Đăng nhập** / **Tạo tài khoản**, kèm `state.from` là trang phòng đang xem để đăng nhập xong quay lại đúng phòng |
| A2 | Không chọn dịch vụ | Vẫn đặt được, `hdks_tongtiendichvu = 0`, không có dòng `chitiethd_dvks` |
| A3 | `con_lai = 0` trên bảng giá | Ô giá khoá ở FE, không chọn được; nếu vẫn gửi lên thì `409` |
| A4 | Khách đóng hộp thoại QR khi chưa chuyển khoản | FE gọi `POST /api/auth/customer/orders/:hdksMa/cancel` ⇒ BE hoàn tồn phòng/dịch vụ, xoá dòng gán phòng và **xoá cứng đơn tạm**, sổ thanh toán `DA_HUY`; trang tải lại lịch giá để ô vừa giữ hiện lại **ngay** |
| A5 | Khách để nguyên mà không chuyển khoản | Quá **2 phút**, hộp thoại tự đóng và gọi `cancel` (BE cũng tự dọn ở lần đọc kế tiếp) ⇒ **không còn đơn**, tồn phòng hoàn lại (`TT-05`) |
| A6 | Khách chọn nhiều phòng trong một ô | Dòng phòng gửi `soLuong = N` (mặc định 1), tối đa `con_lai` của ô; tiền phòng = đơn giá × N; `phong_ton_ngay` tăng N |
| A7 | Khách bỏ hết khung giờ phòng của một ngày nhưng còn suất dịch vụ ngày đó | Dòng dịch vụ **vẫn còn** (không tự xoá), FE cảnh báo trong khối dịch vụ và chặn ở bước gửi; vẫn gửi lên thì `422` (`E7`) |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | Thiếu/sai trường, trùng cặp ngày+khung giờ | "Dữ liệu không hợp lệ" |
| E2 | 404 | `NOT_FOUND` | Phòng không công khai/không tồn tại/**đang vô hiệu** (`VH-03`) | "Không tìm thấy phòng" |
| E3 | 422 | `VALIDATION_ERROR` | Ngày/khung giờ chưa có giá | "Ngày 20/12 khung giờ Qua đêm chưa có giá" |
| E4 | 422 | `VALIDATION_ERROR` | Dịch vụ không thuộc khu của phòng | "Dịch vụ không thuộc khu của phòng" |
| E5 | 409 | `CONFLICT` | Hết phòng hoặc hết suất dịch vụ | "Khung giờ này đã hết phòng" / "Dịch vụ ngày 20/12 đã hết suất" |
| E6 | 401 | `UNAUTHORIZED` | Thiếu/hết hạn token | "Vui lòng đăng nhập" |
| E7 | 422 | `VALIDATION_ERROR` | Dịch vụ có `ngay` không thuộc **đúng ngày** đã chọn khung giờ phòng (khung qua đêm cũng không mở ngày trả phòng) | "Ngày 20/12 chưa có khung giờ phòng — chọn khung giờ phòng ngày này trước hoặc bỏ dịch vụ" |

Cửa sổ xác nhận khung giờ **không** có mã lỗi riêng: lỗi phát sinh khi tạo đơn dùng đúng bảng
trên, cửa sổ đóng lại và message hiện trong form (§6 bước 11).

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachhang/authRoutes.js` — `POST /customer/orders` |
| Controller | `backend/src/controllers/khachhang/datPhongController.js` — `taoDon` |
| Service | `backend/src/services/khachhang/datPhongService.js` — `taoDon` |
| Model | `backend/src/models/khachhang/datPhongModel.js` |
| Validator | `backend/src/validators/khachhang/datPhongValidator.js` — `validateTaoDon` |
| Frontend | `ChiTietPhong.jsx` → `KhoiDatPhong.jsx` (nút) → `ChonSoLuongPhong.jsx` (khối “Khung giờ đã chọn”: chọn số phòng) → `FormDatPhong.jsx` (popup) → `XacNhanKhungGio.jsx` (cửa sổ xác nhận khung giờ; hàm thuần `khungGioSomNhat`, `moTaKhoangThoiGian` ở `khachhang/phongLichGia.js`) → `ThanhToanQR.jsx` (QR ngay sau khi tạo đơn) → `services/khachhang/datPhongService.js` + `services/khachhang/thanhToanService.js`; `pages/khachhang/Login.jsx` + `Register.jsx` đọc `state.from` |
| Dùng chung | `backend/src/shared/utils/tonPhong.js` (`tranBanThucTe`), `backend/src/shared/utils/ngayDichVu.js` (`tapNgayDichVuHopLe`, `ngayDichVuKhongHopLe`), `frontend/src/components/khachhang/datPhong.js` (`soLuongPhongToiDa`, `chuanHoaSoLuongPhong`, `tapNgayPhongHopLe`, `ngayThieuPhongCuaDichVu`) |

## §10. Tiêu chí nghiệm thu

- [ ] Chọn 2 ô phòng + 2 suất dịch vụ ⇒ tạo 1 đơn, `phong` 2 dòng, `dichVu` 1 dòng (số lượng 2).
- [ ] `phong_ton_ngay` tăng đúng số phòng; đặt lại quá trần ⇒ `409`, **không** có hoá đơn mới.
- [ ] Dịch vụ trần `0` ⇒ không có dòng `dichvutonngay`, khách vẫn đặt được.
- [ ] Giá trên đơn = giá khách trả (`giaKhachTra`); `cthd_*_giathue` ghi giá gốc nhưng **không** trả ra API của khách.
- [ ] Ô giá đã hết chỗ hiện "Hết" và **không bấm được**.
- [ ] Mỗi ô giá có giá ghi **`còn N`**; bấm ô mặc định chọn **1 phòng**, khối **Khung giờ đã chọn**
      cho `− / n / +` tới đúng `N`, ô chọn nhiều phòng hiện `×N`.
- [ ] Nhóm khai bảng giá vượt số phòng vật lý (tự tăng `so_luong` một dòng giá để thử) hiện tối đa **`còn <số phòng vật lý>`** và không chọn vượt; dữ liệu `P0000019` đã sửa 11 → 10 ngày 17/12/2026.
- [ ] Đặt 2 phòng cùng một ô ⇒ `201`, `chitiethd_phong_soluong = 2`, hoá đơn tiền phòng = đơn giá × 2.
- [ ] Hai đơn cộng lại vượt số phòng vật lý ⇒ đơn sau `409`, không có hoá đơn mới.
- [ ] Given một phòng vật lý của nhóm bị **vô hiệu** (`UC-KS-VOHIEU-01`), Then ô giá hiện `còn` giảm
  đúng 1, đơn mới **không** gán phòng đó, và đặt tới số phòng còn mở bán vẫn thành công (`VH-02`, `VH-05`).
- [ ] Given **mọi** phòng vật lý của nhóm bị vô hiệu (đại diện chưa vô hiệu), Then mọi ô giá hiện “Hết”,
  bấm đặt trả `409` với lời nhắc mở lại phòng đang vô hiệu — **không** `500`, **không** tạo hoá đơn.
- [ ] Given phòng đại diện bị **vô hiệu**, Then `POST /api/auth/customer/orders` trả `404` "Không tìm thấy phòng" (`VH-03`).
- [ ] Given phòng bị **vô hiệu một khung giờ**, Then đơn đúng khung giờ đó trả `409` như hết phòng và
  **không** gán phòng đang nghỉ; đơn ở khung giờ khác của cùng phòng vẫn thành công (`VH-09`, `VH-11`).
- [ ] Dịch vụ của ngày **không** có khung giờ phòng ⇒ chặn ở form và `422` nếu vẫn gửi; dịch vụ
      ngày trả phòng của đơn **qua đêm** cũng bị chặn như vậy (không còn `D+1`).
- [ ] Bỏ hết khung giờ phòng của một ngày ⇒ dòng dịch vụ ngày đó **vẫn còn** (kèm cảnh báo) và
      đơn bị chặn ở bước gửi.
- [ ] Chưa đăng nhập ⇒ bấm Đặt phòng ra trang đăng nhập, đăng nhập xong quay lại đúng phòng.
- [ ] Tạo đơn xong, popup hiện **ngay** mã QR của đơn vừa tạo — khách không phải vào “Tài khoản của tôi” rồi bấm **Thanh toán QR**.
- [ ] Chưa chuyển khoản thì **chưa** hiện “Đặt phòng thành công”; đóng hộp thoại ⇒ **không còn đơn** (xoá cứng), tồn phòng/dịch vụ hoàn lại, ô giá chọn lại được ngay.
- [ ] Để nguyên **2 phút** không chuyển khoản ⇒ hộp thoại tự đóng, đơn tạm bị xoá, phòng trở lại bình thường; mở **Đơn của tôi** không thấy đơn nào của lần đặt đó.
- [ ] Trong lúc đang giữ chỗ, đơn tạm **không** xuất hiện ở **Đơn của tôi**, **Đơn đặt phòng** của khách sạn, màn **Lễ tân** hay thống kê doanh thu; chỉ ô `GIU_CHO` của lưới tồn phòng hiện “Giữ chỗ HH:MM”.
- [ ] Webhook xác nhận đủ tiền ⇒ popup đổi sang **Đặt phòng thành công** + nút “Xem đơn vừa đặt”; đơn ở `DA_THANH_TOAN` và hiện lại ở mọi danh sách.
- [ ] Bấm **Đặt phòng** trong form ⇒ hiện cửa sổ **Xác nhận khung giờ** và **chưa** có request
  `POST /api/auth/customer/orders`; bấm **Quay lại chọn giờ** (hoặc `Esc`) ⇒ về form, dữ liệu đã
  nhập còn nguyên, chưa có đơn.
- [ ] Chọn khung **đang trong giờ** của hôm nay ⇒ câu “đã qua giờ nhận phòng X”; chọn khung **chưa
  tới** ⇒ “sẽ bắt đầu sau X”; đơn nhiều ô ⇒ thêm dòng “Và N khung giờ khác trong đơn.”
- [ ] Bấm **Xác nhận & thanh toán** ⇒ tạo đơn và hiện QR như trước; đóng QR khi chưa trả ⇒ đơn tạm bị **xoá hẳn**, tồn hoàn lại.
- [ ] Đổi giờ máy khách về trước giờ nhận phòng ⇒ câu chữ đổi từ “đã qua” sang “sẽ bắt đầu sau”
  (đồng hồ máy khách, `DP-01`); đơn vẫn hợp lệ như cũ.

## §11. Chênh lệch với code hiện tại

- `POST /api/auth/customer/orders` là endpoint mới; trước đây chưa có đơn đặt phòng nào.
- Popup trước đây báo **“Đơn … đã được ghi nhận”** ngay khi tạo đơn; nay đổi thành **mở QR ngay** và chỉ báo **Đặt phòng thành công** khi tiền về (chốt 16/12/2026). `message` của API đổi thành `Đã giữ phòng, chờ thanh toán` cho khớp nghĩa; shape `data` không đổi.
- `cross-check` tồn: trần phòng tính **trước** transaction nên nếu khách sạn đổi `so_luong` đúng lúc đặt thì có thể lệch 1 nhịp; chấp nhận (chặn bán âm vẫn đúng ở tầng UPSERT).
- Thêm bước **cảnh báo khung giờ** trước khi tạo đơn (chốt 17/12/2026): chỉ ở FE, **không** đổi
  input/output API, **không** đổi CSDL, **không** thêm kiểm giờ ở BE (`DP-02`).
- Chốt 17/12/2026 (số lượng phòng + ngày dịch vụ): bỏ trần cứng `MAX_SO_LUONG_PHONG = 10` (nay
  `1000` chỉ chống input rác); trần bán là `min(bảng giá, số phòng vật lý)`; dịch vụ chỉ mua cho
  ngày đã chọn phòng. `TON-05` từ **chặn bán** đổi thành **cảnh báo
  cấu hình**: khai vượt số phòng vật lý thì kẹp trần, không còn `409` cấu hình.
- Chốt 20/12/2026 (`VH-02`, `VH-05`, `VH-09`): trần bán kẹp theo **số phòng đang mở bán** (trừ phòng vô
  hiệu) **của đúng (khung giờ, ngày)** chứ không phải tổng phòng vật lý của ngày; bước gán phòng loại
  phòng đang vô hiệu ở khung giờ của dòng. Không đổi shape API.
- Chốt 18/12/2026: **bỏ `D+1`** — đơn qua đêm chỉ mua được dịch vụ của ngày nhận phòng; BE so
  đúng ngày (`ngayDichVu.js` không cần `kg_checkin/kg_checkout`), FE khoá chip ngày trả phòng và
  hiện ghi chú khi lựa chọn có ô qua đêm. Không đổi shape API, không migration.
- Chốt 18/12/2026 (giữ chỗ 2 phút): `hdks_hanthanhtoan = now() + 2 phút` (trước là 15 phút);
  đóng popup hoặc hết hạn ⇒ **xoá cứng** đơn tạm thay vì để `TTD02`, và đơn tạm **ẩn** khỏi mọi
  danh sách (`TT-03..TT-05`). Shape `201` của `POST /api/auth/customer/orders` **không đổi**.

## §12. Câu hỏi mở

- Chốt 17/12/2026: mốc trễ = **giờ nhận phòng**; **chỉ cảnh báo**, không chặn; cửa sổ đặt
  **sau form, trước khi tạo đơn**; hiện với **mọi đơn**; nói về **khung sớm nhất**; tính bằng
  **đồng hồ máy khách** (không đổi API).
- Không còn câu hỏi mở.
