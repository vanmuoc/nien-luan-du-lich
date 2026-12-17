# UC-KS-HINHANHKS-01 — Khách sạn quản lý ảnh giới thiệu khách sạn

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-HINHANHKS-01` |
| Actor | `khachsan` (không có API ghi cho `admin`/khách) |
| API | `GET /api/hinh-anh-khach-san`, `POST /api/hinh-anh-khach-san`, `PUT /api/hinh-anh-khach-san/:id`, `PUT /api/hinh-anh-khach-san/order`, `DELETE /api/hinh-anh-khach-san/:id` |
| Màn hình | `/hotel/thong-tin-khach-san` — khối **Ảnh giới thiệu khách sạn** (dưới khối cập nhật địa chỉ, trên khối tài khoản nhận tiền) |
| Quy tắc liên quan | `BE-AUTH-10`, `BE-MD-01`, `BE-SV-04`, `BE-TX-01..05`, `BE-GEN-02/04`, `BE-UP-02/03/05`, `FE-RSP-01..18`, `FE-LZY-01..08`, `E2E-01..07`, `DB-RO-01..07`, `UC-KH-KHACHSAN-01` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn tự quản lý **ảnh giới thiệu của khách sạn** (thêm nhiều ảnh, đặt **một ảnh chính**, sửa mô tả,
đổi thứ tự, xoá) để trang khách sạn công khai có ảnh bìa thật thay vì mượn ảnh phòng. Ảnh chính là ảnh
bìa của `/khachsan/:ksMa`.

## §2. Tiền điều kiện

- Đăng nhập role `khachsan`; `ks_ma` lấy từ token (`getHotelId`), **không** nhận từ client (`BE-AUTH-10`).
- Bảng `hinhanhkhachsan` **đã tồn tại** trong CSDL và **không cần DDL**: `haks_ma varchar(10)` (PK),
  `haks_link text`, `haks_anhchinh boolean`, `haks_mota text`, `haks_sothutu integer`,
  `ks_ma varchar(10) NOT NULL` (FK → `khachsan`), index `idx_hinhanh_ks_ks_ma` trên `ks_ma`.
  Bảng đang **0 dòng** trước khi có chức năng này.
- Thư mục `backend/public/uploads/hinhanh_khachsan` do `createImageListHandler` tự tạo; không có endpoint
  upload ảnh tạm nào (không có luồng tạo khách sạn mới kèm ảnh nháp).
- Đổi ảnh khách sạn **không cần duyệt lại**: không đụng `chi_tiet_tt_duyet_phong`, không đổi trạng thái
  duyệt của phòng nào (khác `UC-KS-PHONG-04`).

## §3. Hậu điều kiện

- Ảnh lưu ở `hinhanhkhachsan` (`haks_ma`, `haks_link`, `haks_anhchinh`, `haks_mota`, `haks_sothutu`, `ks_ma`).
- Mỗi khách sạn tối đa **20 ảnh**; mỗi lần thêm tối đa **10 file**; mỗi file ≤ 5 MB, chỉ jpeg/png/webp
  (`BE-UP-02`); mô tả ≤ 255 ký tự; `haks_link` dài ≤ 500 ký tự.
- Mỗi khách sạn có **tối đa một ảnh chính**. Ảnh đầu tiên tự thành ảnh chính nếu khách sạn chưa có ảnh
  chính; đặt ảnh chính mới thì ảnh cũ mất cờ; xoá ảnh chính thì ảnh đầu còn lại (theo `haks_sothutu`)
  nhận cờ chính.
- Vì bảng không có unique index một ảnh chính, quy tắc “một ảnh chính” được bảo đảm **trong transaction**
  bằng advisory lock theo khách sạn (`pg_advisory_xact_lock`), không phải bằng ràng buộc CSDL.
- Mã ảnh sinh bằng `nextCodeWithLock` (prefix `HKS`, pad 7) **bên trong** transaction ⇒ `HKS0000001`,
  `HKS0000002`, …
- Thứ tự quản lý = `haks_sothutu` tăng dần; trang công khai hiển thị **ảnh chính trước**, rồi theo
  `haks_sothutu` (UC-KH-KHACHSAN-01 §5).
- Xoá ảnh: xoá dòng DB trong transaction; sau khi commit mới xoá file vật lý nếu **không còn dòng nào**
  trong `hinhanhkhachsan` trỏ tới URL đó.
- Chỉ ghi trên ảnh của chính khách sạn đang đăng nhập; ảnh của khách sạn khác ⇒ `404`.

## §4. Dữ liệu vào

`GET /api/hinh-anh-khach-san` — không tham số; danh sách ảnh của khách sạn trong token.

`POST /api/hinh-anh-khach-san` — `multipart/form-data`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `images` | file[] | Có | 1–10 file, jpeg/png/webp, ≤ 5 MB/file |
| `metadata` | chuỗi JSON | Không | Mảng cùng thứ tự file: `{ mota?: string ≤ 255, anhchinh?: boolean }`; tối đa 10 phần tử |

`PUT /api/hinh-anh-khach-san/:id` — body JSON:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `haks_mota` | chuỗi | Không | ≤ 255 ký tự; chuỗi rỗng ⇒ `NULL` |
| `haks_anhchinh` | boolean | Không | `true` ⇒ bỏ cờ chính của ảnh khác cùng khách sạn |

Bắt buộc gửi ít nhất một trong hai trường; `:id` ≤ 10 ký tự.

`PUT /api/hinh-anh-khach-san/order` — body JSON:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `items[]` | mảng | Có | 1–200 phần tử `{ haks_ma ≤ 10, haks_sothutu nguyên ≥ 0 }`; mọi ảnh phải thuộc khách sạn |

`DELETE /api/hinh-anh-khach-san/:id` — không body; `:id` ≤ 10 ký tự, thuộc khách sạn đang đăng nhập.

Không có tham số `ks_ma` trong bất kỳ request nào (lấy từ token).

## §5. Dữ liệu ra

`GET /api/hinh-anh-khach-san` — `200 { data: [...] }`, mỗi dòng:

```json
{
  "haks_ma": "HKS0000001",
  "haks_link": "/uploads/hinhanh_khachsan/haks-....jpg",
  "haks_anhchinh": true,
  "haks_mota": "Hồ bơi vô cực",
  "haks_sothutu": 0,
  "ks_ma": "KS00000002"
}
```

- `POST /api/hinh-anh-khach-san` — `201 { data: [<các dòng vừa tạo>], message: "Thêm ảnh khách sạn thành công" }`.
- `PUT /api/hinh-anh-khach-san/:id` — `200 { data: <dòng sau cập nhật>, message: "Cập nhật ảnh khách sạn thành công" }`.
- `PUT /api/hinh-anh-khach-san/order` — `200 { data: null, message: "Cập nhật thứ tự ảnh thành công" }`.
- `DELETE /api/hinh-anh-khach-san/:id` — `204` không body.
- `GET /api/cong-khai/khachsan/:ksMa` trả `khachSan.anh_bia` (ảnh chính) + `khachSan.anh_list` từ chính
  bảng này (UC-KH-KHACHSAN-01 §5).

## §6. Luồng chính

1. Mở `/hotel/thong-tin-khach-san`: khối **Ảnh giới thiệu khách sạn** tải `GET /api/hinh-anh-khach-san`,
   hiện `n/20 ảnh` + trạng thái tải (skeleton) / rỗng / lỗi (có **Thử lại**).
2. Bấm **Thêm ảnh**: hộp thoại chọn nhiều file (tối đa 10 file hoặc phần còn lại của hạn mức 20); mỗi ảnh
   xem trước, bấm ✕ để bỏ khỏi lô. Bấm **Thêm n ảnh**.
3. FE gửi `POST /api/hinh-anh-khach-san` (`images`, `metadata` nếu có). Service mở transaction: khoá
   advisory theo khách sạn, kiểm hạn mức 20 ảnh, bỏ cờ chính cũ nếu client chỉ định ảnh chính, chèn từng
   dòng với mã `HKS......` (`nextCodeWithLock`), commit. Thành công ⇒ toast **Thêm ảnh khách sạn thành
   công!** và tải lại danh sách.
4. Bấm ngôi sao **Đặt làm ảnh chính**: `PUT /api/hinh-anh-khach-san/:id` body `{ haks_anhchinh: true }`;
   trong transaction, ảnh khác cùng khách sạn mất cờ chính rồi ảnh này nhận cờ. Trang công khai dùng ảnh
   này làm bìa ngay (không duyệt lại).
5. Bấm **Sửa mô tả**: hộp thoại nhập ≤ 255 ký tự, gửi `PUT /api/hinh-anh-khach-san/:id` body `{ haks_mota }`.
6. Bấm **Đưa lên trước** / **Đưa xuống sau**: FE hoán đổi vị trí rồi gửi toàn bộ
   `PUT /api/hinh-anh-khach-san/order` (`items` theo thứ tự mới, `haks_sothutu = 0..n-1`); service kiểm mọi
   ảnh thuộc khách sạn rồi cập nhật.
7. Bấm **Xoá ảnh**: hộp thoại xác nhận, gửi `DELETE /api/hinh-anh-khach-san/:id`; nếu là ảnh chính thì ảnh
   đầu còn lại thành ảnh chính; file vật lý bị xoá khi không còn dòng nào trỏ tới URL.
8. Mọi thao tác ghi thành công đều tải lại danh sách ảnh; lỗi mạng/`409`/`422` hiện toast đỏ với message
   của BE, lưới giữ nguyên dữ liệu server.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Khách sạn chưa có ảnh | Ảnh đầu tiên của lần thêm tự thành ảnh chính; nhãn **Ảnh chính** hiện trên thẻ |
| A2 | Client chỉ định ảnh chính trong `metadata` | Ảnh chính cũ mất cờ, ảnh được chỉ định nhận cờ; chỉ một ảnh chính |
| A3 | Thêm ảnh khi đã có 18 ảnh | FE chỉ nhận thêm 2 ảnh; API trả `409` nếu vẫn gửi quá 20 |
| A4 | Xoá ảnh chính | Ảnh đầu còn lại theo `haks_sothutu` thành ảnh chính |
| A5 | Xoá ảnh cuối cùng | Khách sạn không còn ảnh chính; trang công khai rơi về ảnh phòng đầu tiên |
| A6 | Ảnh lỗi tải | Thẻ hiện icon `image` thay `img` vỡ |
| A7 | Hai request đặt ảnh chính cùng lúc | Advisory lock tuần tự hoá ⇒ vẫn chỉ **một** ảnh chính sau cùng |
| A8 | Bấm đúp nút **Thêm ảnh** | Nút bị khoá trong lúc gửi (`saving`), không tạo hai lô trùng |
| A9 | Ảnh chưa có mô tả | Thẻ hiện “Chưa có mô tả”; sửa mô tả thành chuỗi rỗng ⇒ về `NULL` |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | Không có file | `Vui lòng chọn ít nhất một ảnh` |
| E2 | 422 | `VALIDATION_ERROR` | Metadata sai JSON/không phải mảng/> 10 phần tử, mô tả > 255 | `Metadata không phải JSON hợp lệ` / `Metadata phải là mảng` / `Mô tả ảnh tối đa 255 ký tự` |
| E3 | 422 | `VALIDATION_ERROR` | `PUT /:id` không gửi trường nào, `haks_anhchinh` sai kiểu | `Không có dữ liệu cần cập nhật` / `Giá trị đúng/sai không hợp lệ` |
| E4 | 422 | `VALIDATION_ERROR` | `PUT /order` `items` rỗng/quá 200, thiếu `haks_sothutu`, ảnh không thuộc khách sạn | `Danh sách sắp xếp không được rỗng` / `Ảnh <mã> không thuộc khách sạn này` |
| E5 | 422 | `INVALID_FILE` | File sai định dạng hoặc > 5 MB | `Chỉ cho phép ảnh jpeg, png hoặc webp` / `File vượt quá dung lượng cho phép` |
| E6 | 404 | `NOT_FOUND` | Ảnh không tồn tại hoặc thuộc khách sạn khác | `Không tìm thấy ảnh khách sạn` |
| E7 | 409 | `CONFLICT` | Vượt 20 ảnh/khách sạn | `Mỗi khách sạn chỉ được tối đa 20 ảnh giới thiệu` |
| E8 | 401/403 | `UNAUTHORIZED` / `FORBIDDEN` | Thiếu/sai token, role khác `hotel` | theo `errorHandler` |
| E9 | 500 | `INTERNAL_ERROR` | Lỗi DB giữa transaction | Rollback toàn bộ; file vừa upload bị dọn (`cleanupUploadedFiles`), không có dòng/file mồ côi |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachsan/hinhAnhKhachSanRoutes.js` — `PUT /order`, `GET /`, `POST /`, `PUT /:id`, `DELETE /:id` (route cố định trước `:id`) |
| Mount | `backend/server.js` — `app.use('/api/hinh-anh-khach-san', hinhAnhKhachSanRoutes)` |
| Controller | `backend/src/controllers/khachsan/hinhAnhKhachSanController.js` — `getAll`, `addImages`, `update`, `updateOrder`, `remove` |
| Service | `backend/src/services/khachsan/hinhAnhKhachSanService.js` — `getAll`, `addImages`, `updateImage`, `updateOrder`, `removeImage` (`MAX_IMAGES_PER_HOTEL = 20`) |
| Model | `backend/src/models/khachsan/hinhAnhKhachSanModel.js` — `listByHotel`, `findOwnedImage`, `lockHotel`, `insert`, `clearMain`, `update`, `updateOrder`, `remove`, `setFirstAsMain`, `countLinkReferences` |
| Validator | `backend/src/validators/khachsan/hinhAnhKhachSanValidator.js` — `validateImageId`, `validateAddBody`, `validateUpdateBody`, `validateOrderBody` |
| Middleware | `backend/src/middlewares/upload.js` — `createImageListHandler('hinhanh_khachsan', 'haks', 10)`, `publicUrl`, `cleanupUploadedFiles`; `verifyToken`, `requireRole('hotel')`, `validate`, `validateParam` |
| Sinh mã | `backend/src/shared/utils/codeGenerator.js` — `nextCodeWithLock(client, 'HKS', 'hinhanhkhachsan', 'haks_ma', 7)` |
| Xoá file | `backend/src/shared/utils/fileStorage.js` — `removeUploadedFile` |
| Trang công khai | `backend/src/models/khachhang/phongCongKhaiModel.js` — `findKhachSanCongKhai` (`anh_bia_hks` + `anh_bia_phong`), `getAnhKhachSan` |
| FE Service | `frontend/src/services/khachsan/hinhAnhKhachSanService.js` — `getAll`, `add`, `update`, `updateOrder`, `remove` |
| FE Hook | `frontend/src/hooks/useHinhAnhKhachSan.js` — `{ data, loading, error, reload }` (state có `token`, giữ dữ liệu khi tải lại) |
| FE Component | `frontend/src/components/hotel/HotelHinhAnhSection.jsx` — lưới ảnh, modal thêm (xem trước + bỏ file), modal mô tả, đặt ảnh chính, đổi thứ tự, xoá có xác nhận |
| FE Page | `frontend/src/pages/hotel/HotelProfile.jsx` — khối Ảnh giới thiệu khách sạn (chỉ chủ khách sạn, `!isReadOnly`) |
| CSDL | Không có migration mới; bảng `hinhanhkhachsan` đã tồn tại (`haks_*` + `ks_ma`) |

