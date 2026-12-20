# UC-KH-TIMKIEM-01 — Tìm phòng theo điểm đến, ngày và số người

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KH-TIMKIEM-01` |
| Actor | Khách (công khai — không cần đăng nhập) |
| API | `GET /api/cong-khai/phong` (mở rộng tham số), `GET /api/cong-khai/diem-den?q=` (mới) |
| Màn hình | `/phong` — hero + thanh tìm kiếm phía trên danh sách phòng |
| Quy tắc liên quan | `API-07`, `PERF-07`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `FE-PF-06`, `E2E-01..07`, `BE-SQL-*`, `BE-VD-01..05`, `NOFAB-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách đang ở `/phong` chọn được **điểm đến** (tỉnh/thành hoặc khách sạn), **ngày nhận – trả phòng**
và **số phòng – số người**, rồi nhận danh sách phòng còn bán được. Khi chưa nhập gì, trang hiện
**danh sách mặc định** toàn bộ phòng đang mở bán.

## §2. Tiền điều kiện

- Phòng hiện ở danh sách theo đúng `UC-KH-PHONG-01` §2 (`WHERE_PHONG_CONG_KHAI` + duyệt `TTDP03`).
  `WHERE_PHONG_CONG_KHAI` cũng loại phòng **vô hiệu ở mọi khung giờ** hôm nay (`VH-03`, `VH-10`), nên
  phòng khách sạn vừa ngừng bán hoàn toàn biến khỏi danh sách ngay lần đọc kế tiếp; vô hiệu **một khung
  giờ** thì phòng vẫn hiện và chỉ giá/`con_lai` của khung giờ đó về 0 (`VH-09`).
- Bộ lọc ngày dùng đúng nguồn tồn của luồng đặt phòng (`gia_phong` + `phong_ton_ngay`,
  `shared/utils/tonPhong.js` + `lichGiaCongKhai.chonDongGia`) — không tạo nguồn số liệu thứ hai.
- Gợi ý điểm đến chỉ gồm tỉnh/thành và khách sạn **đang có ít nhất một phòng công khai**.

## §3. Hậu điều kiện

- Chỉ đọc, không ghi bảng nào.

## §4. Dữ liệu vào

### `GET /api/cong-khai/phong` (bổ sung so với `UC-KH-PHONG-01` §4)

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `nhan` | `YYYY-MM-DD` | Không | Phải đi cùng `tra`; không trước hôm nay; phải là ngày có thật trong lịch |
| `tra` | `YYYY-MM-DD` | Không | Phải đi cùng `nhan`; `>= nhan`; khoảng `[nhan, tra]` ≤ 30 ngày |
| `soNguoi` | số nguyên | Không | 1–50 |
| `soPhong` | số nguyên | Không | 1–10 |

- `nhan = tra` nghĩa là tìm trong **đúng ngày đó** (sản phẩm bán theo khung giờ, không bán theo đêm).
  Validator đẩy `tra` thành ngày kế tiếp nội bộ để model luôn có khoảng `[nhan, tra)` ít nhất 1 ngày.
- Chỉ gửi một trong hai ngày ⇒ `422` ở ngày còn thiếu.
- Không gửi `soPhong` mà có `soNguoi` ⇒ sức chứa tính cho **1 phòng**.
- Có `soPhong` mà **không có ngày** ⇒ chỉ lọc theo sức chứa `phong_succhua × soPhong`; tồn kho chỉ
  kiểm được khi biết ngày nên không lọc tồn.

### `GET /api/cong-khai/diem-den`

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `q` | chuỗi | Không | ≤ 50 ký tự; rỗng ⇒ trả gợi ý mặc định |

## §5. Dữ liệu ra

### Danh sách phòng

Giữ nguyên hợp đồng `UC-KH-PHONG-01` §5 — **không thêm trường giá mới**. `meta.total` là số phòng
thoả **toàn bộ** bộ lọc (đếm bằng cùng mệnh đề `WHERE` với truy vấn dữ liệu).

