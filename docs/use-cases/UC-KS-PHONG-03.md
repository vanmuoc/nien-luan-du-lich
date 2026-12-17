# UC-KS-PHONG-03 — Khách sạn thêm phòng theo 3 chế độ

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-PHONG-03` |
| Actor | `khachsan` |
| API | `POST /api/phong` (tạo phòng), `POST /api/phong/upload-image` (tải ảnh tiện nghi lên trước khi tạo) |
| Màn hình | `/hotel/khu-tang/tang/:tangStt?phong=new` — panel **Thông tin Tạo phòng** trong `PhongTangPage` |
| Quy tắc liên quan | `BE-AUTH-10`, `BE-SV-04`, `BE-TX-01..05`, `BE-UP-02`, `UC-01`, `UC-09`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn thêm phòng vào một tầng theo đúng 3 chế độ: **Hàng loạt** (nhiều phòng độc lập), **1 phòng** (một phòng độc lập) và **Đại diện** (1 phòng đại diện + nhiều phòng vật lý cùng nhóm), kèm tiện nghi/ảnh ngay trong một lần tạo.

## §2. Tiền điều kiện

- Đăng nhập role `khachsan`; `ks_ma` lấy từ token (`getHotelId`), không nhận từ client (`BE-AUTH-10`).
- Tầng `tang_stt` tồn tại và thuộc khách sạn đang đăng nhập (`PhongModel.findOwnedTang`).
- Có ít nhất một ngành dịch vụ lá để chọn (`ndv_ma` bắt buộc).
- Tên phòng dự kiến tạo chưa tồn tại trong **cùng khách sạn** — CSDL còn trigger `trg_check_duplicate_room_name` chặn trùng `phong_ten` (không phân biệt hoa thường); service kiểm trước để trả `409` thay vì `500`.
- Cột `phong_so` đã có trong CSDL (migration `010_phong_so.sql`): `varchar(50)`, `CHECK (phong_so IS NOT NULL OR is_dai_dien IS TRUE)`. Migration `032_phong_dai_dien_khong_so_phong.sql` siết thêm `CHECK (is_dai_dien IS NOT TRUE OR phong_so IS NULL)` — phòng đại diện **không được** có số phòng.
- Cột diện tích `phong.phong_dientich numeric(5,1)` (migration `033_phong_dien_tich.sql`): `NULL` = chưa khai báo, `CHECK (phong_dientich IS NULL OR (phong_dientich >= 1 AND phong_dientich <= 9999.9))`. Validator làm tròn **1 chữ số thập phân** trước khi ghi. Cột là `numeric` nên driver `pg` trả **chuỗi**; model đổi sang number ở biên (`shared/utils/phongDienTich.js`) để API trả đúng hợp đồng.
- Không đổi schema trong phạm vi UC này; ảnh phòng nháp dùng thêm cột `hinhanhphong.haphong_sothutu` (migration `005` ở `UC-KS-PHONG-04`).

## §3. Hậu điều kiện

- **Hàng loạt** (`bulk`): tạo `đến − từ + 1` phòng **độc lập** (`is_dai_dien = false`, `nhom_phong_ma = null`), tên = `tiền tố + số + hậu tố`; `phong_so` = đúng tên đó (số phòng vật lý).
- **1 phòng** (`single`): tạo đúng 1 phòng độc lập với `phong_ten` nhập tay và `phong_so` nhập tay (trống ⇒ lấy `phong_ten`).
- **Đại diện** (`representative`): tạo 1 phòng đại diện (`is_dai_dien = true`) + `đến − từ + 1` phòng vật lý cùng `nhom_phong_ma` dạng `GRP<timestamp>`; tên phòng con = `tiền tố + số + hậu tố`, `phong_so` của phòng con = đúng tên đó. Phòng đại diện **luôn không có** `phong_so` (là phòng bán, không phải phòng vật lý); client có gửi kèm số phòng cũng bị **bỏ qua**, không báo lỗi.
- **Diện tích** (`phong_dientich`) áp cho **mọi phòng của lần tạo**: 1 phòng độc lập giữ số riêng, cả dải Hàng loạt nhận cùng một số, đại diện giữ số chuẩn và **phòng con copy** để mở chi tiết phòng con không phải tra ngược lên đại diện. Bỏ trống ⇒ `NULL` (hiển thị ẩn).
- Mỗi phòng đại diện hoặc phòng độc lập có **một** bản ghi trạng thái `TTDP01` (Chưa gửi duyệt); phòng vật lý **không** có bản ghi trạng thái riêng và kế thừa trạng thái của đại diện.
- Tiện nghi + ảnh chỉ ghi cho phòng đại diện hoặc phòng độc lập; phòng vật lý đọc ké của đại diện (`TienNghiPhongModel.getByPhong`).
- Chọn **nhiều tiện nghi cùng lúc** trong một lần: mỗi tiện nghi ghi `tn_sothutu` theo đúng thứ tự người dùng xếp, mỗi ảnh ghi `pha_sothutu` theo thứ tự trong tiện nghi, tối đa 10 ảnh/tiện nghi. Chế độ Hàng loạt áp dụng bộ tiện nghi đó cho **mọi phòng trong dải**; chế độ Đại diện chỉ phòng đại diện lưu, phòng con đọc ké.
- Ảnh phòng (`images[]`) ghi cho phòng đại diện hoặc phòng độc lập (bảng `hinhanhphong`, ảnh đầu tiên là ảnh chính nếu client không chỉ định); phòng vật lý đọc ké qua `HinhAnhPhongModel.getByPhong`. Cả **3 chế độ** đều nhận ảnh phòng: `single` (1 phòng), `representative` (chỉ phòng đại diện lưu, phòng con đọc ké), `bulk` (mỗi phòng trong dải nhận cùng bộ ảnh, tối đa 20 ảnh/phòng).
- Bảng giá mặc định (`rates`) chỉ ghi khi `gp_giathue > 0`; với phòng đại diện, `so_luong = max(số phòng vật lý, 1)`. Đợt giá đặc biệt (`dots`) ghi cho từng phòng được tạo.
- Toàn bộ phòng + trạng thái + bảng giá + tiện nghi/ảnh nằm trong **một transaction**: lỗi giữa chừng thì rollback, không để lại bản ghi dở.
- API trả `201` kèm **mảng** phòng đã tạo; thông điệp `Đã thêm <n> phòng thành công` cho `bulk`, `Thêm phòng thành công` cho hai chế độ còn lại.
- UI chọn phòng đại diện (nếu có) hoặc phòng đầu tiên vừa tạo, tải lại danh sách cột trái + badge thống kê.

## §4. Dữ liệu vào

`POST /api/phong` — body JSON:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `mode` | chuỗi | Không | `single` \| `bulk` \| `representative`; mặc định `single` |
| `tang_stt` | chuỗi | Có | ≤ 10 ký tự, tầng thuộc khách sạn đang đăng nhập |
| `ndv_ma` | chuỗi | Có | ≤ 10 ký tự, ngành dịch vụ lá |
| `dmp_ma` | chuỗi | Không | ≤ 10 ký tự, danh mục phòng của khách sạn |
| `lp_ma` | chuỗi | Không | ≤ 10 ký tự |
| `phong_ten` | chuỗi | Có với `single`/`representative` | trim, ≤ 50 ký tự; bỏ trống với `bulk` |
| `phong_so` | chuỗi | Không | trim, ≤ 50 ký tự; số/mã phòng vật lý. Trống ⇒ service điền `phong_ten`. Với `mode = representative` trường này bị **bỏ qua** (đại diện luôn `NULL`), kể cả khi dài quá 50 ký tự — không trả `422` |
| `phong_succhua` | số | Không | nguyên ≥ 0; UI mặc định 2 |
| `phong_dientich` | số | Không | thực `1..9999.9`, làm tròn 1 chữ số thập phân; `''` / không gửi ⇒ `NULL` |
| `tien_to` | chuỗi | Không | trim, ≤ 10 ký tự |
| `hau_to` | chuỗi | Không | trim, ≤ 10 ký tự |
| `tu_phong` | số | Có với `bulk`/`representative` | nguyên ≥ 1, `tu_phong ≤ den_phong` |
| `den_phong` | số | Có với `bulk`/`representative` | nguyên ≥ 1; `den_phong − tu_phong + 1 ≤ 200` |
| `rates[]` | mảng | Không | `{ kg_ma, gp_giathue, so_luong }`; chỉ ghi dòng có `gp_giathue > 0` |
| `dots[]` | mảng | Không | `{ ten_dot ≤ 100, ngay_bat_dau, ngay_ket_thuc, chi_tiet[] }` |
| `amenities[]` | mảng | Không | `{ tn_ma, images: [{ link, mota, anhchinh }] }`; ảnh đã tải qua API upload; tối đa 50 tiện nghi, 10 ảnh/tiện nghi, `link` bắt đầu bằng `/uploads/` |
| `images[]` | mảng | Không | `{ link, mota?, anhchinh? }`; tối đa 20 ảnh, `link` bắt đầu bằng `/uploads/` và ≤ 500 ký tự, `mota` ≤ 255 ký tự; chỉ dùng với `single`/`representative` (hợp đồng chi tiết tại `UC-KS-PHONG-04`) |

`POST /api/phong/upload-image` — `multipart/form-data`, một file ở field `image`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `image` | file | Có | jpeg/png/webp, ≤ 5 MB (`BE-UP-02`); trả `{ url }` |

## §5. Dữ liệu ra

```json
{
  "data": [
    {
      "phong_ma": "P0000131",
      "phong_ten": "Deluxe1",
      "phong_so": "Deluxe1",
      "phong_succhua": 2,
      "phong_dientich": 42.5,
      "tang_stt": "TANG000002",
      "dmp_ma": "DMP0000001",
      "lp_ma": "DLX",
      "ndv_ma": "NDV_4043",
      "is_dai_dien": false,
      "nhom_phong_ma": null
    }
  ],
  "message": "Đã thêm 4 phòng thành công"
}
```

- `bulk`: `data` có đúng số phòng của dải.
- `single`: `data` có 1 phần tử.
- `representative`: `data` gồm phòng đại diện **đứng đầu** (theo thứ tự `buildRoomPlans`) + các phòng vật lý; UI dùng `created.find(p => p.is_dai_dien) || created[0]` để chọn phòng hiển thị.
- Upload ảnh: `201 { "data": { "url": "http://localhost:8080/uploads/tiennghi_phong/tnp-....jpg" } }`.

## §6. Luồng chính

1. Tại `/hotel/khu-tang/tang/:tangStt`, bấm **Thêm phòng** (hoặc **Thêm phòng đầu tiên** khi tầng rỗng): URL thêm `?phong=new`, panel tạo phòng mở ở cột phải; cột trái giữ nguyên danh sách.
2. Panel mặc định ở chế độ **Hàng loạt**; ba tab **Hàng loạt / 1 phòng / Đại diện** đổi `mode` và form nhập tương ứng.
3. Nhập nhóm trường chung: **Sức chứa**, **Diện tích (m²)**, **Ngành dịch vụ** (*), **Danh mục phòng**, **Loại phòng**. Ô diện tích nhận cả dấu phẩy (`42,5`) và chỉ giữ 1 chữ số thập phân; bỏ trống nếu chưa có số đo.
4. Nhập trường riêng của chế độ:
   - Hàng loạt: **Tiền tố**, **Hậu tố**, **Từ số phòng** (*), **Đến số phòng** (*).
   - 1 phòng: **Tên phòng** (*), **Số phòng** (trống ⇒ lấy tên phòng).
   - Đại diện: **Tên phòng đại diện** (*), **Tiền tố**, **Hậu tố**, **Từ số phòng** (*), **Đến số phòng** (*). Không có ô số phòng cho đại diện — số phòng chỉ thuộc phòng độc lập và phòng con.
5. Panel hiện xem trước số phòng sẽ tạo và tên tương ứng; `den < tu` thì khoá nút gửi và báo lỗi.
6. (Tuỳ chọn) bấm **+ Thêm tiện nghi**: hộp thoại mở lưới **card tiện nghi** (có ô tìm kiếm, gõ không dấu vẫn khớp) — bấm card để chọn/bỏ chọn, chọn được **nhiều tiện nghi cùng lúc**; tiện nghi đã có bị ẩn khỏi lưới. Vùng **Đã chọn (N)** bên dưới mỗi tiện nghi một card cho tải ảnh trực tiếp (`POST /phong/upload-image`), nhập mô tả, chọn **Ảnh chính** và đổi thứ tự ảnh (lên đầu/↑/↓, tối đa 10 ảnh/tiện nghi). Bấm **Lưu nháp** để đưa cả bộ vào danh sách chờ gửi. Khối **Thư viện ảnh phòng** phía trên cho tải ảnh phòng nháp qua `POST /hinh-anh-phong/upload` (bật ở cả 3 chế độ).
7. Bấm nút gửi (`Tạo các phòng` / `Thêm phòng` / `Tạo phòng & Đại diện`): FE gọi `POST /phong` với `mode`, thông tin phòng, `rates`, `dots`, `amenities`, `images`.
8. Service kiểm tra tầng thuộc khách sạn, dựng danh sách phòng theo chế độ, kiểm tra trùng **số phòng** trong khách sạn, rồi mở transaction ghi phòng → trạng thái → bảng giá → đợt giá → tiện nghi/ảnh → ảnh phòng.
9. Thành công: toast **Thêm phòng thành công!**, panel đóng, chọn phòng đại diện/phòng đầu tiên vừa tạo, tải lại danh sách + badge **Tổng/Chờ duyệt/Đã duyệt**.
10. Phòng mới hiện trong cột trái; phòng đại diện có nhãn `Đại diện`, phòng con ghi `Thuộc <đại diện>` và hiện ổ khoá; mở chi tiết thấy ảnh/tiện nghi (phòng con thấy dữ liệu kế thừa).

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | `bulk`/`representative` để trống tiền tố + hậu tố | Tên tự sinh `Phòng 1`, `Phòng 2`… |
| A2 | `representative` chỉ có 1 số phòng (từ = đến) | Tạo 1 đại diện + 1 phòng vật lý |
| A3 | Không thêm tiện nghi/ảnh | Phòng vẫn tạo thành công, chưa có ảnh/tiện nghi |
| A4 | Thêm nhiều tiện nghi cùng lúc (có/không kèm ảnh) | Mỗi tiện nghi là một khối riêng, ghi đủ `tiennghi_phong` theo `tn_sothutu` đã xếp; ảnh đánh dấu `anhchinh` hiển thị nhãn **Chính** |
| A4b | Ảnh tiện nghi nhiều hơn hạn mức | Ô **Thêm ảnh** khoá khi đủ 10 ảnh/tiện nghi; API trả `422` nếu vượt |
| A4c | Chế độ Hàng loạt với `N` phòng | Khối Tiện nghi phòng hiện banner *“Chế độ Hàng loạt: bộ tiện nghi này áp dụng cho cả N phòng trong dải.”*; bộ tiện nghi nháp áp cho mọi phòng trong dải |
| A5 | Gửi `rates` toàn 0 hoặc bỏ trống | Không ghi bảng giá; phòng vẫn tạo, tiến độ “Đã thiết lập bảng giá” chưa đạt |
| A6 | Tạo thất bại giữa transaction | Rollback toàn bộ; danh sách và số đếm không đổi, panel giữ dữ liệu đã nhập |
| A7 | Panel đang mở, đổi tab | Giữ các trường chung đã nhập; trường riêng của tab trước không gửi lên (sang tab Đại diện thì ô **Số phòng** bị xoá) |
| A8 | Bỏ trống **Diện tích** | `phong_dientich = NULL`; thẻ phòng, chi tiết phòng, panel thông tin và drawer duyệt **ẩn** dòng diện tích (panel ghi `—`) |
| A9 | Sửa phòng và xoá trắng ô **Diện tích** | `phong_dientich = NULL` (không trả `422`); với đại diện, cả nhóm phòng con cũng thành `NULL` |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | `mode` không thuộc 3 giá trị | `Chế độ tạo phòng không hợp lệ` |
| E2 | 422 | `VALIDATION_ERROR` | Thiếu `tang_stt` / `ndv_ma` | `Thiếu mã tầng` / `Thiếu ngành dịch vụ` |
| E3 | 422 | `VALIDATION_ERROR` | `single`/`representative` thiếu tên; tên > 50 ký tự | `Bắt buộc nhập` / `Không được vượt quá 50 ký tự` |
| E4 | 422 | `VALIDATION_ERROR` | `bulk`/`representative` thiếu khoảng số, `tu > den`, quá 200 phòng | `Từ phòng phải nhỏ hơn hoặc bằng đến phòng` / `Mỗi lần tạo tối đa 200 phòng` |
| E5 | 422 | `VALIDATION_ERROR` | Tiền tố/hậu tố > 10 ký tự | `Tiền tố tối đa 10 ký tự` / `Hậu tố tối đa 10 ký tự` |
| E6 | 409 | `DUPLICATE_RESOURCE` | Số phòng (kể cả phòng con) đã tồn tại trong khách sạn | `Số phòng [<danh sách>] đã tồn tại trong khách sạn này. Vui lòng chọn số khác.` |
| E7 | 404 | `NOT_FOUND` | Tầng không tồn tại hoặc thuộc khách sạn khác | `Không tìm thấy tầng` |
| E8 | 401/403 | `UNAUTHORIZED` / `FORBIDDEN` | Thiếu/sai token, role khác `hotel` | theo `errorHandler` |
| E9 | 422 | `INVALID_FILE` | Ảnh upload sai định dạng hoặc > 5 MB | `File tải lên không hợp lệ` / `File vượt quá dung lượng cho phép` |
| E10 | 500 | `INTERNAL_ERROR` | Lỗi DB khi tạo | Rollback; trả message chung, FE hiện lỗi và giữ panel |
| E11 | 422 | `VALIDATION_ERROR` | `phong_dientich` không phải số, hoặc ngoài `1..9999.9` | `Phải là số` / `Phải nằm trong khoảng 1 - 9999.9` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Validator | `backend/src/validators/khachsan/phongValidator.js` (`validateCreateBody`, `readDienTich` — làm tròn 1 chữ số thập phân) |
| Service | `backend/src/services/khachsan/phongService.js` (`create`, `buildRoomPlans`, `formatRoomName`, `assertUniquePhongSo`) |
| Model | `backend/src/models/khachsan/phongModel.js` (`insert`, `findDuplicatePhongSo`, `findOwnedTang`); `tienNghiPhongModel.js` (`insertImage`); `giaPhongModel.js` (`insertMacDinh`, `insertDotGia`); `shared/utils/codeGenerator.js` (`nextCodeWithLock`); `shared/utils/phongDienTich.js` (`mapPhongDienTich` — numeric → number) |
| Controller | `backend/src/controllers/khachsan/phongController.js` (`create`, `uploadImage`) |
| Route | `backend/src/routes/khachsan/phongRoutes.js` (`POST /phong/upload-image` trước `POST /phong`, `POST /phong`) |
| Middleware | `backend/src/middlewares/upload.js` (`createImageUpload('tiennghi_phong', 'tnp')`), `verifyToken`, `requireRole('hotel')` |
| Test | `backend/src/validators/khachsan/phongValidator.test.js` (các ca `validateCreateBody`, kể cả `images[]`), `backend/src/validators/khachsan/hinhAnhPhongValidator.test.js` |
| FE Service | `frontend/src/services/khachsan/phongService.js` (`create`, `uploadImage`), `frontend/src/services/khachsan/hinhAnhPhongService.js` (`upload`) |
| FE Component | `frontend/src/components/hotel/phong/ThemPhongPanel.jsx` (3 tab + validate; chế độ 1 phòng có **2 ô** *Tên phòng* / *Số phòng*, chế độ Đại diện chỉ có *Tên phòng đại diện*; ô *Diện tích (m²)* dùng chung 3 tab), `SuaPhongPanel.jsx` (sửa tên phòng; **ẩn ô Số phòng** khi sửa phòng đại diện), `phongShared.jsx`, `phongText.js` (`formatDienTich` — "42,7 m²", rỗng khi chưa khai báo), `PhongTienNghiSection.jsx` (tiện nghi + ảnh nháp), `TienNghiPickerModal.jsx` (hộp thoại chọn nhiều tiện nghi, chế độ `draft`/`single`/`bulk`), `PhongHinhAnhSection.jsx` (ảnh phòng nháp), `frontend/src/utils/nhanPhong.js` (`nhanPhong` / `soPhongRieng` / `moTaPhong` — quy ước hiển thị chung) |
| FE Page | `frontend/src/pages/hotel/PhongTangPage.jsx` (`handleCreate`, `creationMode`, preview) |

## §10. Tiêu chí nghiệm thu

- [ ] Given chọn **Hàng loạt**, nhập tiền tố `Deluxe`, từ 1 đến 4, When gửi, Then tạo 4 phòng độc lập `Deluxe1..Deluxe4`, mỗi phòng có bản ghi `TTDP01`.
- [ ] Given chọn **1 phòng** và nhập `Suite Colline`, When gửi, Then tạo đúng 1 phòng độc lập mang tên đó.
- [ ] Given **1 phòng** nhập tên `Phòng View Biển` + số phòng `AA.110`, When gửi, Then `phong_ten = 'Phòng View Biển'`, `phong_so = 'AA.110'`; bỏ trống số phòng thì `phong_so = phong_ten`.
- [ ] Given **Đại diện** nhập tên `Family 1`, không nhập số phòng, từ 2 đến 4, When gửi, Then đại diện có `phong_so = null`, các phòng con có `phong_so = 'Family2'..'Family4'`.
- [ ] Given **Đại diện** gửi kèm `phong_so = 'P.101'` (client cũ/Postman), When gửi, Then API **bỏ qua** trường này, đại diện có `phong_so = null` và **không** trả `422`.
- [ ] Given sửa **phòng đại diện** và gửi kèm `phong_so`, Then `phong_so` vẫn `null`; ô **Số phòng** không hiện trong form sửa.
- [ ] Given chọn **Đại diện**, nhập `Family 1`, tiền tố `Family`, từ 2 đến 4, When gửi, Then tạo `Family 1` (đại diện) + `Family2..Family4` cùng `nhom_phong_ma`, chỉ đại diện có `TTDP01`.
- [ ] Given tạo kèm tiện nghi có 3 ảnh, Then phòng đại diện/độc lập có 3 dòng `tiennghi_phong`; phòng vật lý cùng nhóm đọc được đúng 3 ảnh đó.
- [ ] Given chọn 3 tiện nghi cùng lúc ở bất kỳ chế độ nào, Then cả 3 khối hiện trong **Đã chọn**, lưu xong phòng có đủ 3 tiện nghi với `tn_sothutu` 0/1/2 đúng thứ tự đã xếp; chế độ Hàng loạt áp dụng cho mọi phòng trong dải.
- [ ] Given một tiện nghi có 2 ảnh đánh số 0/1, Then ảnh `#1` là ảnh chính và `pha_sothutu` khớp thứ tự đã kéo/đổi trong hộp thoại.
- [ ] Given tạo 1 phòng/Đại diện kèm 3 ảnh phòng nháp, Then phòng đại diện/độc lập có 3 dòng `hinhanhphong`, ảnh đầu là ảnh chính; phòng vật lý cùng nhóm đọc được đúng 3 ảnh đó.
- [ ] Given chế độ Hàng loạt tạo 4 phòng kèm 3 ảnh nháp, Then cả 4 phòng đều có 3 dòng `hinhanhphong` cùng thứ tự 0/1/2, ảnh đầu là ảnh chính.
- [ ] Given mở chi tiết phòng vật lý, Then thấy ảnh/tiện nghi kế thừa, ghi chú thuộc đại diện và không có nút **Gửi duyệt**.
- [ ] Given nhập `đến < từ`, Then nút gửi bị khoá và API trả `422` nếu vẫn gửi.
- [ ] Given dải > 200 phòng, Then `422` với `Mỗi lần tạo tối đa 200 phòng`.
- [ ] Given số phòng trùng phòng đã có trong khách sạn, Then `409 DUPLICATE_RESOURCE` và không tạo phòng nào.
- [ ] Given tên phòng trùng phòng đã có, Then `409 DUPLICATE_RESOURCE` (service kiểm trước, không để trigger CSDL ném `500`).
- [ ] Given **1 phòng** có số phòng dài quá 50 ký tự, Then `422` tại `phong_so`.
- [ ] Given **1 phòng** nhập diện tích `42,7` (dấu phẩy), Then lưu `phong_dientich = 42.7` và hiện `42,7 m²` ở thẻ phòng + chi tiết phòng công khai + panel thông tin + drawer duyệt của sàn.
- [ ] Given **Đại diện** nhập diện tích `42.5`, từ 1 đến 2, Then đại diện và cả 2 phòng con đều `42.5`; sửa đại diện thành `50` thì cả nhóm thành `50`.
- [ ] Given **Hàng loạt** 4 phòng nhập diện tích `30`, Then cả 4 phòng độc lập đều `30`.
- [ ] Given **1 phòng** bỏ trống diện tích, Then `phong_dientich = NULL`, không trả `422`, thẻ/chi tiết phòng không hiện chip diện tích.
- [ ] Given sửa phòng và xoá trắng ô diện tích, Then `phong_dientich = NULL` (A9).
- [ ] Given gửi `phong_dientich` là `0`, `10000` hoặc `abc`, Then `422` tại `phong_dientich`.
- [ ] Given lỗi DB giữa transaction, Then rollback: không có phòng/trạng thái/tiện nghi mồ côi.
- [ ] Given tầng của khách sạn khác, Then `404 Không tìm thấy tầng`.
- [ ] Given tải ảnh sai định dạng hoặc > 5 MB, Then `422 INVALID_FILE`.
- [ ] Panel dùng được từ 320px đến 3440px, không cuộn ngang; route tải lazy.
- [ ] `npm test` (backend) qua; `npm run build` (frontend) qua.