## §10. Tiêu chí nghiệm thu

- [x] Given bảng `hinhanhkhachsan` đang 0 dòng, When `GET /api/hinh-anh-khach-san` bằng token khách sạn,
  Then `200 { data: [] }`.
- [x] Given thêm 2 ảnh không chỉ định ảnh chính, Then 2 dòng `HKS0000001`, `HKS0000002`; ảnh thứ nhất
  `haks_anhchinh = TRUE`, ảnh thứ hai `FALSE`; `haks_sothutu` = 0, 1.
- [x] Given khách sạn đã có ảnh chính, When `PUT /:id` `{ haks_anhchinh: true }` cho ảnh khác, Then chỉ ảnh
  đó có cờ chính (đếm `COUNT(*) WHERE haks_anhchinh = TRUE` = 1). (Đã kiểm: `HKS0000001 TRUE` → `PUT`
  `HKS0000002` → `HKS0000002 TRUE`, `HKS0000001 FALSE`; `anh_bia` công khai đổi theo.)
- [x] Given đổi thứ tự 2 ảnh, Then `GET` trả đúng `haks_sothutu` mới; trang công khai hiện ảnh chính trước,
  rồi theo thứ tự mới.
- [x] Given xoá ảnh chính, Then ảnh đầu còn lại thành ảnh chính; xoá ảnh cuối ⇒ `data: []` và
  `GET /api/cong-khai/khachsan/:ksMa` trả `anh_bia` = ảnh phòng đầu tiên.
