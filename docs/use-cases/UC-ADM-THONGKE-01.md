# UC-ADM-THONGKE-01 - Sàn thống kê doanh thu và đánh giá theo khách sạn

## 0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-ADM-THONGKE-01` |
| Actor | `admin` |
| API | `GET /api/thong-ke-san/khach-san`, `GET /api/thong-ke-san/loc-danh-gia`, `GET /api/thong-ke-san/doanh-thu/tong-quan`, `GET /api/thong-ke-san/doanh-thu/theo-thoi-gian`, `GET /api/thong-ke-san/doanh-thu/theo-nhom`, `GET /api/thong-ke-san/danh-gia/tong-quan`, `GET /api/thong-ke-san/danh-gia/theo-thoi-gian`, `GET /api/thong-ke-san/danh-gia/theo-nhom` |
| Màn hình | `/admin/thong-ke-doanh-thu`, `/admin/thong-ke-danh-gia` |
| Quy tắc liên quan | `TK-01..TK-16` (§7.20), `GIA-01..GIA-05`, `BE-AUTH-10`, `SEC-10`, `BE-MD-01`, `BE-MD-02`, `BE-SV-01`, `PERF-07`, `FE-PAG-01..14`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07`, `DB-RO-01..07` |
| Trạng thái | `implemented` |

## 1. Mục tiêu

Quản trị sàn xem **doanh thu** và **nhận xét** của toàn bộ khách sạn trên cùng một giao diện
giống hệt màn của khách sạn (`UC-KS-THONGKE-01`, `UC-KS-THONGKE-02`), có thêm **bộ lọc khách
sạn**: mặc định “Tất cả khách sạn” (gộp toàn sàn), chọn một khách sạn thì số liệu đúng bằng
màn của khách sạn đó.

## 2. Tiền điều kiện

- Đã đăng nhập role `admin` (bảng tài khoản sàn).
- Dữ liệu tiền nằm trên dòng hóa đơn (`chitiethd_phong`, `chitiethd_dvks`); nhận xét nằm ở
  `danhgiaphong`, `danhgiadichvuks`, `danhgiakhachsan`.
- Không có migration mới: chỉ đọc các bảng đã có.

## 3. Hậu điều kiện

- Không ghi dữ liệu, không phản hồi nhận xét (sàn chỉ đọc - xem §11).
- Mọi danh sách trả `{ data, meta }` phân trang phía server; thẻ tổng quan trả một object.

## 4. Dữ liệu vào

### 4.1. Bộ lọc khách sạn (mọi endpoint trừ `khach-san`)

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `ksMa` | chuỗi | Không | Thiếu/rỗng/`all` = **toàn sàn**; còn lại phải khớp `^[A-Za-z0-9_]{1,20}$` và **tồn tại** trong `khachsan` |

### 4.2. Doanh thu (`/doanh-thu/*`)

Giữ nguyên hợp đồng của `UC-KS-THONGKE-01` §4: `tuNgay`, `denNgay`, `cheDo`
(`ks_nhan` = thực nhận sau phí / `khach_tra`; alias cũ `sau_phi` quy về `ks_nhan`),
`trangThai` (`da_tt` mặc định — lựa chọn duy nhất trên giao diện; `chua_tt`/`tat_ca` chỉ
để link cũ không gãy), `page`, `pageSize`.

Riêng `nhom` của `.../theo-nhom` có thêm giá trị **`khach_san`** (chỉ màn sàn vẽ, đứng
đầu danh sách chọn): mỗi khách sạn **một dòng**, nhãn là `khachsan.ks_ten`, gồm cả dòng
phòng + dịch vụ (`TK-15`). Sáu giá trị còn lại giữ như màn khách sạn.

### 4.3. Nhận xét (`/danh-gia/*`, `/loc-danh-gia`)

Giữ nguyên hợp đồng của `UC-KS-THONGKE-02` §4: `tuNgay`, `denNgay`, `khuMa`, `phongMa`,
`dvksMa`, `dmdvksMa`, `loai`, `sao`, `trangThai`, `nhom`, `page`, `pageSize`; `/loc-danh-gia`
chỉ nhận `ksMa`.

Trang `/admin/thong-ke-danh-gia` dùng **chung** page với khách sạn nên cũng giữ bộ lọc trên
URL (`TK-16`), thêm `ksMa` (`/admin/thong-ke-danh-gia?ksMa=KS00000002&tuNgay=…&nhomTg=…`) và
áp dụng ngay khi đổi, không có nút “Áp dụng”.

## 5. Dữ liệu ra

`GET /api/thong-ke-san/khach-san`

```json
{ "data": [{ "ma": "KS00000002", "ten": "Vinpearl Beachfront Nha Trang" }] }
```

Các endpoint còn lại trả **đúng** payload của màn khách sạn (§5 `UC-KS-THONGKE-01`,
`UC-KS-THONGKE-02`). Khác biệt duy nhất: khi **gộp toàn sàn**, mỗi dòng `theo-nhom` có thêm
nhãn khách sạn ở `ten` (`"<tên khách sạn> · <tên nhóm>"`) để “Khu A” của hai khách sạn không
bị hiểu là một.

## 6. Luồng chính

1. `verifyToken` + `requireRole('admin')`.
2. Validator của sàn (`validators/san/thongKeSanValidator.js`) đọc `ksMa` rồi **gọi lại**
   validator tương ứng của màn khách sạn, nên mọi ràng buộc lọc giữ nguyên (`422` nếu sai).
3. Service sàn kiểm `ksMa` tồn tại (`404` nếu không) rồi gọi **đúng** service của màn khách
   sạn với `ksMa = null` (toàn sàn) hoặc mã đã chọn.
4. Model dựng SQL một lần: điều kiện `($1::text IS NULL OR h.ks_ma = $1)` cho phép cả hai phạm
   vi; route của khách sạn vẫn truyền mã lấy từ token nên không đổi hành vi.
5. FE: trang admin gọi `useKhachSanLoc` lấy danh sách khách sạn, render lại đúng page của
   khách sạn ở chế độ `laSan` + `ChonKhachSan`; chọn khách sạn là tải lại ngay (giá trị `ksMa`
   ghi lên URL, không cần bấm “Áp dụng”).
6. Đổi khách sạn ở trang nhận xét thì xoá `khuMa`/`phongMa`/`dvksMa`/`dmdvksMa` (thuộc khách
   sạn cũ) và về trang 1; vì bộ lọc nằm trên URL (`TK-16`) nên F5/back giữ đúng phạm vi đang xem.

## 7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | `ksMa` thiếu/rỗng/`all` | Gộp toàn sàn; bảng theo nhóm ghép tên khách sạn vào `ten` — **trừ** `nhom=khach_san` (nhãn đã là tên khách sạn, không ghép lặp — `TK-15`) |
| A2 | `ksMa` có và tồn tại | Số liệu y hệt màn của khách sạn đó (không ghép tên) |
| A3 | Không có hóa đơn/nhận xét khớp lọc | Mảng rỗng `total=0`; FE hiện khối rỗng |
| A4 | Đổi khách sạn khi đang lọc theo khu/phòng/dịch vụ | Bộ lọc con bị xoá, tải lại danh mục của khách sạn mới |
| A5 | Danh sách khách sạn không tải được | Ô chọn vẫn hiện “Tất cả khách sạn” + dòng lỗi; số liệu toàn sàn vẫn xem được |
| A6 | `nhom=khach_san` khi đã chọn một khách sạn | Đúng **1** dòng của khách sạn đó, nhãn là tên khách sạn (không ghép tên, không lẫn khách sạn khác) |

## 8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | `ksMa` sai dạng, hoặc bộ lọc ngày/`cheDo`/`trangThai`/`nhom` sai | `Dữ liệu không hợp lệ` |
| E2 | 401 | `UNAUTHORIZED` | Thiếu/sai token | Theo middleware |
| E3 | 403 | `FORBIDDEN` | Token không phải role `admin` | Theo middleware |
| E4 | 404 | `NOT_FOUND` | `ksMa` đúng dạng nhưng không có khách sạn | `Không tìm thấy khách sạn` |
| E5 | 500 | `INTERNAL_ERROR` | Lỗi SQL | Không lộ lỗi PostgreSQL |

## 9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/san/thongKeSanRoutes.js` |
| Controller | `backend/src/controllers/san/thongKeSanController.js` |
| Service | `backend/src/services/san/thongKeSanService.js` (dùng lại `services/khachsan/thongKeKSService.js`, `services/khachsan/danhGiaKSService.js`) |
| Model | `backend/src/models/khachsan/thongKeKSModel.js`, `backend/src/models/khachhang/danhGiaModel.js`, `backend/src/models/khachsan/khachSanModel.js` (`exists`, `getLookupAll`) |
| Validator | `backend/src/validators/san/thongKeSanValidator.js` |
| Frontend service | `frontend/src/services/san/thongKeSanService.js` |
| Hook | `frontend/src/hooks/useThongKeDoanhThu.js`, `frontend/src/hooks/useThongKeDanhGia.js`, `frontend/src/hooks/useKhachSanLoc.js` |
| Page | `frontend/src/pages/admin/ThongKeDoanhThuSan.jsx`, `frontend/src/pages/admin/ThongKeDanhGiaSan.jsx` (bọc `pages/hotel/ThongKeDoanhThu.jsx`, `pages/hotel/ThongKeDanhGia.jsx` với `laSan`) |
| Component | `frontend/src/components/thongke/ChonKhachSan.jsx`, `frontend/src/components/thongke/ThongKeUI.jsx` |
| Route FE | `frontend/src/routes/AdminRoutes.jsx` (`thong-ke-doanh-thu`, `thong-ke-danh-gia`) |
| Menu | `frontend/src/pages/admin/Dashboard.jsx` |

## 10. Tiêu chí nghiệm thu

- [ ] Chưa chọn khách sạn: thẻ “Số hóa đơn” của sàn ≥ tổng số hóa đơn của từng khách sạn.
- [ ] Toàn sàn = **tổng đúng** của từng khách sạn, không lệch một đồng: kỳ 01–18/12/2026
      `cheDo=ks_nhan` = 1.502.000; `cheDo=khach_tra` = 1.652.200; phí sàn 150.200; 4 hóa đơn
      (= `KS00000002` 1.157.000 + `KS0000001` 345.000).
- [ ] Nhóm **“Khách sạn”** (toàn sàn, `cheDo=ks_nhan`, 01–18/12/2026): đúng **2 dòng** —
      `KS00000002` 1.157.000 (3 hóa đơn, 5 suất phòng, 2 lượt dịch vụ) và `KS0000001`
      345.000 (1 hóa đơn, 1 suất phòng, 0 lượt dịch vụ); nhãn **không** lặp tên khách sạn.
- [ ] Chọn `KS00000002` + nhóm “Khách sạn” → đúng **1** dòng 1.157.000.
- [ ] Chỉ có **2 nút** cách tính “Thực nhận sau phí” / “Khách trả”; `cheDo=sau_phi` (link cũ)
      trả **đúng bằng** `ks_nhan`; `cheDo` lạ → `422` (`TK-03`).
- [ ] Ô trạng thái hóa đơn là **dòng tĩnh** “Chỉ tính hóa đơn đã thanh toán”; `chua_tt`/`tat_ca`
      chỉ để link cũ không gãy, `tam_tinh` luôn `false` (`TK-04`).
- [ ] Chọn `KS00000002`: mọi con số (thẻ + 2 bảng) trùng khớp màn `/hotel/thong-ke-doanh-thu` của tài khoản khách sạn đó với cùng bộ lọc.
- [ ] Chọn `KS0000001` (Vinpearl Resort Spa Nha Trang Bay): đúng số của khách sạn đó
      (01–18/12/2026: 345.000 thực nhận, 1 hóa đơn), không lẫn dữ liệu khách sạn khác.
- [ ] `ksMa=KS_KHONG_CO` → `404`; `ksMa='KS 01'` → `422`.
- [ ] Token khách sạn gọi `/api/thong-ke-san/*` → `403`; token sàn gọi `/api/thong-ke-ks/*` → `403`.
- [ ] Trang nhận xét: gộp toàn sàn thấy nhận xét của cả hai khách sạn; nhãn nhóm có tiền tố tên khách sạn.
- [ ] Đổi khách sạn xoá bộ lọc khu/phòng/dịch vụ và đưa về trang 1; `ksMa` + bộ lọc nằm trên URL, F5/back giữ nguyên (`TK-16`).
- [ ] Trang sàn không gắn liên kết từ ô kỳ/nhóm (không có màn danh sách nhận xét cho sàn).
- [ ] Hai trang có đủ loading/rỗng/lỗi; route lazy; không cuộn ngang ở 320px (bảng cuộn trong khung).

## 11. Ghi chú & giả định

- **Không nhân bản nghiệp vụ**: sàn dùng lại service/model của khách sạn, chỉ mở `ksMa` thành
  tham số nullable; route khách sạn giữ nguyên `ks_ma` lấy từ token (`SEC-10`).
- **Sàn chỉ đọc**: không có màn phản hồi nhận xét cho sàn, nên trang nhận xét của sàn không
  hiện link “Phản hồi nhận xét”. Muốn sàn trả lời thay khách sạn phải mở UC riêng. Vì cũng
  không có màn danh sách nhận xét của sàn, ô kỳ/nhóm trên trang thống kê sàn **không** là liên
  kết (khác trang khách sạn - `TK-16`).
- **Gộp toàn sàn**: mã khu/phòng/dịch vụ là duy nhất toàn hệ thống nên gộp theo mã an toàn;
  chỉ **tên** mới trùng giữa các khách sạn nên ghép tên khách sạn vào nhãn.
- Dropdown khách sạn dùng `LIMIT` cứng 500 và tải một lần khi mở trang (`PERF-07`, `FE-PAG-04`).

## 12. Câu hỏi mở

Không có.