## §11. Chênh lệch với code hiện tại

- Trước đây panel chỉ tạo **một** phòng; nay có 3 chế độ `bulk`/`single`/`representative` với xem trước số phòng và tên.
- Trước đây tiện nghi/ảnh gắn sau khi tạo bằng API riêng; nay `POST /phong` nhận `amenities[].images` và ghi trong cùng transaction.
- Trước đây mỗi phòng trong nhóm có bản ghi trạng thái/tiện nghi riêng; nay chỉ phòng đại diện hoặc phòng độc lập có bản ghi, phòng vật lý kế thừa (đồng bộ `UC-KS-PHONG-01`).
- Trước đây form cho nhập **Số phòng đại diện** và đại diện có thể giữ `phong_so` (chiếm số phòng thật, hiện sai số trong chi tiết đơn); nay đại diện **luôn** `phong_so = NULL` ở cả 3 tầng: form → validator/service → `CHECK` CSDL (migration `032`).
- `validateCreateBody` trước đây chưa có test tự động; đã bổ sung ca cho 3 chế độ, giới hạn 200 phòng, `tu > den`, độ dài tiền tố/hậu tố.
- Trước đây phòng không có thuộc tính **diện tích**; nay `phong.phong_dientich numeric(5,1)` (migration `033`) nhập chung cho cả 3 chế độ, phòng con copy từ đại diện, hiển thị ở thẻ/chi tiết phòng công khai, panel thông tin của khách sạn và drawer duyệt của sàn. Không thêm bộ lọc theo diện tích.
- Không còn dòng chưa xử lý trong phạm vi UC này.