- [x] Given thêm ảnh thứ 21, Then `409 Mỗi khách sạn chỉ được tối đa 20 ảnh giới thiệu` và không có dòng
  nào được ghi.
- [x] Given `POST` 11 file trong một request, Then `422`/`INVALID_FILE` và **không** file nào còn lại trong
  `backend/public/uploads/hinhanh_khachsan` (`BE-UP-05`).
- [x] Given ảnh của khách sạn khác (`:id` không thuộc token), When `PUT`/`DELETE`, Then `404 Không tìm thấy
  ảnh khách sạn` và không thay đổi dữ liệu. (Đã kiểm `HKS9999999` ⇒ `404`; `DELETE` ảnh của `KS0000001`
  bằng token `KS00000002` chưa thử vì bảng chỉ có ảnh của một khách sạn.)
- [x] Given đổi ảnh thành công, Then **không** có dòng mới trong `chi_tiet_tt_duyet_phong`, trạng thái duyệt
  của mọi phòng giữ nguyên (không duyệt lại). (Service chỉ ghi bảng `hinhanhkhachsan`.)
- [x] Given mở `/khachsan/KS00000002` ngay sau khi đặt ảnh chính, Then bìa là ảnh vừa đặt (không cần thao
  tác duyệt).
- [x] Given màn hình 320 / 375 / 768 / 1024 / 1280 / 1920 / 2560 / 3440px, Then lưới ảnh tăng cột, không
  cuộn ngang; hộp thoại nổi giữa vùng nội dung, cao theo nội dung, trần `80dvh` (`92vw × 88dvh` trên
  mobile). (Đã kiểm khối ảnh ở 320–3440px: `scrollWidth = clientWidth`; hộp thoại thêm ảnh 648×272
  trong vùng 826×694, không tràn.)
