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
- Tên phòng dự kiến tạo chưa tồn tại trong **cùng khách sạn** (kể cả phòng vật lý của nhóm khác).
- Không đổi schema trong phạm vi UC này; ảnh phòng nháp dùng thêm cột `hinhanhphong.haphong_sothutu` (migration `005` ở `UC-KS-PHONG-04`).

## §3. Hậu điều kiện

- **Hàng loạt** (`bulk`): tạo `đến − từ + 1` phòng **độc lập** (`is_dai_dien = false`, `nhom_phong_ma = null`), tên = `tiền tố + số + hậu tố`.
- **1 phòng** (`single`): tạo đúng 1 phòng độc lập với `phong_ten` nhập tay.
- **Đại diện** (`representative`): tạo 1 phòng đại diện (`is_dai_dien = true`) + `đến − từ + 1` phòng vật lý cùng `nhom_phong_ma` dạng `GRP<timestamp>`; tên phòng con = `tiền tố + số + hậu tố`.
- Mỗi phòng đại diện hoặc phòng độc lập có **một** bản ghi trạng thái `TTDP01` (Chưa gửi duyệt); phòng vật lý **không** có bản ghi trạng thái riêng và kế thừa trạng thái của đại diện.
- Tiện nghi + ảnh chỉ ghi cho phòng đại diện hoặc phòng độc lập; phòng vật lý đọc ké của đại diện (`TienNghiPhongModel.getByPhong`).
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
| `phong_succhua` | số | Không | nguyên ≥ 0; UI mặc định 2 |
| `tien_to` | chuỗi | Không | trim, ≤ 10 ký tự |
| `hau_to` | chuỗi | Không | trim, ≤ 10 ký tự |
| `tu_phong` | số | Có với `bulk`/`representative` | nguyên ≥ 1, `tu_phong ≤ den_phong` |
| `den_phong` | số | Có với `bulk`/`representative` | nguyên ≥ 1; `den_phong − tu_phong + 1 ≤ 200` |
| `rates[]` | mảng | Không | `{ kg_ma, gp_giathue, so_luong }`; chỉ ghi dòng có `gp_giathue > 0` |
| `dots[]` | mảng | Không | `{ ten_dot ≤ 100, ngay_bat_dau, ngay_ket_thuc, chi_tiet[] }` |
| `amenities[]` | mảng | Không | `{ tn_ma, images: [{ link, mota, anhchinh }] }`; ảnh đã tải qua API upload |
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
      "phong_succhua": 2,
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
3. Nhập nhóm trường chung: **Sức chứa**, **Ngành dịch vụ** (*), **Danh mục phòng**, **Loại phòng**.
4. Nhập trường riêng của chế độ:
   - Hàng loạt: **Tiền tố**, **Hậu tố**, **Từ số phòng** (*), **Đến số phòng** (*).
   - 1 phòng: **Tên phòng** (*).
   - Đại diện: **Tên phòng đại diện** (*), **Tiền tố**, **Hậu tố**, **Từ số phòng** (*), **Đến số phòng** (*).
