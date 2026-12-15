# UC-KS-DICHVUKS-01 — Quản lý dịch vụ khách sạn (danh mục + dịch vụ, khu phục vụ, ảnh, giá)

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-DICHVUKS-01` |
| Actor | `khachsan` |
| API | `GET /api/danh-muc-dich-vu-ks/page`, `GET /api/danh-muc-dich-vu-ks` (lookup), `POST/PUT/DELETE /api/danh-muc-dich-vu-ks`; `GET /api/dich-vu-ks/page`, `GET /api/dich-vu-ks/:id`, `GET /api/dich-vu-ks/:id/ton?soNgay=7` (**mới**, chỉ đọc tồn theo ngày), `POST/PUT/DELETE /api/dich-vu-ks`, `GET/POST /api/dich-vu-ks/:id/hinh-anh`, `PUT/DELETE /api/dich-vu-ks/:id/hinh-anh/:hinhAnhId`, `GET/POST /api/dich-vu-ks/:id/gia`, `PUT/DELETE /api/dich-vu-ks/:id/gia/:giaId` |
| Màn hình | `/hotel/dich-vu` — menu **Quản lý dịch vụ** (một mục duy nhất), bố cục master–detail: cột trái *Danh mục dịch vụ*, cột phải *lưới dịch vụ của danh mục đang chọn*. `/hotel/danh-muc-dich-vu-ks` redirect về `/hotel/dich-vu` |
| Quy tắc liên quan | `BE-AUTH-10`, `BE-GEN-04`, `BE-TX-01..03`, `BE-SQL-01/04`, `EXT-02/04/08`, `FE-PAG-01..16`, `FE-LZY-01..08`, `FE-RSP-02/05/12/13/19/21`, `FE-FM-01..07`, `FE-NT-01..04`, `FE-PG-03` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Chủ khách sạn quản lý dịch vụ trong **một trang duy nhất**: cột trái quản lý danh mục dịch vụ (thêm/sửa/xoá, icon), cột phải xem và thao tác dịch vụ của danh mục đang chọn (chọn khu phục vụ, ngành lá, thuộc tính, ảnh, mốc giá). Bấm thẻ dịch vụ mở drawer Sửa đầy đủ; drawer Sửa hiện thêm khối **Tồn 7 ngày tới** (chỉ đọc, `UC-KH-DATPHONG-02`) để biết trần suất/ngày đang bị trừ thế nào.

## §2. Tiền điều kiện

- Đăng nhập role `hotel`; `ks_ma` lấy từ token (`getHotelId`), không nhận từ client.
- Khách sạn đã có ít nhất 1 **khu** (dịch vụ bắt buộc thuộc ≥ 1 khu); danh mục dịch vụ tạo ngay trong cột trái của trang (nếu chưa có, panel phải hiện gợi ý tạo danh mục).
- `nganhdichvu` (dùng chung toàn sàn) có ngành lá; `loaidichvuks` là danh mục tra cứu công khai.
- Bảng nối `dichvuks_khu` đã được tạo bằng migration `backend/db/migrations/001_create_dichvuks_khu.sql`.
- Bảng `dichvutonngay` đã tồn tại (`backend/db/migrations/011_dichvutonngay.sql`) — chỉ **đọc** ở
  endpoint `/:id/ton`; đợt này chưa có API ghi tồn.

## §3. Hậu điều kiện

- `dichvuks` có bản ghi mới với mã `DVS…` do hệ thống sinh; các liên kết khu nằm trong `dichvuks_khu`;
  mốc giá đầu tiên nằm trong `gia_dich_vu` (`gdv_thoidiem = NOW()`); ảnh trong `dichvuks_hinhanh`.
- Tạo dịch vụ thiếu giờ phục vụ hoặc thiếu giá bị chặn `422` — không phát sinh bản ghi.
- `dvks_soluotphucphutoidatrongngay` bắt buộc `>= 1` (trần tồn mỗi ngày); giá trị `0`/rỗng bị chặn `422`.
- `GET /api/dich-vu-ks/:id/ton` **không ghi bảng nào**, không đổi `dichvutonngay`.
- `danhmucdichvuks` có bản ghi mới mã `DVKS…` (icon tuỳ chọn); xoá danh mục thì dịch vụ bên trong giữ nguyên với `dmdvks_ma = NULL`.
- Sửa danh mục là **sửa từng phần**: trường không gửi lên giữ nguyên giá trị cũ (sửa tên không làm mất icon/mô tả).
- Danh sách tải lại đúng trang hiện tại; dòng cuối của trang cuối bị xóa thì lùi 1 trang; badge đếm danh mục và số "Chưa phân loại" được cập nhật.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `dmdvks_ten` (danh mục) | chuỗi | Có | ≤ 50 ký tự |
| `dmdvks_mota` (danh mục) | chuỗi | Không | text |
| `iconFile` (danh mục) | file | Không | jpeg/png/webp, ≤ 2MB (`multer`); lưu `/uploads/icons/...`. Khi **sửa** mà không chọn tệp mới thì icon đã lưu **giữ nguyên** (trường `dmdvks_icon` vắng mặt trong body) |
| `dvks_ten` | chuỗi | Có | ≤ 50 ký tự |
| `dvks_mota` | chuỗi | Không | text |
| `dvks_khunggiobatdauphucvu` | `HH:MM` | Có (khi tạo) | Bắt buộc khi tạo; nếu có cả hai thì **bắt đầu < kết thúc** (không hỗ trợ qua đêm) |
| `dvks_khunggiothoiphucvu` | `HH:MM` | Có (khi tạo) | như trên |
| `dvks_soluotphucphutoidatrongngay` | số nguyên | Có | `>= 1` (trần suất mỗi ngày của dịch vụ, dùng để tính tồn — `UC-KH-DATPHONG-02`). Giá trị thiếu/`0`/âm ⇒ `422`. Form Thêm mặc định `1` |
| `ndv_ma` | chuỗi | Có | ≤ 10; phải là **ngành lá** tồn tại (không có `ndv_cha` con) |
| `dmdvks_ma` | chuỗi | Có | ≤ 10; thuộc đúng khách sạn đang đăng nhập |
| `ldvdl_ma` | chuỗi | Không | ≤ 10; tồn tại trong `loaidichvuks` |
| `khuMa` | mảng chuỗi | Có | ≥ 1 khu; mọi khu thuộc đúng khách sạn; ≤ 50 phần tử |
| `hinhAnhFile` | file | Không | jpeg/png/webp, ≤ 5MB (`multer` chặn ở backend) |
| `dvksha_link` | chuỗi | Có (khi thêm ảnh) | Đường dẫn `/uploads/...` hoặc URL do client gửi |
| `dvksha_mota`, `dvksha_sothutu`, `dvksha_anhchinh` | chuỗi/số/bool | Không | `sothutu` ≥ 0; ảnh chính duy nhất mỗi dịch vụ |
| `gdv_thoidiem` | `datetime-local` | Không | Mặc định thời điểm hiện tại |
| `gdv_gia` | số | Có (khi tạo dịch vụ) | ≥ 0, tối đa `numeric(15,2)`; **bắt buộc khi tạo** (mốc giá đầu tiên, ghi cùng transaction); khi **sửa** thì không gửi, giá quản lý ở panel Bảng giá |

Bốn cột `dvks_danhgia`, `dvks_luotxem`, `dvks_luotthich`, `dvks_luotmua` **không nhận từ client** (khóa theo quyết định 12/12/2026); bản ghi mới nhận mặc định của DB (`0`/`NULL`).

## §5. Dữ liệu ra

`GET /api/dich-vu-ks/page?page&pageSize&q&khuMa&dmdvksMa&chuaPhanLoai` — mỗi dòng kèm `anh_chinh` (ảnh chính, rỗng nếu chưa có) và `dmdvks_icon` (icon danh mục, dùng làm ảnh dự phòng trên thẻ):

```json
{
  "data": [
    {
      "dvks_ma": "DVS0000001",
      "dvks_ten": "Buffet sáng",
      "dmdvks_ma": "DVKS000001",
      "dmdvks_ten": "Dịch vụ ăn uống",
      "dmdvks_icon": "/uploads/icons/icon-....png",
      "ndv_ten": "Dịch vụ khách sạn",
      "ldvks_ten": "Đồ ăn",
      "khu_ma_list": ["KHU0000001"],
      "khu_ten": "Khu A",
      "anh_chinh": "/uploads/dichvuks/anh-....jpg",
      "dvks_khunggiobatdauphucvu": "06:00:00",
      "dvks_soluotphucphutoidatrongngay": 50
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

- `chuaPhanLoai=1` lọc `dmdvks_ma IS NULL` (dịch vụ có danh mục đã bị xoá) — dùng cho nhóm "Chưa phân loại" ở cột trái.
- `GET /api/danh-muc-dich-vu-ks/page` trả thêm `so_dich_vu` (số dịch vụ đang thuộc danh mục, đếm trong phạm vi khách sạn) để hiển thị badge/dòng phụ ở cột trái.

`GET /api/dich-vu-ks/:id/ton?soNgay=7` — **mới**, `verifyToken` + `requireRole('hotel')`, chỉ đọc
(`UC-KH-DATPHONG-02` §5):

```json
{
  "data": {
    "dvks_ma": "DVS0000002",
    "dvks_ten": "Buffet sáng",
    "toi_da": 200,
    "tu_ngay": "2026-12-15",
    "den_ngay": "2026-12-21",
    "ton_theo_ngay": [
      { "ngay": "2026-12-15", "toi_da": 200, "da_dung": 0, "con_lai": 200 },
      { "ngay": "2026-12-16", "toi_da": 200, "da_dung": 200, "con_lai": 0 }
    ]
  }
}
```

- Cùng công thức với trang khách: `con_lai = LEAST(COALESCE(dvtn_conlai, cap), cap)`; thiếu dòng ⇒
  `cap`; `cap = 0` (dữ liệu cũ) ⇒ `con_lai = null` (“Không giới hạn”).
- `:id` phải thuộc đúng khách sạn đang đăng nhập (404 như `GET /:id`, không lộ dịch vụ khách sạn khác).
- Ngày trả dạng `YYYY-MM-DD` (`TO_CHAR`) để không lệch múi giờ; `soNgay` mặc định 7, tối đa 30.

## §6. Luồng chính

1. Vào `/hotel/dich-vu`: tải song song (a) danh sách **danh mục** phân trang server (20/trang, `paramKey=dmdvksPage`), (b) số dịch vụ "Chưa phân loại", (c) 4 danh mục chọn (khu, danh mục, ngành lá, loại). Danh mục đầu tiên được chọn tự động; đang chọn danh mục nào thì nạp **dịch vụ của danh mục đó** (phân trang server, `paramKey=dvksPage`).
2. Cột trái: mỗi dòng có icon, tên, "n dịch vụ", nút sửa/xoá (hiện khi hover hoặc đang chọn); dòng cuối là nhóm **Chưa phân loại** (chỉ hiện khi có dịch vụ mồ côi). Nút `+` mở drawer thêm danh mục (tên, mô tả, icon 1 ảnh).
3. Cột phải: header tên danh mục + badge "n dịch vụ" + mô tả + nút **Thêm dịch vụ**; ô tìm kiếm (debounce 300ms) và lọc theo khu. Đổi danh mục / từ khoá / khu ⇒ danh sách dịch vụ về trang 1 (FE-PAG-05).
4. Lưới thẻ dịch vụ (tự động 1→n cột theo bề rộng panel): ảnh chính (dự phòng icon danh mục), tên, ngành, khu, "Xem chi tiết"; nút sửa/xoá hiện khi hover. Bấm thẻ ⇒ mở drawer **Sửa** đầy đủ (form + thư viện ảnh + mốc giá).
5. **Thêm dịch vụ**: drawer điền sẵn danh mục đang chọn; nhập tên, giờ bắt đầu/kết thúc (bắt buộc),
   **số suất tối đa/ngày (bắt buộc, mặc định `1`, `>= 1`)**, ngành lá, loại, **giá dịch vụ (bắt buộc)**,
   tick ≥ 1 khu, chọn nhiều ảnh ngay trong drawer. Lưu ⇒ backend kiểm tra quyền sở hữu danh mục + khu,
   sinh mã `DVS` + 7 số, ghi `dichvuks` + `dichvuks_khu` + mốc giá đầu tiên (`GDV` + 7 số,
   `gdv_thoidiem = NOW()`) trong **một** transaction; ảnh chờ được tải lên ngay sau khi tạo (lần lượt,
   ảnh đầu là ảnh chính), ảnh lỗi báo số lượng.
6. **Sửa**: drawer nạp dòng đang chọn (gồm `khu_ma` tách từ `khu_ma_list`); lưu thay toàn bộ liên kết khu
   trong cùng transaction; đổi danh mục thì badge đếm của cả hai danh mục được tải lại. Drawer Sửa gọi
   `GET /api/dich-vu-ks/:id/ton?soNgay=7` và hiện khối **Tồn 7 ngày tới** ngay dưới ô số suất/ngày
   (loading / rỗng / lỗi + **Thử lại**); drawer Thêm không gọi endpoint này (chưa có `dvks_ma`).
7. **Xoá dịch vụ**: hỏi xác nhận; dòng cuối của trang cuối thì lùi 1 trang; nếu đã nằm trong chi tiết hoá đơn (`chitiethd_dv` RESTRICT) ⇒ 409, giữ nguyên bản ghi.
8. **Xoá danh mục**: hộp xác nhận ghi rõ "n dịch vụ bên trong sẽ chuyển sang *Chưa phân loại* (không bị xoá)" — FK `dichvuks.dmdvks_ma` là `ON DELETE SET NULL`; sau khi xoá, nhóm *Chưa phân loại* xuất hiện ở cột trái và nhận đúng số dịch vụ.
9. **Ảnh**: khi Thêm — chọn nhiều ảnh trong drawer, tải lên sau khi lưu; khi Sửa — ô chọn tệp nhận **nhiều ảnh một lần**, hiện lưới xem trước (khung 4:3, `object-contain`, đúng tỉ lệ) kèm nút bỏ từng tệp, bấm **Thêm N ảnh** thì tải lần lượt từng tệp (API nhận 1 tệp/request) và đếm tiến độ `2/5`; dịch vụ chưa có ảnh thì ảnh đầu tiên thành ảnh chính, đặt ảnh chính (các ảnh khác bỏ cờ), xoá ảnh kèm xoá file trong `public/uploads`; trần 100 ảnh/dịch vụ.
10. **Giá**: thêm mốc giá (mặc định bây giờ), xoá từng mốc; danh sách sắp xếp mốc mới nhất trước.
11. Lưu thành công ⇒ đóng drawer, toast, tải lại danh sách dịch vụ + badge đếm danh mục + số "Chưa phân loại".

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Chưa có danh mục dịch vụ nào | Cột trái rỗng + panel phải hiện nút "Thêm danh mục"; drawer dịch vụ nhắc "Chưa có danh mục. Tạo danh mục ở cột bên trái trước khi thêm dịch vụ." |
| A2 | Chưa có khu nào | Form dịch vụ gợi ý tạo khu ở `/hotel/khu-tang`; bấm Lưu bị chặn 422 |
| A3 | Sửa dịch vụ cũ đang thiếu giờ (tạo trước 15/12/2026) | Vẫn lưu được nếu giờ còn trống (chỉ **tạo** mới bắt buộc giờ); nên bổ sung giờ để khách thấy khung phục vụ |
| A4 | Xoá hết khu của dịch vụ | Bị chặn 422: phải chọn ít nhất 1 khu |
| A5 | Danh mục bị xoá còn dịch vụ | Dịch vụ giữ nguyên, `dmdvks_ma = NULL`, gom vào nhóm "Chưa phân loại"; nhóm này không cho thêm dịch vụ mới |
| A6 | Xem nhóm "Chưa phân loại" | Chỉ tìm kiếm được, không lọc khu; sửa dịch vụ để gán lại danh mục |
| A7 | Sửa dịch vụ cũ có `dvks_soluotphucphutoidatrongngay = 0` | Form hiện `0`; Lưu mà không sửa ⇒ `422` (bắt buộc `>= 1`). Bảng tồn đọc theo hướng phòng thủ: `con_lai = null` ⇒ “Không giới hạn” |
| A8 | Mở drawer Sửa, chưa tải xong tồn | Khối tồn hiện “Đang tải tồn…”, không chặn form |
| A9 | Gọi tồn thất bại | Khối tồn hiện lỗi + nút **Thử lại**; form vẫn sửa/lưu được |
| A10 | Dịch vụ chưa có dòng `dichvutonngay` | Khối tồn hiện đủ 7 ngày `còn <trần>` (không phải “Chưa có dữ liệu tồn”) |
| A11 | Số suất/ngày đổi từ 200 xuống 50 khi đã có dòng tồn | Lưu bình thường (không đổi cấu trúc); lần đọc sau kẹp `con_lai = min(dvtn_conlai, 50)`, **không hồi tố** |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | Thiếu tên / quá 50 ký tự | `Bắt buộc nhập` / `Không được vượt quá 50 ký tự` |
| E2 | 422 | `VALIDATION_ERROR` | Giờ sai định dạng hoặc kết thúc ≤ bắt đầu | `Giờ phải có dạng HH:MM` / `Giờ kết thúc phải sau giờ bắt đầu` |
| E3 | 422 | `VALIDATION_ERROR` | Không chọn khu / khu lạ | `Phải chọn ít nhất một khu` / `Khu không thuộc khách sạn` |
| E4 | 422 | `VALIDATION_ERROR` | Danh mục không thuộc khách sạn | `Danh mục dịch vụ không thuộc khách sạn` |
| E5 | 422 | `VALIDATION_ERROR` | Ngành không tồn tại hoặc không phải ngành lá | `Ngành dịch vụ không hợp lệ` / `Phải chọn ngành dịch vụ lá` |
| E6 | 404 | `NOT_FOUND` | Mã không tồn tại hoặc thuộc khách sạn khác | `Không tìm thấy dịch vụ` |
| E7 | 409 | `FK_CONSTRAINT` | Xóa dịch vụ đã dùng trong hóa đơn | `Không thể xóa dịch vụ vì đã được sử dụng` |
| E8 | 401/403 | `UNAUTHORIZED` / `FORBIDDEN` | Thiếu/sai token, role khác `hotel` | theo `errorHandler` |
| E9 | 422 | `VALIDATION_ERROR` | Tạo dịch vụ thiếu giờ bắt đầu/kết thúc | `Bắt buộc nhập giờ bắt đầu phục vụ` / `Bắt buộc nhập giờ kết thúc phục vụ` |
| E10 | 422 | `VALIDATION_ERROR` | Tạo dịch vụ thiếu giá hoặc giá âm | `Bắt buộc nhập giá dịch vụ` / `Phải nằm trong khoảng 0 - …` |
| E11 | 422 | `VALIDATION_ERROR` | Số suất/ngày thiếu, `0`, âm hoặc không nguyên | `Bắt buộc nhập số lượt phục vụ tối đa mỗi ngày (ít nhất 1)` / `Phải là số nguyên từ 1 trở lên` |
| E12 | 422 | `VALIDATION_ERROR` | `soNgay` của `GET /:id/ton` ngoài 1..30 hoặc không nguyên | `Số ngày phải là số nguyên trong khoảng 1 - 30` |
| E13 | 404 | `NOT_FOUND` | `:id` của `GET /:id/ton` không thuộc khách sạn đang đăng nhập | `Không tìm thấy dịch vụ` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Migration | `backend/db/migrations/001_create_dichvuks_khu.sql`; `011_dichvutonngay.sql` (+ `.down.sql`, dữ liệu mẫu `011_dichvutonngay_mau.sql`) |
| Model | `backend/src/models/khachsan/dichVuKSModel.js`, `danhMucDichVuKSModel.js` (`so_dich_vu`), `dichVuKSHinhAnhModel.js`, `dichVuKSGiaModel.js`; `backend/src/models/shared/tonDichVuModel.js` (`getTheoKhoang`) |
| Service | `backend/src/services/khachsan/dichVuKSService.js` (`getTon`), `danhMucDichVuKSService.js`, `dichVuKSHinhAnhService.js`, `dichVuKSGiaService.js` |
| Util thuần | `backend/src/shared/utils/tonDichVu.js` (`buildTonTheoNgay`, `gomTonTheoDichVu`) |
| Validator | `backend/src/validators/khachsan/dichVuKSValidator.js` (`chuaPhanLoai`, `validateDichVuKSCreateBody` — bắt buộc giờ + giá khi tạo; số suất/ngày `>= 1`; `validateDichVuKSTonQuery`), `danhMucDichVuKSValidator.js`, `dichVuKSHinhAnhValidator.js`, `dichVuKSGiaValidator.js` |
| Controller | `backend/src/controllers/khachsan/dichVuKSController.js` (`getTon`), `danhMucDichVuKSController.js`, `dichVuKSHinhAnhController.js`, `dichVuKSGiaController.js` |
| Route | `backend/src/routes/khachsan/dichVuKSRoutes.js` (`GET /:id/ton`), `danhMucDichVuKSRoutes.js` + mount trong `server.js` |
| FE Service | `frontend/src/services/khachsan/dichVuKSService.js` (`getTon`), `danhMucDichVuKSService.js` |
| FE Hook | `usePagedList.js` (2 danh sách, `paramKey` riêng), `useDichVuKSOptions.js`, `useDichVuKSDrawer.js`, `useDanhMucDichVuKSDrawer.js` (drawer danh mục), `useDichVuKSChuaPhanLoai.js` (số dịch vụ mồ côi), `useDichVuKSAnhTam.js`, `useDichVuKSHinhAnh.js`, `useDichVuKSGia.js`, `useTonDichVuKS.js` (**mới**) |
| FE Component | `frontend/src/components/hotel/dichvuks/`: `DanhMucDichVuKSList.jsx`, `DanhMucDichVuKSDrawer.jsx`, `DichVuKSCard.jsx`, `DichVuKSForm.jsx`, `TonDichVuKSBlock.jsx` (**mới**), `DichVuKSThongTinFields.jsx`, `DichVuKSKhuPicker.jsx`, `DichVuKSFilters.jsx`, `DichVuKSAnhTamPicker.jsx`, `DichVuKSHinhAnhPanel.jsx`, `DichVuKSGiaPanel.jsx`, `dichVuKSFormShared.jsx` |
| FE Page | `frontend/src/pages/hotel/DichVuKSCRUD.jsx` (trang gộp) |
| FE Route/Menu | `frontend/src/routes/HotelRoutes.jsx` (`dich-vu`; `danh-muc-dich-vu-ks` → `<Navigate replace>`), `pages/hotel/Dashboard.jsx` (1 mục "Quản lý dịch vụ"), `pages/hotel/HotelOverview.jsx` |

## §10. Tiêu chí nghiệm thu

- [ ] Given đăng nhập khách sạn A, When mở `/hotel/dich-vu`, Then chỉ thấy dịch vụ gắn khu thuộc khách sạn A. *(chưa kiểm được cross-tenant: DB dev chỉ có 1 khách sạn `KS0000001`; điều kiện `OWNED` đã có trong `dichVuKSModel.buildWhere`)*
- [x] Sidebar còn **một** mục "Quản lý dịch vụ"; `/hotel/danh-muc-dich-vu-ks` tự chuyển về `/hotel/dich-vu`.
- [x] Cột trái + cột phải là 2 danh sách phân trang server độc lập (`dmdvksPage` / `dvksPage`); đổi danh mục/từ khoá/khu ⇒ dịch vụ về trang 1.
- [x] Danh mục hiển thị icon, tên, "n dịch vụ"; thêm/sửa/xoá danh mục ngay trong cột trái.
- [x] Given danh mục đã có icon, When sửa tên (không chọn tệp mới), Then icon trong DB và trên danh sách **không đổi** (kiểm 15/12/2026 qua UI + API).
- [x] Given danh mục đã có icon, When chọn tệp icon khác rồi Lưu, Then `dmdvks_icon` đổi sang tệp mới và tệp cũ bị xoá khỏi `public/uploads/icons` (kiểm 15/12/2026).
- [x] Given form hợp lệ, When Lưu, Then bản ghi mới có mã `DVS…`, đủ liên kết khu, hiện ngay trong danh sách.
- [x] Given chọn 2 khu, When Lưu, Then `dichvuks_khu` có đúng 2 dòng và bảng hiển thị cả 2 tên khu.
- [x] Given giờ bắt đầu 22:00, kết thúc 06:00, When Lưu, Then 422 (không hỗ trợ qua đêm).
- [x] Given dịch vụ đã có trong `chitiethd_dvks`, When Xóa, Then 409 và bản ghi còn nguyên.
- [x] Given tải ảnh đầu tiên, Then ảnh đó có `dvksha_anhchinh = true`; đặt ảnh khác làm chính thì ảnh cũ thành `false`.
- [x] Given chọn 2 ảnh ngay trong drawer Thêm rồi Lưu, Then dịch vụ được tạo và 2 dòng `dichvuks_hinhanh` xuất hiện (`sothutu` 0/1, ảnh 0 là ảnh chính); bỏ hết ảnh trước khi Lưu thì chỉ tạo dịch vụ.
- [x] Given thêm 2 mốc giá, Then danh sách giá sắp xếp mốc mới nhất trước.
- [x] Given chọn **2 tệp một lần** trong panel ảnh của dịch vụ đã lưu, Then lưới xem trước hiện đủ 2 ảnh
  (khung 4:3 199×149, `object-contain` — ảnh ngang và ảnh dọc cùng khung, không cắt mép), nút đổi thành
  **Thêm 2 ảnh**; bấm nút ⇒ 2 request `POST /hinh-anh` trả `201`, panel `Hình ảnh (2)` → `(4)`, DB có
  `sothutu` 2 và 3, cả hai `anhchinh = false` (ảnh chính cũ giữ nguyên). Kiểm 16/12/2026 rồi xoá 2 ảnh thử.
- [x] Given xoá ảnh vừa thêm, Then hộp xác nhận hiện ra, sau khi xác nhận panel về `(2)` và file trong
  `backend/public/uploads/dichvuks` bị xoá theo (kiểm bằng `existsSync`).
- [ ] Given tạo dịch vụ thiếu giờ bắt đầu/kết thúc, Then `422` và không có bản ghi `dichvuks` mới.
- [ ] Given tạo dịch vụ thiếu giá, Then `422`; Given đủ thông tin + giá `150000`, Then `dichvuks` có 1 dòng và `gia_dich_vu` có đúng 1 mốc giá của dịch vụ đó.
- [ ] Given sửa dịch vụ đã có (không gửi `gdv_gia`), Then lưu được và bảng giá giữ nguyên.
- [x] Bấm thẻ dịch vụ mở drawer Sửa đầy đủ (form + ảnh + giá).
- [ ] Given sửa `DVS0000002` (trần 200), When mở drawer, Then khối **Tồn 7 ngày tới** hiện đủ 7 chip
  (`dd/MM` + `còn 200` khi chưa có dòng `dichvutonngay`), có dòng `trần 200 suất/ngày`, **không** phát
  sinh request ghi nào (`Network` chỉ có `GET /api/dich-vu-ks/:id/ton?soNgay=7`).
- [ ] Given có dòng `(DVS0000002, ngày mai, 0)`, Then chip ngày mai đỏ + **“Hết chỗ”**; các ngày khác vẫn
  `còn 200`.
- [ ] Given ô số suất/ngày để trống hoặc `0`, When Lưu, Then `422` với message ở E11 và dịch vụ **không**
  đổi trong DB.
- [ ] Given ô số suất/ngày `50`, When Lưu, Then `200`; mở lại drawer thấy `trần 50 suất/ngày` và các
  ngày có dòng tồn bị kẹp không vượt `50`.
- [ ] Given mở drawer **Thêm dịch vụ**, Then ô số suất/ngày mặc định `1`, **không** có khối tồn (A13).
- [ ] Given `GET /api/dich-vu-ks/<mã của khách sạn khác>/ton`, Then `404` (không lộ dữ liệu).
- [x] Given danh mục còn 1 dịch vụ, When xoá danh mục, Then hộp xác nhận nêu rõ số dịch vụ; dịch vụ không bị xoá, chuyển sang nhóm "Chưa phân loại" (đã kiểm qua UI + DB, dọn dữ liệu thử).
- [x] Danh sách phân trang server (`?page&pageSize`), thanh phân trang vẫn hiện khi rỗng (`0–0 / 0`); cột trái dùng biến thể `compact` để không vỡ dòng ở panel 320px.
- [x] Không tràn ngang ở 320 / 768 / 1440 / 2560px (`documentElement.scrollWidth = clientWidth` trên từng bề rộng); mobile xếp dọc, desktop master–detail.
- [x] Hộp thoại thêm/sửa là popup giữa, chiếm 80% vùng nội dung còn lại (trừ sidebar; mobile 92% × 88%), form 2 cột từ `md`, cuộn dọc trong thân, không che sidebar.

## §11. Chênh lệch với code hiện tại

- Đã hết chênh lệch kiến trúc: model/service/validator/controller/route + page + route lazy + menu đã có; `server.js` đã mount `/api/dich-vu-ks` và `/api/danh-muc-dich-vu-ks`.
- DB đã có bảng nối `dichvuks_khu` nhờ migration 001 (chạy 12/12/2026), khớp quan hệ n-n `KHU–DICHVUKS` trong CDM.
- Dữ liệu dev hiện có (dữ liệu người dùng, không xoá): `danhmucdichvuks` 1 dòng `DVKS000001` "sế" (có icon), `dichvuks` 1 dòng `DVS0000001` "sé"; `dichvuks_hinhanh` 0; khu `KHU0000001` "Khu A".
- `DVS0000001` tạo trước quy định 15/12/2026 nên **chưa có mốc giá** trong `gia_dich_vu`; dịch vụ mới tạo từ nay luôn có mốc giá đầu tiên. Trang khách hiện “Chưa có giá” cho dịch vụ cũ (`UC-KH-PHONG-02` A2).
- Xoá mốc giá cuối cùng trong panel Bảng giá **chưa bị chặn** (chỉ chặn ở bước tạo); nếu khách sạn xoá hết, dịch vụ quay lại trạng thái “Chưa có giá”.
- Danh mục dịch vụ dùng prefix `DVKS` + 6 số; module này dùng `DVS` + 7 số để không trùng định dạng mã.
- Sửa danh mục dịch vụ là **sửa từng phần** (15/12/2026): `danhMucDichVuKSValidator.validateDanhMucDichVuKSBody` chỉ trả trường client gửi,
  `danhMucDichVuKSModel.update` chỉ `SET` các cột đó. Trước bản vá, `PUT` thiếu `dmdvks_icon` ghi `NULL` nên sửa tên làm mất icon đã lưu
  (tệp vẫn còn trong `public/uploads/icons` nhưng DB mất đường dẫn).
- Dữ liệu dev bị ảnh hưởng: `DVKS000001` ("Dịch Vụ Ăn Uống") đã mất `dmdvks_icon` trước bản vá; tệp `icon-21bbef21-9d2f-4d6b-be1f-e84f9d8d24cf.jpg`
  vẫn còn trong `public/uploads/icons`. Gán lại (người dùng tự chạy):
  `UPDATE danhmucdichvuks SET dmdvks_icon = '/uploads/icons/icon-21bbef21-9d2f-4d6b-be1f-e84f9d8d24cf.jpg' WHERE dmdvks_ma = 'DVKS000001';`
- Trang `DanhMucDichVuKSCRUD.jsx` và `dichVuKSColumns.jsx` đã xoá sau khi gộp; API danh mục vẫn giữ nguyên hợp đồng (chỉ thêm field `so_dich_vu`).
- Từ 15/12/2026: `dvks_soluotphucphutoidatrongngay` là **trần suất mỗi ngày** và **bắt buộc `>= 1`**
  khi lưu (trước đây không bắt buộc, `0` = không giới hạn). Dữ liệu cũ `0` vẫn đọc được và hiểu là
  “không giới hạn” (`UC-KH-DATPHONG-02` §5). **Không** đặt `DEFAULT 1` ở CSDL (không sửa cấu trúc bảng);
  form Thêm mặc định `1`, validator chặn giá trị thiếu.
- Bảng `dichvutonngay` chỉ **đọc** ở đợt này; chưa có màn/endpoint cho khách sạn sửa tay số còn lại hay
  nạp tồn ban đầu — phải dùng SQL (migration `011_dichvutonngay_mau.sql`).

## §12. Câu hỏi mở

- Không còn câu hỏi chặn. Đã chốt 12/12/2026: gộp 2 mục menu thành một trang master–detail; giữ `/hotel/dich-vu` và redirect route danh mục; thẻ dịch vụ hiện ảnh chính + tên + ngành + khu; bấm thẻ mở drawer Sửa; panel phải tìm chung + lọc khu; thêm field `anh_chinh`, `dmdvks_icon`, `so_dich_vu` vào API danh sách; xoá danh mục vẫn cho phép và chuyển dịch vụ sang "Chưa phân loại".
- Ghi nhận rủi ro dữ liệu (không chặn trong UC này): xoá `khu` làm mất liên kết `dichvuks_khu` (CASCADE); dịch vụ không còn khu nào sẽ không hiện trong danh sách của khách sạn.
- Còn 1 tiêu chí §10 chưa đo được trong môi trường dev: kiểm cross-tenant (chỉ có 1 khách sạn). Cần đo lại khi có thêm khách sạn thứ 2.
- Chốt 15/12/2026 (yêu cầu “hiển thị dịch vụ theo khu cho khách xem”): **chặn tạo** dịch vụ thiếu thông tin —
  bắt buộc giờ bắt đầu/kết thúc + giá (mốc giá đầu tiên ghi cùng transaction); khi sửa, giá vẫn quản lý ở
  panel Bảng giá. Chưa chặn xoá mốc giá cuối; nếu cần thì làm ở lần sau.
- Chốt 15/12/2026: thêm `GET /api/dich-vu-ks/:id/ton?soNgay=7` (**chỉ đọc**) + khối “Tồn 7 ngày tới” trong
  drawer Sửa; số suất/ngày bắt buộc `>= 1`; **không** cho khách sạn sửa tay số còn lại (chờ luồng đặt
  phòng ở lần sau).