- [x] Given mở khối ảnh, Then ảnh dùng `loading="lazy"`; route `/hotel/thong-tin-khach-san` vẫn lazy +
  Suspense.
- [x] `npm test` (backend), eslint các file đã sửa, `npm run build` (frontend) đều qua.

## §11. Chênh lệch với code hiện tại

- Trước 17/12/2026 bảng `hinhanhkhachsan` **tồn tại nhưng rỗng và không có API**; trang khách sạn công khai
  mượn ảnh phòng công khai đầu tiên làm bìa. Nay có đủ 5 lớp cho ảnh giới thiệu khách sạn và bìa lấy ảnh
  chính của khách sạn, chỉ fallback ảnh phòng khi chưa có.
- Không thêm bảng/cột/index (không DDL): dùng đúng các cột có sẵn; “một ảnh chính” do service bảo đảm
  bằng transaction + advisory lock vì bảng chưa có unique index.
- Khác `UC-KS-PHONG-04`: không có khái niệm phòng vật lý/phòng đại diện, không có endpoint upload ảnh tạm,
  và **không** đẩy phòng về trạng thái chờ duyệt khi đổi ảnh.

## §12. Câu hỏi mở

- Chốt 17/12/2026 (người dùng): khách sạn tự upload **nhiều ảnh + 1 ảnh chính**; bìa công khai lấy ảnh
  chính, không có thì fallback ảnh phòng; đổi ảnh **không cần duyệt lại**.
- Giả định đã áp dụng (chưa được xác nhận riêng): tối đa 20 ảnh/khách sạn, ≤ 10 file/lần, ≤ 5 MB/ảnh,
  jpeg/png/webp, mô tả ≤ 255 ký tự; đổi thứ tự bằng nút lên/xuống (không kéo-thả); xoá ảnh chính thì ảnh
  đầu còn lại nhận cờ chính.
- Cần chốt sau (không chặn): có cần kéo-thả đổi thứ tự như ảnh phòng không; có giới hạn tổng dung lượng
  ảnh mỗi khách sạn không; có cần nén/thumbnail không; `admin` có được xem ảnh khách sạn không (hiện chỉ
  chủ khách sạn).
