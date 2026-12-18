# UC-KS-DONHANG-01 — Khách sạn xem đơn đặt phòng

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-DONHANG-01` |
| Actor | `khachsan` (role `hotel`) |
| API | `GET /api/dat-phong-ks`, `GET /api/dat-phong-ks/:hdksMa`, `GET /api/danh-gia-ks?hdksMa=…`, `POST /api/dat-phong-ks/:hdksMa/checkin`, `DELETE /api/dat-phong-ks/:hdksMa/checkin/:donVi` |
| Màn hình | `/hotel/dat-phong`, `/hotel/dat-phong/:hdksMa` |
| Quy tắc liên quan | `BE-AUTH-10`, `SEC-10`, `TT-03` (§7.21), `CI-01..CI-12` (§7.19), `DG-11..DG-18` (§7.15), `FE-PAG-01..14`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn đăng nhập xem danh sách đơn khách đặt (phân trang phía server, mới nhất trước) và mở chi tiết một đơn để biết phòng, khung giờ, ngày, dịch vụ kèm số suất, giá khách sạn nhận.

## §2. Tiền điều kiện

- JWT `role = "hotel"`; `ks_ma` **lấy từ token** (`getHotelId`), không nhận từ query/body (`SEC-10`).
- Có đơn trong `hoadonkhachsan` với `ks_ma` đó **và đơn đã thật sự tồn tại**: `hdks_trangthai_tt = 'DA_THANH_TOAN'` (hoặc các trạng thái tiền khác ngoài `CHUA_THANH_TOAN`). Đơn tạm đang giữ chỗ **không** thuộc phạm vi màn này (`TT-03`).

## §3. Hậu điều kiện

- Chỉ đọc, không ghi. Đơn của khách sạn khác trả `404`.
- **Đơn tạm `CHUA_THANH_TOAN` không bao giờ xuất hiện** ở danh sách lẫn chi tiết: nó chỉ là phiên giữ phòng 2 phút, khách đóng hộp thoại là **xoá cứng** (`TT-03..TT-05`). Trong 2 phút đó khách sạn chỉ thấy ô `GIU_CHO` ở `/hotel/tra-cuu-phong`.
- Ngoại lệ: hai endpoint nhận phòng/huỷ nhận phòng (`CI-01..CI-12`) ghi table `checkin_hdks` của
  đúng khách sạn trong token; **không** đổi `hoadonkhachsan`, `chitiethd_*`, `phong_da_dat`,
  `phong_ton_ngay`.

## §4. Dữ liệu vào

`GET /api/dat-phong-ks`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `page` | int | không | ≥ 1 |
| `pageSize` | int | không | 1..100 |
| `ttd` | string | không | Mã trong bảng `trangthaidon` (hiện chỉ `TTD01 = Đã đặt`); sai định dạng ⇒ 422 |
| `q` | string | không | ≤ 50 ký tự — tìm theo mã đơn, tên khách, SĐT |

Đơn `hdks_trangthai_tt = 'CHUA_THANH_TOAN'` (đơn tạm giữ chỗ) **không** được trả về, kể cả khi
lọc `ttd=TTD01`; `total` của `meta` cũng không đếm chúng (`TT-03`).

`GET /api/dat-phong-ks/:hdksMa` — mã đơn 1..10 ký tự `[A-Za-z0-9_]`.

## §5. Dữ liệu ra

Cùng shape với UC-KH-TAIKHOAN-03 §5; mỗi dòng có thêm `hdks_email`. Chi tiết có thêm `hdks_ghichu` và `lichSuTrangThai`.

Riêng bản của khách sạn **trả đủ**: `phong[].phong_ten`, `phong[].phong_so` và
`phong[]/dichVu[].giathue` (giá khách sạn nhận) — API của khách đã ẩn ba trường này
(UC-KH-DATPHONG-03 §5).

`phong[].cong_khai` (bool, **chỉ** bản khách sạn) = phòng của dòng đó là **phòng bán được**
(đại diện nhóm hoặc phòng độc lập) **và** trạng thái duyệt mới nhất là `TTDP03` — đúng điều
kiện của trang công khai `/phong/:phongMa`. Dùng để quyết định có tạo liên kết sang trang
phòng hay không: `false` ⇒ hiện chip **Chưa công khai** thay vì mở trang 404. Điều kiện viết
một lần ở `backend/src/shared/utils/phongCongKhai.js` (`WHERE_PHONG_CONG_KHAI`).

Chi tiết của **khách sạn** còn có `phongVatLy[]` — mỗi **suất** (`pdd_donvi`) là một
phòng vật lý giữ nguyên cho mọi ngày/khung giờ của đơn, kèm `checkin` nếu khách đã tới
(`docs/use-cases/UC-KS-CHECKIN-01.md` §5.4). API của **khách** không có khoá này (`CI-12`).

### 5.1. Nhận phòng trong chi tiết đơn

`POST /api/dat-phong-ks/:hdksMa/checkin` body `{ suat: [{ donVi, soKhach }], ghiChu? }`
và `DELETE /api/dat-phong-ks/:hdksMa/checkin/:donVi` dùng đúng hợp đồng
`UC-KS-CHECKIN-01.md` §4.2–4.3 / §8. Trang chi tiết đơn **chỉ đọc** phần suất
(`phongVatLy[]`); thao tác nhận/trả phòng nằm ở `/hotel/le-tan`
(`UC-KS-CHECKIN-01`, `UC-KS-TRAPHONG-01`) và `/hotel/tra-cuu-phong?xem=…`. Riêng **Sửa khách**
của suất đang ở mở được tại chỗ qua `hooks/useSuaKhach.js` +
`components/datphong/HopThoaiSuaKhach.jsx`; không thêm business rule vào component (`FE-CP-01`).

## §6. Luồng chính

1. Khách sạn mở menu **Đơn đặt phòng** (`/hotel/dat-phong`).
2. Hook gọi `GET /api/dat-phong-ks?page&pageSize&ttd&q`, hiện bảng thẻ đơn: mã, khách + SĐT, ngày nhận–trả, tổng tiền, trạng thái.
3. Bấm một đơn → `/hotel/dat-phong/:hdksMa` dựng bố cục riêng của màn khách sạn
   (`pages/hotel/ChiTietDatPhong.jsx` + `components/hotel/datphong/*`): đầu đơn, rồi **hai cột**
   — cột trái là nội dung đơn (phòng đã đặt, dịch vụ, suất phòng vật lý + khách lưu trú, lịch sử
   trạng thái), cột phải **dính** (`lg:sticky lg:top-4`, ≥1024px) là tóm tắt tiền, khách đặt và
   **nhận xét của khách cho đơn này**. `< 1024px` xếp một cột, phần tóm tắt đứng trước.
4. Khối **Phòng đã đặt** gom dòng hoá đơn theo `phong_ma` (`gomPhongTheoMa` trong
   `utils/donDatPhong.js`), mỗi phòng một thẻ có bảng ngày/khung giờ/số lượng/giá khách trả/giá
   khách sạn nhận. `cong_khai = true` ⇒ nút **Xem trang phòng** mở `/phong/:phongMa` ở **tab mới**;
   ngược lại hiện chip **Chưa công khai**.
5. Khối **Phòng vật lý & khách lưu trú** đọc `phongVatLy[]`: mỗi suất một thẻ (phòng, khung giờ,
   trạng thái *Chưa nhận phòng / Đang ở / Đã trả phòng*, giờ nhận–trả thực tế, danh sách khách đã
   khai). Suất đang ở có nút **Sửa khách**. Nhận/trả phòng làm ở `/hotel/le-tan` (§5.1).
6. Khối **Nhận xét của khách** gọi `GET /api/danh-gia-ks?hdksMa=…&pageSize=50` (lọc `hdksMa`,
   `UC-KS-DANHGIA-02` §4), hiện điểm sao, lời nhắn, ảnh và phản hồi đã có — **chỉ đọc**; cuối khối
   có liên kết sang `/hotel/danh-gia` để trả lời. Đơn chưa có nhận xét ⇒ câu giải thích vì sao.
7. Đổi trang/lọc ghi vào query string, tải lại phía server.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Chưa có đơn | Trạng thái rỗng "Khách sạn chưa có đơn đặt phòng nào" |
| A2 | Lọc trạng thái không có kết quả | Danh sách rỗng + dòng "Không có đơn phù hợp với bộ lọc." |
| A3 | Đơn của khách sạn khác | `404 NOT_FOUND` |
| A4 | Đơn tạm đang giữ chỗ (khách đang mở QR) | Không có trong danh sách; mở thẳng URL chi tiết ⇒ `404`. Theo dõi qua ô `GIU_CHO` của `/hotel/tra-cuu-phong` (`TT-03`) |
| A5 | Khách chuyển tiền muộn (đơn tạm đã xoá) | Không có đơn nào để xem; khoản tiền nằm ở `/hotel/chuyen-tien-tre` (`UC-KS-CHUYENTIENTRE-01`) |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/hết hạn token | "Vui lòng đăng nhập" |
| E2 | 403 | `FORBIDDEN` | Không phải role `hotel` | "Bạn không có quyền thực hiện" |
| E3 | 404 | `NOT_FOUND` | Mã đơn không tồn tại/không thuộc khách sạn | "Không tìm thấy đơn" |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachsan/datPhongKSRoutes.js` — mount `/api/dat-phong-ks` (+ `POST/DELETE …/checkin`, `UC-KS-CHECKIN-01`) |
| Controller | `backend/src/controllers/khachsan/datPhongKSController.js`, `checkinKSController.js` |
| Service | `backend/src/services/khachsan/datPhongKSService.js`, `checkinKSService.js` |
| Model | `backend/src/models/khachhang/datPhongModel.js` (dùng chung truy vấn danh sách/chi tiết + `getChiTietDayDu` đọc `checkin_hdks`), `checkinKSModel.js` |
| Validator | `backend/src/validators/khachhang/datPhongValidator.js`, `khachsan/checkinKSValidator.js` |
| Frontend | `pages/hotel/DatPhong.jsx`, `pages/hotel/ChiTietDatPhong.jsx`, `services/khachsan/datPhongService.js` + `checkinService.js` + `danhGiaKSService.js`, `hooks/useChiTietDonDatPhong.js` + `useDanhGiaCuaDonKS.js` + `useSuaKhach.js`, `components/hotel/datphong/*` (TheMuc, DauDon, KhoiPhongDon + ThePhongDaDat, KhoiDichVuDon, KhoiNhanPhongDon + SuatPhongVatLy, LichSuDon, TomTatThanhToan, ThongTinKhach, KhoiDanhGiaDon + NhanXetDon), menu ở `pages/hotel/Dashboard.jsx` |

> `components/datphong/ChiTietDon.jsx` **không còn** dùng ở màn khách sạn (18/12/2026): chỉ màn
> **khách** dùng nó (`pages/khachhang/ChiTietDonHang.jsx`) nên hợp đồng payload khách giữ nguyên.

## §10. Tiêu chí nghiệm thu

- [ ] Menu khách sạn có **Đơn đặt phòng**; trang mở được, phân trang server.
- [ ] Đơn tạm `CHUA_THANH_TOAN` **không** xuất hiện ở danh sách lẫn chi tiết; `meta.total` không đếm nó.
- [ ] Lọc theo trạng thái và tìm theo mã đơn/tên khách/SĐT hoạt động; đổi lọc về trang 1.
- [ ] Chi tiết hiện đủ dòng phòng (ngày, khung giờ, số lượng, giá khách trả, giá khách sạn nhận) và dòng dịch vụ.
- [ ] Chi tiết đơn của khách sạn có `phongVatLy[]` (mỗi suất một phòng vật lý + `checkin`), suất đang ở sửa được khách; API khách **không** có khoá đó.
- [ ] Mỗi phòng có nút **Xem trang phòng** mở `/phong/:phongMa` ở tab mới **khi** `cong_khai = true`; phòng chưa duyệt hiện chip **Chưa công khai** và không tạo liên kết.
- [ ] Khối **Nhận xét của khách** hiện đúng nhận xét của **đơn đang xem** (không lẫn đơn khác), có trạng thái đã/chưa phản hồi, ảnh và phản hồi; chưa có nhận xét thì hiện câu giải thích + vẫn có đường sang `/hotel/danh-gia`.
- [ ] Bố cục hai cột + cột phải dính ở ≥1024px; dưới 1024px một cột, phần tóm tắt đứng trước; không tràn ngang 320px → 2560px.
- [ ] Màn **khách** (`/khachhang/don-hang/:hdksMa`) giữ nguyên hành vi và **không** lộ `phong_ten`, `phong_so`, `giathue`, `phi_san`, `cong_khai`, `phongVatLy`.

## §11. Chênh lệch với code hiện tại

- Trước đây khách sạn **không có** màn đơn đặt phòng nào; `hoadonkhachsan` luôn 0 dòng.
- Chưa có thao tác đổi trạng thái (chốt: "Hoàn thành khi khách đánh giá" — làm sau).
- Nhận phòng (18/12/2026) mới thêm `checkin_hdks`; không dùng `chitiettrangthai_hdks` để ghi
  “đã nhận phòng” vì bảng đó là lịch sử trạng thái **đơn**, không phải trạng thái **suất**.
- Chốt 18/12/2026 (`TT-03`): danh sách và chi tiết **loại** đơn `CHUA_THANH_TOAN` vì loại đơn đó
  chỉ là phiên giữ chỗ 2 phút và có thể bị xoá bất cứ lúc nào — hiện ra sẽ làm khách sạn tưởng có
  đơn thật. Tiền khách chuyển trễ xem ở `/hotel/chuyen-tien-tre`.
- 18/12/2026: trang chi tiết đơn của khách sạn **viết lại** (bố cục hai cột + liên kết trang phòng
  + khối nhận xét của đơn). Hai thay đổi backend kèm theo: `phong[].cong_khai` (§5) và lọc
  `hdksMa` của `GET /api/danh-gia-ks` (`UC-KS-DANHGIA-02` §4). Màn khách không đổi.
- Chốt 18/12/2026 (`TT-03`): danh sách và chi tiết **loại** đơn `CHUA_THANH_TOAN` vì loại đơn đó
  chỉ là phiên giữ chỗ 2 phút và có thể bị xoá bất cứ lúc nào — hiện ra sẽ làm khách sạn tưởng có
  đơn thật. Tiền khách chuyển trễ xem ở `/hotel/chuyen-tien-tre`.

## §12. Câu hỏi mở

- Không có.