### `GET /api/cong-khai/diem-den` — `200`

```json
{
  "data": {
    "q": "nha",
    "items": [
      { "loai": "khach_san", "ma": "KS00000002", "ten": "Vinpearl Beachfront Nha Trang", "th_ten": "Khánh Hòa", "so_phong": 8 },
      { "loai": "tinh", "ma": "56", "ten": "Khánh Hòa", "th_ten": null, "so_phong": 11 }
    ]
  }
}
```

- `loai`: `tinh` (tỉnh/thành) hoặc `khach_san`.
- `so_phong`: số phòng công khai của điểm đến đó.
- Tối đa **10** mục; tỉnh/thành xếp trước, rồi khách sạn; trong mỗi nhóm: khớp đầu tên → khớp
  trong tên → khớp tên tỉnh, hoà thì theo tên A→Z.
- Tìm **không dấu**: “nha trang” khớp “Nha Trang”, “khanh hoa” khớp “Khánh Hòa”
  (`shared/utils/boDauTiengViet.js`). Không cần extension `unaccent`, không đổi CSDL.

## §6. Luồng chính

1. Khách mở `/phong`. Trang gọi `GET /api/cong-khai/phong?page=1&pageSize=20` **không kèm bộ lọc** ⇒
   danh sách mặc định toàn bộ phòng đang mở bán.
2. Khách gõ vào ô “Điểm đến”; sau 300ms trang gọi `GET /api/cong-khai/diem-den?q=<từ khoá>` và hiện
   dropdown gợi ý (bàn phím: ↓ ↑ chọn, Enter lấy gợi ý, Esc đóng).
3. Khách chọn một gợi ý khách sạn ⇒ kết quả lọc theo `ks`; chọn tỉnh ⇒ lọc theo `tinh`. Khách có thể
   bỏ trống điểm đến và gõ tên phòng trực tiếp ⇒ từ khoá chạy như `q` của `UC-KH-PHONG-01`.
4. Khách chọn ngày nhận – trả (có thể cùng ngày) và/hoặc số phòng – số người, bấm **Tìm kiếm**.
5. Trang ghi bộ lọc lên URL (`q|ks|tinh|dmp|nhan|tra|soPhong|soNguoi`, `page=1`) rồi gọi lại API.
6. API lọc: mỗi ngày trong `[nhan, tra)` phải còn ít nhất `soPhong` suất của **một** khung giờ;
   nếu có `soNguoi` thì thêm `phong_succhua × soPhong >= soNguoi`. `total` đếm bằng cùng mệnh đề.
7. Giao diện hiện chip bộ lọc (mỗi chip xoá được), số phòng phù hợp và lưới thẻ phòng như cũ.
8. Khách bấm một thẻ ⇒ `/phong/:phongMa` để xem lịch giá và chọn khung giờ (UC-KH-DATPHONG-01/03).

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Không có phòng nào khớp bộ lọc | `200`, `data: []`, `total = 0`; giao diện nói rõ “Không còn phòng trống cho khoảng ngày đã chọn” (khi lọc ngày) hoặc “Không tìm thấy phòng phù hợp” |
| A2 | Khách xoá một chip bộ lọc | Bỏ đúng tham số đó, về trang 1; các bộ lọc khác giữ nguyên |
| A3 | Khách bấm “Xoá tất cả” | Bỏ toàn bộ bộ lọc, về danh sách mặc định |
| A4 | Gợi ý điểm đến không có kết quả | Dropdown ghi “Không có điểm đến nào khớp với …”, không chặn gõ tiếp |
| A5 | Danh mục phòng (`dmp`) đến từ trang khách sạn | Vẫn giữ khi lọc đúng khách sạn đó; đổi điểm đến thì bỏ danh mục |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | Chỉ gửi một trong hai ngày | `Chọn ngày trả phòng` · `Chọn ngày nhận phòng` |
| E2 | 422 | `VALIDATION_ERROR` | `tra < nhan` | `Ngày trả phòng phải sau hoặc bằng ngày nhận` |
| E3 | 422 | `VALIDATION_ERROR` | `nhan` trước hôm nay | `Ngày nhận phòng không được trước hôm nay` |
| E4 | 422 | `VALIDATION_ERROR` | Khoảng ngày > 30 | `Khoảng ngày tối đa 30 ngày` |
| E5 | 422 | `VALIDATION_ERROR` | Ngày không có trong lịch (`2026-02-31`) | `Ngày không tồn tại trong lịch` |
| E6 | 422 | `VALIDATION_ERROR` | `soNguoi` ngoài 1–50, `soPhong` ngoài 1–10 | `Phải nằm trong khoảng 1 - 50` · `Phải nằm trong khoảng 1 - 10` |
| E7 | 422 | `VALIDATION_ERROR` | `q` của gợi ý > 50 ký tự | `Từ khoá tối đa 50 ký tự` |

