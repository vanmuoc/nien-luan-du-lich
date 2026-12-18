# UC-KS-CHUYENTIENTRE-01 — Khách sạn xem và xử lý tiền khách chuyển trễ

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-CHUYENTIENTRE-01` |
| Actor | `khachsan` (role `hotel`) |
| API | `GET /api/chuyen-tien-tre-ks`, `GET /api/chuyen-tien-tre-ks/tong-hop`, `PATCH /api/chuyen-tien-tre-ks/:lttMa` |
| Màn hình | `/hotel/chuyen-tien-tre` — nhóm menu **Quản lý kinh doanh** |
| Quy tắc liên quan | `TT-01..TT-14` (§7.21), `BE-AUTH-10`, `SEC-10`, `BE-SQL-04`, `BE-SV-04`, `BE-MD-01`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `E2E-01..07` |
| Trạng thái | `implemented` (đã kiểm API + UI trên DB dev 18/12/2026 sau khi chạy migration `040_lan_thanh_toan.sql`) |

## §1. Mục tiêu

Trả lời câu hỏi của khách sạn: **"có ai chuyển tiền vào tài khoản mà hệ thống không ghi nhận đơn không?"** — và cho khách sạn đóng sổ từng dòng: **Đã hoàn tiền** hoặc **Bỏ qua** kèm ghi chú.

VietQR là ảnh tĩnh: khách hoàn toàn có thể quét rồi chuyển sau khi phiên giữ chỗ 2 phút đã kết thúc. Hệ thống **không** tạo đơn trong trường hợp đó (`TT-08`), nhưng tiền **đã vào tài khoản khách sạn** — nếu không có màn này, khách sạn không biết để hoàn lại.

## §2. Tiền điều kiện

- Đăng nhập role `hotel`; `ks_ma` lấy từ token (`getHotelId`), **không** nhận từ query/body (`BE-AUTH-10`, `SEC-10`).
- Đã chạy migration `040_lan_thanh_toan.sql` (`DB-RO-03..05`; **AI không tự chạy**).
- Khách sạn có ít nhất một dòng `lan_thanh_toan`; chưa có dòng nào thì màn hiện trạng thái rỗng.

## §3. Hậu điều kiện

- **Chỉ đọc** ở hai endpoint `GET`. `PATCH` chỉ đổi `ltt_trangthai` (`TRA_TRE` → `DA_HOAN_TIEN` / `BO_QUA`), `ltt_ghichu`, `ltt_xulyluc` của **đúng** khách sạn trong token.
- **Không** tạo đơn, **không** hồi sinh đơn, **không** đổi `hoadonkhachsan`, `phong_ton_ngay`, `phong_da_dat`, `thanhtoan_hdks`, `hoadonkhachsan.hdks_trangthai_tt` — tiền trễ là chuyện **đối soát tài chính**, không phải chuyện đặt phòng.
- Không xoá dòng sổ nào: giữ vĩnh viễn để đối soát và để mã `TT` không bị cấp lại (`TT-01`, `TT-06`).

## §4. Dữ liệu vào

### 4.1. `GET /api/chuyen-tien-tre-ks`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `page` | số | Không | ≥ 1, mặc định 1 |
| `pageSize` | số | Không | mặc định 20, tối đa 100 (`FE-PAG-04`) |
| `trangThai` | chuỗi | Không | `TRA_TRE` (mặc định) \| `DA_HOAN_TIEN` \| `BO_QUA` \| `TAT_CA`; giá trị khác ⇒ `422` |
| `q` | chuỗi | Không | ≤ 50 ký tự; tìm không dấu theo mã `TT`, mã đơn tạm `HD`, `ltt_tenkhach`, `ltt_sdt` |

### 4.2. `GET /api/chuyen-tien-tre-ks/tong-hop`

Không có tham số. Trả số dòng theo trạng thái của **chính** khách sạn (dùng cho huy hiệu trên menu/thẻ đầu trang).

### 4.3. `PATCH /api/chuyen-tien-tre-ks/:lttMa`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `:lttMa` | chuỗi | Có | `^TT[0-9]{8}$` |
| `trangThai` | chuỗi | Có | `DA_HOAN_TIEN` \| `BO_QUA` |
| `ghiChu` | chuỗi | Không | ≤ 500 ký tự, cắt khoảng trắng hai đầu |

## §5. Dữ liệu ra

### 5.1. `GET /api/chuyen-tien-tre-ks`

```json
{
  "data": [
    {
      "ltt_ma": "TT00000012",
      "hdks_ma": "HD00000014",
      "ltt_sotien": 878900,
      "ltt_sotiennhan": 878900,
      "ltt_noidung": "TT00000012 HD00000014",
      "ltt_tenkhach": "Nguyễn Văn A",
      "ltt_sdt": "0912345678",
      "ltt_mota": "2 đêm · 20/12–22/12 · Phòng Phổ Thông ×2",
      "ltt_han": "2026-12-18T09:17:00.000Z",
      "ltt_thoidiemtt": "2026-12-18T09:21:35.000Z",
      "ltt_trangthai": "TRA_TRE",
      "ltt_ghichu": null,
      "ltt_xulyluc": null,
      "ngan_hang": { "ma": "NHG01", "ten": "Vietcombank" },
      "so_tai_khoan": "0123456789"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

- `ltt_mota` là **snapshot mô tả đơn lúc giữ chỗ** (số đêm/ngày/danh mục phòng × số lượng) để khách sạn biết khách đã định đặt gì; đơn có thể **không còn** trong `hoadonkhachsan`.
- `hdks_ma` giữ nguyên mã đơn tạm kể cả khi đơn đã bị xoá (cột **không** có FK — `TT-06`).
- `ltt_sotiennhan` = số tiền thực nhận theo webhook; có thể **lớn hơn** `ltt_sotien`.
- Không trả `whl_body`, không trả payload webhook gốc (chứa dữ liệu ngân hàng không cần cho màn này).

### 5.2. `GET /api/chuyen-tien-tre-ks/tong-hop`

```json
{
  "data": { "tra_tre": 2, "da_hoan_tien": 1, "bo_qua": 0, "tong": 3 }
}
```

### 5.3. `PATCH /api/chuyen-tien-tre-ks/:lttMa`

`200` — trả lại đúng dòng vừa cập nhật (cùng shape §5.1):

```json
{
  "data": { "ltt_ma": "TT00000012", "ltt_trangthai": "DA_HOAN_TIEN", "ltt_ghichu": "Đã hoàn qua Vietcombank 18/12", "ltt_xulyluc": "2026-12-18T10:02:11.000Z" },
  "message": "Đã cập nhật xử lý"
}
```

## §6. Luồng chính

1. Khách sạn mở **Quản lý kinh doanh → Chuyển tiền trễ** (`/hotel/chuyen-tien-tre`); route `React.lazy` + `Suspense` + skeleton (`FE-LZY-01..08`).
2. Hook gọi `GET /api/chuyen-tien-tre-ks?page&pageSize&trangThai&q` (mặc định `TRA_TRE`) và `GET .../tong-hop`.
3. Bảng hiện: mã `TT`, mã đơn tạm, khách + SĐT, số tiền phải chuyển, **số tiền thực nhận**, nội dung chuyển khoản, hạn giữ chỗ, **giờ khách chuyển**, mô tả đơn, trạng thái, ghi chú.
4. Khách sạn bấm một dòng → hộp thoại **nổi giữa vùng nội dung** (`CenterModal`, trần `80dvh`, mobile `88dvh`) hiện đủ thông tin + ô ghi chú + hai nút **Đã hoàn tiền** / **Bỏ qua**.
5. Bấm nút ⇒ `PATCH` với `trangThai` tương ứng + `ghiChu`; thành công ⇒ đóng hộp thoại, toast, tải lại danh sách + tổng hợp (dòng vừa xử lý rời khỏi bộ lọc `TRA_TRE`).
6. Đổi trang/bộ lọc/tìm kiếm ⇒ ghi lên URL, về trang 1 khi đổi bộ lọc (`FE-PAG-11`); xoá dòng cuối của trang cuối ⇒ lùi 1 trang.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Chưa có dòng tiền trễ nào | Trạng thái rỗng: “Không có khoản chuyển tiền trễ nào cần xử lý.” + link sang **Đơn đặt phòng** |
| A2 | Lọc `TAT_CA` | Hiện cả `TRA_TRE`, `DA_HOAN_TIEN`, `BO_QUA`; sắp mới nhất trước |
| A3 | Dòng đã `DA_HOAN_TIEN`/`BO_QUA` | Vẫn xem được; nút xử lý **khoá** (chỉ đọc); ghi chú hiện kèm giờ xử lý |
| A4 | Hai tab cùng mở, cùng xử lý một dòng | Tab sau nhận `409` “Dòng này đã được xử lý” và tự tải lại |
| A5 | Khách chuyển thêm một lần nữa cho cùng mã `TT` | Dòng quay lại `TRA_TRE` (giữ ghi chú cũ), tổng hợp tăng lại 1 (`TT-11`) |
| A6 | Đơn tạm vẫn còn (khách chuyển đúng lúc còn hạn) | **Không** vào tab này: webhook ghi nhận thanh toán bình thường, sổ `DA_THANH_TOAN` (`TT-07`) |
| A7 | Khách sạn muốn đặt lại đơn giúp khách | **Không** có nút này; liên hệ khách đặt lại (tránh hai nguồn sự thật về tồn phòng) |
| A8 | Mất mạng khi bấm xử lý | Giữ hộp thoại + ghi chú, hiện lỗi trong hộp thoại, cho bấm lại |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/hết hạn token | `Vui lòng đăng nhập` |
| E2 | 403 | `FORBIDDEN` | Role khác `hotel` | `Bạn không có quyền truy cập` |
| E3 | 422 | `VALIDATION_ERROR` | `trangThai` lọc sai, `q` > 50, `pageSize` > 100 | `Dữ liệu không hợp lệ` |
| E4 | 422 | `VALIDATION_ERROR` | `:lttMa` sai định dạng | `Mã thanh toán không hợp lệ` |
| E5 | 422 | `VALIDATION_ERROR` | `trangThai` xử lý không phải `DA_HOAN_TIEN`/`BO_QUA` | `Trạng thái xử lý không hợp lệ` |
| E6 | 404 | `NOT_FOUND` | Không có dòng sổ, hoặc của khách sạn khác | `Không tìm thấy khoản chuyển tiền` |
| E7 | 409 | `CONFLICT` | Dòng không còn `TRA_TRE` | `Dòng này đã được xử lý` |
| E8 | 500 | `INTERNAL_ERROR` | Lỗi DB | `Đã có lỗi xảy ra, vui lòng thử lại` (chi tiết chỉ ghi log) |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Migration | `backend/db/migrations/040_lan_thanh_toan.sql` + `.down.sql` (**đã chạy** trên DB dev 18/12/2026 — người dùng tự chạy) |
| Route | `backend/src/routes/khachsan/chuyenTienTreKSRoutes.js` — mount `/api/chuyen-tien-tre-ks` trong `backend/server.js` (mount **riêng**, không đặt dưới `/api/dat-phong-ks` để không bị `/:hdksMa` bắt) |
| Controller | `backend/src/controllers/khachsan/chuyenTienTreKSController.js` — `getPage`, `getTongHop`, `danhDauXuLy` |
| Service | `backend/src/services/khachsan/chuyenTienTreKSService.js` |
| Model | `backend/src/models/shared/lanThanhToanModel.js` — `getPageCuaKS`, `demTheoTrangThai`, `getTheoMaCuaKS`, `danhDauXuLy` |
| Validator | `backend/src/validators/khachsan/chuyenTienTreKSValidator.js` |
| FE Service | `frontend/src/services/khachsan/chuyenTienTreService.js` |
| FE Hook | `frontend/src/hooks/useChuyenTienTre.js` (`usePagedList` + tổng hợp) |
| FE Page | `frontend/src/pages/hotel/ChuyenTienTre.jsx` |
| FE Route + menu | `frontend/src/routes/HotelRoutes.jsx` (`<Route path="chuyen-tien-tre">`, lazy), `frontend/src/pages/hotel/Dashboard.jsx` (`HOTEL_MENU` → **Quản lý kinh doanh**) |
| Dùng chung | `frontend/src/components/common/Pagination.jsx`, `frontend/src/components/common/CenterModal.jsx`, `frontend/src/utils/donDatPhong.js` (`formatTien`, `formatThoiDiem`) |

## §10. Tiêu chí nghiệm thu

- [ ] Menu **Quản lý kinh doanh** có mục **Chuyển tiền trễ**; trang mở được, phân trang **phía server**, route lazy + skeleton.
- [ ] Given một đơn tạm hết hạn và webhook báo tiền về, then tab (lọc `TRA_TRE`) có đúng **một** dòng: mã `TT`, mã đơn tạm, khách, SĐT, số tiền, nội dung, **giờ khách chuyển**, mô tả đơn.
- [ ] Given dòng `TRA_TRE`, when bấm **Đã hoàn tiền** + ghi chú, then `PATCH` `200`, dòng rời bộ lọc `TRA_TRE`, xuất hiện ở bộ lọc `DA_HOAN_TIEN` với ghi chú + giờ xử lý.
- [ ] Given dòng đã xử lý, when mở lại, then nút xử lý **khoá**; gọi `PATCH` lần nữa ⇒ `409`.
- [ ] Given dòng của khách sạn khác, when `PATCH`/mở, then `404`.
- [ ] Given khách sạn chưa có dòng nào, then trạng thái rỗng đúng câu chữ, không lỗi.
- [ ] Given `trangThai=TAT_CA`, then thấy cả ba trạng thái; tổng hợp ở đầu trang khớp số đếm của từng bộ lọc.
- [ ] Xử lý dòng tiền trễ **không** tạo đơn, **không** đổi `phong_ton_ngay`, **không** đổi `hdks_trangthai_tt` (kiểm bằng SQL sau khi bấm).
- [ ] Trang dùng được 320px → 3440px, không cuộn ngang; bảng `overflow-x-auto` + cột đầu dính; hộp thoại nổi giữa vùng nội dung, cao theo nội dung, trần `80dvh`.
- [ ] `npm test` (backend) và `npm run build` (frontend) qua; eslint các file FE đã sửa exit 0.

## §11. Chênh lệch với code hiện tại

- Hiện **chưa có** khái niệm "tiền về muộn": webhook rơi vào `DA_HUY_HOAN_TIEN` và không có màn nào đọc lại; khách sạn phải mở `webhook_sepay_log` bằng SQL.
- Chưa có bảng `lan_thanh_toan`; mã `TT` sinh từ `thanhtoan_hdks` nên xoá đơn là mất dấu giao dịch.
- `GET /api/dat-phong-ks` không phù hợp để chứa tab này: đơn tạm đã bị **xoá** nên không còn dòng nào để hiện ⇒ phải có endpoint riêng `/api/chuyen-tien-tre-ks` đọc sổ.
- Tab **không** có chức năng "tạo lại đơn" hay "gán tiền vào đơn khác": cả hai đều mở đường cho hai nguồn sự thật về tồn phòng. Muốn phục vụ khách thì khách đặt lại.

## §12. Câu hỏi mở

- Chốt 18/12/2026: tab **riêng** (không gộp vào Đơn đặt phòng); chỉ **xem + đánh dấu** `DA_HOAN_TIEN`/`BO_QUA` kèm ghi chú; **không** tạo đơn lại; **không** xoá dòng sổ.
- Chờ người dùng: chạy migration `040_lan_thanh_toan.sql`.
- Không còn câu hỏi mở.