5. Panel hiện xem trước số phòng sẽ tạo và tên tương ứng; `den < tu` thì khoá nút gửi và báo lỗi.
6. (Tuỳ chọn) bấm **+ Thêm tiện nghi**: chọn tiện nghi, tải từng ảnh qua `POST /phong/upload-image`, sắp xếp/chọn ảnh chính, bấm **Lưu nháp** để đưa vào danh sách chờ gửi. Khối **Thư viện ảnh phòng** phía trên cho tải ảnh phòng nháp qua `POST /hinh-anh-phong/upload` (chỉ bật ở chế độ 1 phòng/Đại diện).
7. Bấm nút gửi (`Tạo các phòng` / `Thêm phòng` / `Tạo phòng & Đại diện`): FE gọi `POST /phong` với `mode`, thông tin phòng, `rates`, `dots`, `amenities`, `images`.
8. Service kiểm tra tầng thuộc khách sạn, dựng danh sách phòng theo chế độ, kiểm tra trùng tên trong khách sạn, rồi mở transaction ghi phòng → trạng thái → bảng giá → đợt giá → tiện nghi/ảnh → ảnh phòng.
9. Thành công: toast **Thêm phòng thành công!**, panel đóng, chọn phòng đại diện/phòng đầu tiên vừa tạo, tải lại danh sách + badge **Tổng/Chờ duyệt/Đã duyệt**.
10. Phòng mới hiện trong cột trái; phòng đại diện có nhãn `Đại diện`, phòng con ghi `Thuộc <đại diện>` và hiện ổ khoá; mở chi tiết thấy ảnh/tiện nghi (phòng con thấy dữ liệu kế thừa).

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | `bulk`/`representative` để trống tiền tố + hậu tố | Tên tự sinh `Phòng 1`, `Phòng 2`… |
| A2 | `representative` chỉ có 1 số phòng (từ = đến) | Tạo 1 đại diện + 1 phòng vật lý |
| A3 | Không thêm tiện nghi/ảnh | Phòng vẫn tạo thành công, chưa có ảnh/tiện nghi |
| A4 | Tải nhiều ảnh cho một tiện nghi | Mỗi ảnh là một dòng `tiennghi_phong` cùng `tn_ma`; ảnh đánh dấu `anhchinh` hiển thị nhãn **Chính** |
| A5 | Gửi `rates` toàn 0 hoặc bỏ trống | Không ghi bảng giá; phòng vẫn tạo, tiến độ “Đã thiết lập bảng giá” chưa đạt |
| A6 | Tạo thất bại giữa transaction | Rollback toàn bộ; danh sách và số đếm không đổi, panel giữ dữ liệu đã nhập |
| A7 | Panel đang mở, đổi tab | Giữ các trường chung đã nhập; trường riêng của tab trước không gửi lên |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | `mode` không thuộc 3 giá trị | `Chế độ tạo phòng không hợp lệ` |
| E2 | 422 | `VALIDATION_ERROR` | Thiếu `tang_stt` / `ndv_ma` | `Thiếu mã tầng` / `Thiếu ngành dịch vụ` |
| E3 | 422 | `VALIDATION_ERROR` | `single`/`representative` thiếu tên; tên > 50 ký tự | `Bắt buộc nhập` / `Không được vượt quá 50 ký tự` |
| E4 | 422 | `VALIDATION_ERROR` | `bulk`/`representative` thiếu khoảng số, `tu > den`, quá 200 phòng | `Từ phòng phải nhỏ hơn hoặc bằng đến phòng` / `Mỗi lần tạo tối đa 200 phòng` |
| E5 | 422 | `VALIDATION_ERROR` | Tiền tố/hậu tố > 10 ký tự | `Tiền tố tối đa 10 ký tự` / `Hậu tố tối đa 10 ký tự` |
| E6 | 409 | `DUPLICATE_RESOURCE` | Tên phòng (kể cả phòng con) đã tồn tại trong khách sạn | `Tên phòng [<danh sách>] đã tồn tại trong khách sạn này. Vui lòng chọn tên khác.` |
| E7 | 404 | `NOT_FOUND` | Tầng không tồn tại hoặc thuộc khách sạn khác | `Không tìm thấy tầng` |
| E8 | 401/403 | `UNAUTHORIZED` / `FORBIDDEN` | Thiếu/sai token, role khác `hotel` | theo `errorHandler` |
| E9 | 422 | `INVALID_FILE` | Ảnh upload sai định dạng hoặc > 5 MB | `File tải lên không hợp lệ` / `File vượt quá dung lượng cho phép` |
| E10 | 500 | `INTERNAL_ERROR` | Lỗi DB khi tạo | Rollback; trả message chung, FE hiện lỗi và giữ panel |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Validator | `backend/src/validators/khachsan/phongValidator.js` (`validateCreateBody`) |
| Service | `backend/src/services/khachsan/phongService.js` (`create`, `buildRoomPlans`, `formatRoomName`, `assertUniqueNames`) |
| Model | `backend/src/models/khachsan/phongModel.js` (`insert`, `findDuplicateNames`, `findOwnedTang`); `tienNghiPhongModel.js` (`insertImage`); `giaPhongModel.js` (`insertMacDinh`, `insertDotGia`); `shared/utils/codeGenerator.js` (`nextCodeWithLock`) |
| Controller | `backend/src/controllers/khachsan/phongController.js` (`create`, `uploadImage`) |
| Route | `backend/src/routes/khachsan/phongRoutes.js` (`POST /phong/upload-image` trước `POST /phong`, `POST /phong`) |
| Middleware | `backend/src/middlewares/upload.js` (`createImageUpload('tiennghi_phong', 'tnp')`), `verifyToken`, `requireRole('hotel')` |
| Test | `backend/src/validators/khachsan/phongValidator.test.js` (các ca `validateCreateBody`, kể cả `images[]`), `backend/src/validators/khachsan/hinhAnhPhongValidator.test.js` |
| FE Service | `frontend/src/services/khachsan/phongService.js` (`create`, `uploadImage`), `frontend/src/services/khachsan/hinhAnhPhongService.js` (`upload`) |
| FE Component | `frontend/src/components/hotel/phong/ThemPhongPanel.jsx` (3 tab + validate), `PhongTienNghiSection.jsx` (tiện nghi + ảnh nháp), `PhongHinhAnhSection.jsx` (ảnh phòng nháp) |
| FE Page | `frontend/src/pages/hotel/PhongTangPage.jsx` (`handleCreate`, `creationMode`, preview) |