Giao diện kiểm cùng ràng buộc trước khi gọi API và hiện lỗi ngay dưới thanh tìm kiếm.

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachhang/congKhaiRoutes.js` — `GET /phong`, `GET /diem-den` |
| Controller | `backend/src/controllers/khachhang/congKhaiController.js` — `getDanhSachPhong`, `getDiemDen` |
| Service | `backend/src/services/khachhang/phongCongKhaiService.js` — `getDanhSachPhong`; `backend/src/services/khachhang/diemDenService.js` — `getGoiY` |
| Model | `backend/src/models/khachhang/phongCongKhaiModel.js` — `listCongKhai` + `whereConPhong`/`SO_PHONG_VAT_LY`; `backend/src/models/khachhang/diemDenModel.js` — `listTinhCoPhong`, `listKhachSanCoPhong` |
| Validator | `backend/src/validators/khachhang/congKhaiValidator.js` — `validatePhongCongKhaiListQuery`, `validateDiemDenQuery` (+ `.test.js`) |
| Shared | `backend/src/shared/utils/boDauTiengViet.js` (+ `.test.js`), `dateOnly.js`, `tonPhong.js`, `lichGiaCongKhai.js`, `phongCongKhai.js` |
| Frontend | `frontend/src/pages/khachhang/DanhSachPhong.jsx`, `frontend/src/components/khachhang/ThanhTimKiemPhong.jsx`, `frontend/src/hooks/useDiemDenGoiY.js`, `frontend/src/services/khachhang/congKhaiService.js` (`getDiemDen`), `frontend/src/utils/giaHieuLuc.js` (`homNayYmd`, `ngayVn`), `frontend/src/hooks/usePagedList.js`, `frontend/src/hooks/useDebouncedValue.js` |

## §10. Tiêu chí nghiệm thu

- [ ] Given mở `/phong` không có tham số, Then gọi `GET /api/cong-khai/phong?page=1&pageSize=20` và
  hiện toàn bộ phòng đang mở bán (hiện tại 11 phòng, `total = 11`).
- [ ] Given `ks=KS00000002`, Then `total = 8`; Given `tinh=56`, Then `total = 11`; Given `soNguoi=4`,
  Then `total = 5`; Given `soPhong=2&soNguoi=8`, Then chỉ còn phòng sức chứa 4 hoặc 8 còn đủ 2 suất.
- [ ] Given `nhan=2026-12-20&tra=2026-12-22`, Then mỗi ngày 20 và 21 phải còn ít nhất một khung giờ
  trống; ngày 22 **không** xét (ngày trả).
- [ ] Given `nhan = tra`, Then tìm trong đúng ngày đó (không trả về toàn bộ danh sách).
- [ ] Given thiếu một trong hai ngày hoặc `tra < nhan` hoặc khoảng > 30 ngày, Then `422` với message
  đúng bảng §8; giao diện hiện lỗi dưới thanh tìm kiếm và **không** gọi API.
- [ ] Given gõ “nha” ở ô điểm đến, Then dropdown có khách sạn “Vinpearl Beachfront Nha Trang” và
  “Vinpearl Resort Spa Nha Trang Bay”; gõ “khanh” ra “Khánh Hòa”; gõ “xyz” hiện “Không có điểm đến nào khớp”.
- [ ] Given chọn một gợi ý khách sạn rồi bấm Tìm kiếm, Then URL có `ks=…`, danh sách chỉ còn phòng của
  khách sạn đó và có chip “Khách sạn: …” xoá được.
- [ ] Given bộ lọc ngày cho kết quả rỗng, Then trạng thái rỗng ghi rõ khoảng ngày và nút “Xoá bộ lọc”.
- [ ] Given chọn `soPhong = 2`, Then đầu danh sách ghi “Giá trên thẻ là giá cho 1 phòng”.
- [ ] Given đổi trang khi đang lọc, Then `page` đổi nhưng bộ lọc giữ nguyên; đổi bộ lọc thì về trang 1.
- [ ] Given màn hình 320 / 768 / 1280 / 1920 / 2560px, Then thanh tìm kiếm không tràn ngang, ô điểm đến
  và ô ngày co giãn hết hàng; dropdown gợi ý không đè lên nút “Tìm kiếm”.
- [ ] Given khách sạn vừa **vô hiệu phòng đại diện** (`UC-KS-VOHIEU-01`), Then lần tìm kế tiếp không
  còn phòng đó và `total` giảm đúng 1 (`VH-03`); vô hiệu **phòng vật lý** thì phòng vẫn hiện nhưng
  `con_lai` giảm (`VH-05`).
- [ ] Given khách sạn **vô hiệu một khung giờ** của phòng, Then phòng vẫn hiện, giá của khung giờ bị vô
  hiệu về 0 ở mọi ngày, các khung giờ khác giữ nguyên (`VH-09`, `VH-11`).
- [ ] `npm test` (backend), `npm run build` + eslint (frontend) qua.

## §11. Chênh lệch với code hiện tại

- Trước UC này `/phong` chỉ có ô từ khoá `q` + chip `ks`/`dmp`; **chưa có** ngày, số người, số phòng
  và **chưa có** gợi ý điểm đến.
- Dữ liệu giá hiện rất mỏng (phần lớn dòng `MẶC ĐỊNH` mở vô hạn từ 16–17/12/2026): tìm ngày rất xa có
  thể trả `total = 0` dù phòng vẫn đang bán. Giao diện ghi rõ “không còn phòng trống cho khoảng ngày”
  và gợi ý đổi ngày; **không** giả vờ là hết phòng.
- Lọc theo ngày **không** thay việc chọn khung giờ: kết quả chỉ đảm bảo mỗi ngày còn ít nhất một khung;
  khách chọn khung cụ thể ở trang chi tiết.
- Ô **“Mã ưu đãi”** trong ảnh mẫu **không làm** vì chưa có API/UC voucher cho khách công khai — không
  dựng ô giả.
- Trang khách sạn `/khachsan/:ksMa` **giữ nguyên**, không nhận ngày/số người từ URL ở lần này.

## §12. Câu hỏi mở

- Đã chốt (17/12/2026): hero đặt trên `/phong`; điểm đến gợi ý cả tỉnh và khách sạn; ngày lọc theo
  “mỗi ngày còn ít nhất một khung giờ”; số người lọc theo `succhua × soPhong`; thẻ vẫn hiện “Giá từ”;
  phạm vi chỉ tìm kiếm + danh sách (không đặt nhanh, không voucher).
- Cần chốt sau (không chặn): có truyền ngày/số người sang trang khách sạn để giữ bộ lọc khi bấm tên
  khách sạn không; có hiện “giá thấp nhất trong kỳ” thay “Giá từ” không.
