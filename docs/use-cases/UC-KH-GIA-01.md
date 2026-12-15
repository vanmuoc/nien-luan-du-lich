# UC-KH-GIA-01 — Giá khách hàng thấy phải là giá khách hàng trả

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-GIA-01` |
| Actor | `khach` (chủ thể); dùng chung cho `khachsan` và `admin` ở các màn đối chiếu giá |
| API | `GET /api/cong-khai/phong`, `GET /api/cong-khai/phong/:ma`, `GET /api/gia-phong/cau-hinh?phongMa`, `GET /api/duyet-phong/:id/chi-tiet` |
| Màn hình | `/phong`, `/phong/:phongMa`, lịch giá trong `/hotel/*` (sửa phòng, quản lý tất cả phòng), `/admin/duyet-phong` |
| Quy tắc liên quan | `GIA-01..08` (§7.13), `BE-SV-01..04`, `BE-SQL-01..05`, `PERF-07`, `FE-CP-01`, `FE-SV-02` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách nhìn thấy **đúng số tiền mình sẽ phải trả**; khách sạn và sàn thấy đồng thời **giá khách sạn
nhận** và **giá khách trả**, cả hai tính bằng **một** công thức nên không màn nào lệch màn nào.

## §2. Tiền điều kiện

- `gia_phong.gp_giathue`, `gia_dich_vu.gdv_gia` là **giá khách sạn nhận** (số khách sạn nhập).
- `phichieckhausan` có mốc `pcks_thoidiem` mới nhất cho **ngành dịch vụ** (`ndv_ma`) của phòng/dịch vụ
  và sàn `ST00000002`; **không có mốc nào ⇒ phí = 0** (giá khách trả bằng giá khách sạn nhận).
- Phòng phải công khai (`TTDP03`) với endpoint `/api/cong-khai/*`; ngược lại trả `404` như hiện tại.

## §3. Hậu điều kiện

- **Không ghi bảng nào.** Toàn bộ là phép đọc + tính.
- Giá trị trả cho khách đã gồm phí sàn; giá trị trả cho khách sạn/sàn có thêm `gp_giakhachtra`.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `gp_giathue` | `numeric` | Có | Giá khách sạn nhận của dòng `gia_phong` đang chọn; `> 0` mới hiển thị |
| `gdv_gia` | `numeric` | Không | Mốc giá dịch vụ mới nhất đã tới thời điểm hiện tại |
| `ndv_ma` | `varchar(10)` | Có | Ngành dịch vụ của phòng (`phong.ndv_ma`) / của dịch vụ (`dichvuks.ndv_ma`) |
| `pcks_phantram` | `numeric(5,2)` | Không | `0..100`; lấy mốc `pcks_thoidiem` lớn nhất theo `(ndv_ma, stmdtl_ma)`; thiếu ⇒ 0 |

## §5. Dữ liệu ra

Công thức duy nhất (`backend/src/shared/utils/giaKhachTra.js`):

```text
giá khách trả = round( giá khách sạn nhận × (100 + phí sàn) / 100 )    // giữ tới đồng
```

- Không làm tròn lên nghìn; `round` chỉ để bỏ phần lẻ dưới 1 đồng.
- Nhân trong không gian số nguyên để tránh sai số dấu phẩy động.

**Khách** (`GET /api/cong-khai/phong`, `GET /api/cong-khai/phong/:ma`):

```json
{
  "data": {
    "gia_tu": 550000,
    "lichGia": [{ "ngay": "2026-12-15", "mucGia": [{ "kg_ma": "KG00000005", "gia": 550000 }] }],
    "dichVu": [{ "dvks_ma": "DVS0000002", "gia": 275000 }]
  }
}
```

`gia_tu`, `lichGia[].mucGia[].gia`, `dichVu[].gia` đều là **giá khách trả**; không trả kèm giá gốc.

**Khách sạn / sàn** (`GET /api/gia-phong/cau-hinh`, `GET /api/duyet-phong/:id/chi-tiet`):

```json
{
  "data": {
    "giaMacDinh": [{ "kg_ma": "KG00000005", "gp_giathue": "500000.00", "gp_giakhachtra": 550000 }],
    "cacDotGia":  [{ "kg_ma": "KG00000005", "gp_giathue": "799000.00", "gp_giakhachtra": 878900 }],
    "lichSuGia":  [{ "kg_ma": "KG00000005", "gp_giathue": "799000.00", "gp_giakhachtra": 878900 }],
    "chiecKhauPhanTram": 10
  }
}
```

Tooltip lịch giá của khách sạn: **Khách sạn nhận** = `gp_giathue`; **Sàn thu (x%)** =
`gp_giakhachtra − gp_giathue`; **Khách trả** = `gp_giakhachtra`.

## §6. Luồng chính

1. Service đọc dòng giá (phòng/dịch vụ) và danh sách `ndv_ma` liên quan.
2. Gọi `PhiSanModel.getTheoNganh(dsNdvMa)` — **một** truy vấn `DISTINCT ON (ndv_ma) … ORDER BY
   ndv_ma, pcks_thoidiem DESC` cho cả trang (không N+1).
3. Mỗi giá đi qua `giaKhachTra(giáGốc, phí)`; ngành chưa cấu hình phí thì giữ nguyên.
4. API khách trả giá đã tính; API khách sạn/sàn trả thêm `gp_giakhachtra` cạnh `gp_giathue`.
5. FE chỉ hiển thị số BE trả (`formatVnd`); không nhân phí, không tự làm tròn.
6. Thẻ phòng, header “Giá thấp nhất hôm nay”, bảng lịch giá, popup dịch vụ và dòng tạm tính cùng
   một con số.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Ngành dịch vụ chưa có dòng trong `phichieckhausan` | Phí = 0; giá khách trả **bằng** giá khách sạn nhận |
| A2 | Ngày/khung giờ chưa có dòng giá | `gia = null`; giao diện hiện “—” / “Chưa có giá”, không hiện `0 đ` |
| A3 | Dịch vụ chưa có mốc giá đã tới hạn | `gia = null`; thẻ khoá, ghi “Chưa có giá” |
| A4 | % phí đổi giữa hai lần đọc | Chỉ lần đọc sau dùng phí mới; giá đã hiển thị/đã chốt trước đó **không hồi tố** (`GIA-07`) |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 404 | `NOT_FOUND` | Phòng không tồn tại hoặc chưa duyệt (`/api/cong-khai/phong/:ma`) | `Không tìm thấy phòng` |

Không có lỗi ghi: UC này chỉ đọc.

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Shared util | `backend/src/shared/utils/giaKhachTra.js` (`giaKhachTra`) + `.test.js` |
| Model dùng chung | `backend/src/models/shared/phiSanModel.js` (`getTheoNganh`) |
| Model khách | `backend/src/models/khachhang/phongCongKhaiModel.js` (thêm `p.ndv_ma`, `v.ndv_ma`) |
| Service khách | `backend/src/services/khachhang/phongCongKhaiService.js` (`getDanhSachPhong`, `getChiTietPhong`) |
| Service khách sạn | `backend/src/services/khachsan/giaPhongService.js` (`getCauHinhGia`) |
| Service sàn | `backend/src/services/san/duyetPhongService.js` (`getDetail`) |
| Frontend (hiển thị) | `frontend/src/components/hotel/phong/PhongLichGia.jsx` (tooltip 3 dòng), `frontend/src/pages/khachhang/ChiTietPhong.jsx`, `frontend/src/components/khachhang/{PhongLichGiaCongKhai,ChonDichVu,ChiTietDichVuModal}.jsx` |

## §10. Tiêu chí nghiệm thu

Với phí sàn **10%** (`NDV_2537`, `NDV_4043`), dữ liệu hiện có:

- [ ] Given `P0000140` khung `KG00000005` giá nhập 500.000, Then `GET /api/cong-khai/phong/P0000140`
  trả `mucGia[].gia = 550000` và `gia_tu = 550000`.
- [ ] Given khung 650.000 / 800.000 của cùng phòng, Then khách thấy `715000` / `880000`.
- [ ] Given `P0000136/137` giá nhập 799.000, Then khách thấy `878900` (không làm tròn thành 879.000).
- [ ] Given `DVS0000002` giá 250.000, Then `dichVu[].gia = 275000` ở thẻ dịch vụ, popup và tạm tính.
- [ ] Given chọn 1 khung 550.000 + 3 suất × 275.000, Then dòng tạm tính = **1.375.000 đ** và bằng
  tổng các số đang hiển thị ở ô giá + thẻ dịch vụ (không cộng thêm gì ở FE).
- [ ] Given khách sạn mở lịch giá `P0000140`, Then tooltip ô hôm nay: **Khách sạn nhận 500.000 /
  Sàn thu (10%) +50.000 / Khách trả 550.000**, khớp đúng số trang khách.
- [ ] Given sàn mở duyệt phòng `P0000140`, Then drawer hiện cùng ba con số trên.
- [ ] Given ngành chưa cấu hình phí, Then giá khách trả **bằng** giá khách sạn nhận (không nhân, không làm tròn).
- [ ] Given `phichieckhausan` chỉ có mốc cũ 5% và mốc mới 10%, Then dùng mốc **mới nhất** (10%).
- [ ] Given mọi màn giá ở 320 / 375 / 768 / 1280 / 1920 / 2560, Then không tràn ngang
  (`scrollWidth − clientWidth = 0`) và ô giá không xuống dòng giữa số.

## §11. Chênh lệch với code hiện tại

- Trước 15/12/2026: trang khách trả **giá khách sạn nhận** (`gp_giathue`, `gdv_gia`), trong khi lịch
  giá của khách sạn **tự nhân phí ở FE** (`priceHotel * (1 + phí/100)`) → hai nơi lệch nhau, khách
  thấy rẻ hơn số phải trả. Đã sửa: BE tính một chỗ, FE chỉ hiển thị.
- `phichieckhausan` của sàn `ST00000002` đang để **100%** cho `NDV_2537` và `NDV_4043` (dữ liệu
  test) làm giá khách thấy gấp đôi. Đã `INSERT` mốc **10%** (bảng là lịch sử, **không** `UPDATE`
  dòng cũ — `GIA-07`); 2 dòng 100% giữ lại làm lịch sử.
- Chưa có luồng đặt phòng nên chưa lưu giá tại thời điểm chốt đơn; khi làm đặt phòng phải lưu **giá
  khách trả** đã tính (kèm % phí áp dụng) để không hồi tố về sau.
- Lịch giá của khách sạn vẫn hiện **giá khách sạn nhận** ở ô bảng giá cấu hình (số khách sạn nhập) —
  đúng thiết kế: khách sạn nhập giá nhận, xem giá khách trả ở lịch giá.

## §12. Câu hỏi mở

- Không có. Đã chốt 15/12/2026: (1) số khách sạn nhập là **giá khách sạn nhận**; (2) phí sàn áp cho
  **cả phòng và dịch vụ**, ở **mọi màn** khách thấy giá; (3) **không** làm tròn lên nghìn — giữ tới
  đồng; (4) dữ liệu phí 100% được thay bằng mốc **10%**.