## §10. Tiêu chí nghiệm thu

- [ ] Given chọn **Hàng loạt**, nhập tiền tố `Deluxe`, từ 1 đến 4, When gửi, Then tạo 4 phòng độc lập `Deluxe1..Deluxe4`, mỗi phòng có bản ghi `TTDP01`.
- [ ] Given chọn **1 phòng** và nhập `Suite Colline`, When gửi, Then tạo đúng 1 phòng độc lập mang tên đó.
- [ ] Given chọn **Đại diện**, nhập `Family 1`, tiền tố `Family`, từ 2 đến 4, When gửi, Then tạo `Family 1` (đại diện) + `Family2..Family4` cùng `nhom_phong_ma`, chỉ đại diện có `TTDP01`.
- [ ] Given tạo kèm tiện nghi có 3 ảnh, Then phòng đại diện/độc lập có 3 dòng `tiennghi_phong`; phòng vật lý cùng nhóm đọc được đúng 3 ảnh đó.
- [ ] Given tạo 1 phòng/Đại diện kèm 3 ảnh phòng nháp, Then phòng đại diện/độc lập có 3 dòng `hinhanhphong`, ảnh đầu là ảnh chính; phòng vật lý cùng nhóm đọc được đúng 3 ảnh đó.
- [ ] Given chế độ Hàng loạt tạo 4 phòng kèm 3 ảnh nháp, Then cả 4 phòng đều có 3 dòng `hinhanhphong` cùng thứ tự 0/1/2, ảnh đầu là ảnh chính.
- [ ] Given mở chi tiết phòng vật lý, Then thấy ảnh/tiện nghi kế thừa, ghi chú thuộc đại diện và không có nút **Gửi duyệt**.
- [ ] Given nhập `đến < từ`, Then nút gửi bị khoá và API trả `422` nếu vẫn gửi.
- [ ] Given dải > 200 phòng, Then `422` với `Mỗi lần tạo tối đa 200 phòng`.
- [ ] Given tên trùng phòng đã có trong khách sạn, Then `409 DUPLICATE_RESOURCE` và không tạo phòng nào.
- [ ] Given lỗi DB giữa transaction, Then rollback: không có phòng/trạng thái/tiện nghi mồ côi.
- [ ] Given tầng của khách sạn khác, Then `404 Không tìm thấy tầng`.
- [ ] Given tải ảnh sai định dạng hoặc > 5 MB, Then `422 INVALID_FILE`.
- [ ] Panel dùng được từ 320px đến 3440px, không cuộn ngang; route tải lazy.
- [ ] `npm test` (backend) qua; `npm run build` (frontend) qua.

## §11. Chênh lệch với code hiện tại

- Trước đây panel chỉ tạo **một** phòng; nay có 3 chế độ `bulk`/`single`/`representative` với xem trước số phòng và tên.
- Trước đây tiện nghi/ảnh gắn sau khi tạo bằng API riêng; nay `POST /phong` nhận `amenities[].images` và ghi trong cùng transaction.
- Trước đây mỗi phòng trong nhóm có bản ghi trạng thái/tiện nghi riêng; nay chỉ phòng đại diện hoặc phòng độc lập có bản ghi, phòng vật lý kế thừa (đồng bộ `UC-KS-PHONG-01`).
- `validateCreateBody` trước đây chưa có test tự động; đã bổ sung ca cho 3 chế độ, giới hạn 200 phòng, `tu > den`, độ dài tiền tố/hậu tố.
- Không còn dòng chưa xử lý trong phạm vi UC này.

## §12. Câu hỏi mở

- Không có. Đã chốt 13/12/2026: giữ đúng 3 chế độ; tên phòng theo `tiền tố + số + hậu tố` (trim, không tự chèn dấu cách); phòng vật lý không có trạng thái/tiện nghi riêng; chỉ đại diện được gửi duyệt.
- Cần chốt sau (không chặn): có cho phép sửa `mode`/tách nhóm sau khi tạo không; có giới hạn số ảnh mỗi tiện nghi ở tầng API không (hiện validator không giới hạn).