## §12. Câu hỏi mở

- Không có. Đã chốt 13/12/2026: giữ đúng 3 chế độ; tên phòng theo `tiền tố + số + hậu tố` (trim, không tự chèn dấu cách); phòng vật lý không có trạng thái/tiện nghi riêng; chỉ đại diện được gửi duyệt.
- Chốt 14/12/2026: thêm nhiều tiện nghi cùng lúc bằng hộp thoại **lưới card + vùng Đã chọn** (ảnh thêm ngay trong hộp thoại, 10 ảnh/tiện nghi); tiện nghi đã có bị ẩn; chế độ Hàng loạt có banner "áp dụng cho cả N phòng"; thứ tự tiện nghi/ảnh lưu theo `tn_sothutu`/`pha_sothutu`.
- Cần chốt sau (không chặn): có cho phép sửa `mode`/tách nhóm sau khi tạo không.
- Chốt 15/12/2026: tách **tên hiển thị** (`phong_ten`) khỏi **số phòng vật lý** (`phong_so`) — migration `010_phong_so.sql`; duy nhất theo `phong_so` trong khách sạn (kiểm ở service vì `phong` không có `ks_ma` để đặt unique index); sửa phòng cập nhật cả hai cột (`updateIdentity` cho phòng đại diện, `update` cho phòng độc lập).
- Chốt 17/12/2026: phòng đại diện **luôn** `phong_so = NULL` (không phải phòng vật lý, không được chiếm số phòng thật). Client gửi kèm `phong_so` ở chế độ Đại diện hoặc khi sửa đại diện thì **bỏ qua, không báo lỗi**; CSDL siết bằng `chk_phong_so_dai_dien` (migration `032`). Chưa mở luồng sửa `phong_so` riêng cho từng phòng vật lý — tách UC riêng khi cần.
- Cần chốt: CSDL còn trigger `trg_check_duplicate_room_name` buộc `phong_ten` duy nhất trong khách sạn. Muốn cho nhiều phòng cùng tên hiển thị (ví dụ nhiều "Phòng Standard") thì phải bỏ trigger bằng migration — chờ quyết định.
- Chốt 17/12/2026 (diện tích phòng): lưu ở `phong.phong_dientich numeric(5,1)` (**không** đặt ở `danhmucphong`/`loaiphong`), đại diện giữ số chuẩn và phòng con copy; Hàng loạt dùng một giá trị cho cả dải; bỏ trống được (`NULL`); hiển thị ở cả 3 khu (công khai, khách sạn, sàn duyệt); **không** thêm bộ lọc theo diện tích ở `/phong`.
