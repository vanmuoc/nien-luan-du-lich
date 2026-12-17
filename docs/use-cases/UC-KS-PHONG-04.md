# UC-KS-PHONG-04 — Khách sạn quản lý thư viện ảnh phòng

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-PHONG-04` |
| Actor | `khachsan` (quản trị sàn chỉ xem ảnh ở `UC-ADM-DUYETPHONG-01`) |
| API | `GET /api/hinh-anh-phong?phongMa=`, `POST /api/hinh-anh-phong`, `POST /api/hinh-anh-phong/upload`, `PUT /api/hinh-anh-phong/:id`, `PUT /api/hinh-anh-phong/order`, `DELETE /api/hinh-anh-phong/:id` |
| Màn hình | `/hotel/khu-tang/tang/:tangStt?phong=<mã>` — khối **Thư viện ảnh phòng** trong `PhongTangPage`; ảnh nháp hiện khi `?phong=new` |
| Quy tắc liên quan | `BE-AUTH-10`, `BE-MD-01`, `BE-SV-04`, `BE-TX-01..05`, `BE-UP-02`, `BE-BR-05`, `FE-RSP-01..18`, `FE-PAG-01..14`, `FE-LZY-01..08`, `E2E-01..07`, `DB-RO-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn tự quản lý **ảnh phòng độc lập** (thêm, sửa mô tả, xoá, đổi thứ tự, đặt ảnh chính) ngay trong dashboard phòng, thay vì chỉ thêm được ảnh thông qua tiện nghi; ảnh nháp cũng thêm được ngay khi tạo phòng.

## §2. Tiền điều kiện

- Đăng nhập role `khachsan`; `ks_ma` lấy từ token (`getHotelId`), không nhận từ client (`BE-AUTH-10`).
- Phòng tồn tại và thuộc khách sạn đang đăng nhập: `phong → tang → khu → ks_ma`.
- Phòng được ghi ảnh là **phòng đại diện** hoặc **phòng độc lập**; phòng vật lý trong nhóm chỉ xem, kế thừa ảnh của phòng đại diện.
- Đã chạy migration `backend/db/migrations/005_hinhanhphong_thutu.sql` (thêm `hinhanhphong.haphong_sothutu` + unique index một ảnh chính mỗi phòng). Bảng `hinhanhphong` đã tồn tại từ trước, không tạo bảng mới.
- Thư mục `backend/public/uploads/hinhanh_phong` do middleware `createImageUpload` tự tạo.

## §3. Hậu điều kiện

- Ảnh phòng lưu ở `hinhanhphong` (`haphong_ma`, `haphong_link`, `haphong_anhchinh`, `haphong_mota`, `haphong_sothutu`, `phong_ma`) — chỉ ghi cho phòng đại diện/phòng độc lập.
- Mỗi phòng tối đa **20 ảnh**; mỗi lần thêm tối đa **10 file**; mỗi file ≤ 5 MB, chỉ jpeg/png/webp (`BE-UP-02`).
- Mỗi phòng có **tối đa một ảnh chính** (`haphong_anhchinh = TRUE`), ràng buộc bằng unique index. Ảnh đầu tiên của phòng tự thành ảnh chính nếu chưa có; xoá ảnh chính thì ảnh đầu còn lại (theo `haphong_sothutu`) nhận cờ chính.
- Thứ tự hiển thị = `haphong_sothutu` tăng dần; ảnh chính do FE đưa lên đầu gallery. Đổi thứ tự xong, **ảnh đứng đầu danh sách tự thành ảnh chính** (ảnh bìa) để gallery và lưới ảnh luôn khớp nhau.
- Kéo-thả đổi thứ tự dùng **Pointer Events** (chuột và cảm ứng), không dùng HTML5 drag-and-drop; lưới ảnh cập nhật ngay (optimistic) trong lúc chờ server, không nháy skeleton khi tải lại.
- Mọi thay đổi ảnh (thêm/sửa mô tả/đổi thứ tự/đổi ảnh chính/xoá) **chỉ** đưa phòng đại diện đang **Đã duyệt** (`TTDP03`) về `TTDP02` (Chờ duyệt), kèm lý do `Tự động chuyển sang chờ duyệt do có cập nhật ảnh phòng.`; phòng `TTDP01`/`TTDP02`/`TTDP04` hoặc chưa có dòng trạng thái **giữ nguyên** (`BE-BR-05`).
- Xoá ảnh: xoá dòng DB trong transaction, sau khi commit mới xoá file vật lý nếu không còn dòng nào (ảnh phòng hoặc ảnh tiện nghi) trỏ tới URL đó.
- Gallery đầu trang gộp **ảnh phòng + ảnh tiện nghi**, khử trùng theo URL; checklist “Có ảnh phòng” đạt khi có ít nhất một ảnh phòng **hoặc** ảnh tiện nghi.
- Admin chỉ xem ảnh trong drawer duyệt phòng (`GET /api/duyet-phong/:id/chi-tiet` trả thêm `hinhAnh`), không có API ghi cho role `admin`.

## §4. Dữ liệu vào

`GET /api/hinh-anh-phong?phongMa=<mã>` — query:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phongMa` | chuỗi | Có | ≤ 10 ký tự; phòng thuộc khách sạn đang đăng nhập |

`POST /api/hinh-anh-phong` — `multipart/form-data`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `images` | file[] | Có | 1–10 file, jpeg/png/webp, ≤ 5 MB/file |
| `phong_ma` | chuỗi | Có | ≤ 10 ký tự; phòng đại diện hoặc phòng độc lập |
| `metadata` | chuỗi JSON | Không | Mảng cùng thứ tự file: `{ mota?: string ≤ 255, anhchinh?: boolean }` |

`POST /api/hinh-anh-phong/upload` — `multipart/form-data`, một file ở field `image`; trả `{ url }` để form tạo phòng giữ ảnh nháp.

`PUT /api/hinh-anh-phong/:id` — body JSON:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `haphong_mota` | chuỗi | Không | ≤ 255 ký tự; chuỗi rỗng ⇒ `NULL` |
| `haphong_anhchinh` | boolean | Không | `true` ⇒ bỏ cờ chính của ảnh khác cùng phòng |

Bắt buộc gửi ít nhất một trong hai trường; `:id` ≤ 10 ký tự.

`PUT /api/hinh-anh-phong/order` — body JSON:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `phongMa` | chuỗi | Có | ≤ 10 ký tự |
| `items[]` | mảng | Có | 1–200 phần tử `{ haphong_ma ≤ 10, haphong_sothutu nguyên ≥ 0 }`; mọi ảnh phải thuộc phòng |

`DELETE /api/hinh-anh-phong/:id` — không body; `:id` ≤ 10 ký tự, thuộc khách sạn đang đăng nhập.

Ảnh nháp khi tạo phòng: `POST /api/phong` nhận thêm `images[] = [{ link, mota?, anhchinh? }]` (≤ 20 ảnh, `link` bắt đầu `/uploads/`, ≤ 500 ký tự); chỉ dùng với `single`/`representative` — hợp đồng đầy đủ ở `UC-KS-PHONG-03`.

## §5. Dữ liệu ra

`GET /api/hinh-anh-phong?phongMa=` — `200 { data: [...] }`, mỗi dòng:

```json
{
  "haphong_ma": "HP0000001",
  "haphong_link": "/uploads/hinhanh_phong/hap-....jpg",
  "haphong_anhchinh": true,
  "haphong_mota": "Phòng view biển",
  "haphong_sothutu": 0,
  "phong_ma": "P0000001"
}
```

- `POST /api/hinh-anh-phong` — `201 { data: [<các dòng vừa tạo>], message: "Thêm ảnh phòng thành công" }`.
- `POST /api/hinh-anh-phong/upload` — `201 { data: { url: "/uploads/hinhanh_phong/hap-....jpg" } }`.
- `PUT /api/hinh-anh-phong/:id` — `200 { data: <dòng sau cập nhật>, message: "Cập nhật ảnh phòng thành công" }`.
- `PUT /api/hinh-anh-phong/order` — `200 { data: null, message: "Cập nhật thứ tự ảnh thành công" }`.
- `DELETE /api/hinh-anh-phong/:id` — `204` không body.
- `GET /api/duyet-phong/:id/chi-tiet` trả thêm `hinhAnh` cùng cấu trúc trên (admin only).

## §6. Luồng chính

1. Mở `/hotel/khu-tang/tang/:tangStt?phong=<mã>`: dashboard tải `GET /phong/:id` và `GET /hinh-anh-phong?phongMa=`; gallery đầu trang gộp ảnh phòng (ảnh chính trước, rồi `haphong_sothutu`) với ảnh tiện nghi, khử trùng URL.
2. Khối **Thư viện ảnh phòng** nằm trên mục Tiện nghi, hiện `n/20 ảnh`, trạng thái tải (skeleton) / rỗng / lỗi.
3. Bấm **Thêm ảnh**: chọn tối đa 10 file (hoặc phần còn lại của hạn mức 20). Trong hộp thoại, mỗi ảnh có số thứ tự `#n`, ô mô tả, radio **Chọn làm ảnh chính**; đổi thứ tự ngay bằng cách giữ nút kéo `drag_indicator` ở thumbnail hoặc bấm **Đưa lên đầu** / **↑** / **↓** trước khi lưu. Khi phòng chưa có ảnh chính, ảnh `#1` mặc định là ảnh chính và bám theo vị trí đầu sau mỗi lần sắp xếp; nếu người dùng tự bấm radio thì lựa chọn đó được giữ nguyên. Bấm **Lưu ảnh**.
4. FE gửi `POST /hinh-anh-phong` (`images`, `phong_ma`, `metadata` JSON). Service kiểm sở hữu phòng, chặn phòng vật lý (`409`), kiểm hạn mức 20 ảnh, mở transaction: bỏ cờ chính cũ nếu client chỉ định ảnh chính, chèn từng dòng với mã `HP......` (`nextCodeWithLock`), đưa phòng về `TTDP02` nếu cần, commit.
5. Thành công: toast **Thêm ảnh phòng thành công!**, tải lại danh sách ảnh + chi tiết phòng (badge trạng thái + checklist hồ sơ).
6. Đổi thứ tự: giữ nút **kéo** (`drag_indicator`) ở góc ảnh rồi thả lên ảnh khác, hoặc bấm **Đưa lên đầu** / **←** / **→**. Lưới ảnh đổi ngay tại chỗ (optimistic), FE gửi `PUT /hinh-anh-phong/order` với toàn bộ `items` theo thứ tự mới; service kiểm mọi ảnh thuộc phòng rồi cập nhật `haphong_sothutu`. Nếu ảnh đứng đầu chưa phải ảnh chính, FE gọi tiếp `PUT /hinh-anh-phong/:id` `{ haphong_anhchinh: true }` để ảnh đầu thành ảnh bìa, rồi mới tải lại danh sách. Lỗi mạng ⇒ trả lưới về thứ tự server và báo toast đỏ.
7. Bấm ngôi sao **Đặt làm ảnh chính**: `PUT /hinh-anh-phong/:id` body `{ haphong_anhchinh: true }`; ảnh khác cùng phòng mất cờ chính.
8. Bấm **Sửa mô tả**: modal nhập ≤ 255 ký tự, gửi `PUT /hinh-anh-phong/:id` body `{ haphong_mota }`.
9. Bấm **Xoá ảnh**: xác nhận, gửi `DELETE /hinh-anh-phong/:id`; nếu là ảnh chính thì ảnh đầu còn lại thành ảnh chính; file vật lý bị xoá khi không còn tham chiếu.
10. Mọi thao tác ghi thành công đều tải lại phòng đang xem + danh sách cột trái + badge thống kê của tầng.
11. Tạo phòng mới (`?phong=new`): khối ảnh phòng chuyển sang chế độ nháp — mỗi lần thêm, FE upload từng file qua `POST /hinh-anh-phong/upload`, giữ URL + mô tả + ảnh chính trong state; khi bấm tạo phòng, `images[]` gửi kèm `POST /phong` và được ghi trong cùng transaction. Khối này dùng được ở **cả 3 chế độ**; với chế độ **Hàng loạt**, bộ ảnh nháp áp dụng cho **mọi phòng trong dải** (banner nhắc số phòng) và thứ tự vẫn đổi được trước khi lưu.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Phòng chưa có ảnh nào | Ảnh đầu tiên của lần thêm tự thành ảnh chính; nhãn **Ảnh chính** hiện trên thẻ |
| A2 | Client chỉ định ảnh chính trong `metadata` | Ảnh chính cũ mất cờ, ảnh được chỉ định nhận cờ; chỉ một ảnh chính |
| A3 | Thêm ảnh khi đã có 18 ảnh | Chỉ nhận thêm 2 ảnh; phần vượt bị loại ở FE, API trả `409` nếu vẫn gửi quá 20 |
| A4 | Đổi thứ tự bằng kéo-thả (chuột/cảm ứng), nút **Đưa lên đầu** hoặc ←/→ | Lưới đổi ngay, gửi lại toàn bộ `items`; ảnh đứng đầu nhận cờ chính; tải lại danh sách để khớp server |
| A4b | Kéo thả vào khoảng trống giữa các thẻ | Không đổi thứ tự (chỉ nhận khi thả lên một thẻ ảnh khác) |
| A5 | Xoá ảnh chính | Ảnh đầu còn lại theo `haphong_sothutu` thành ảnh chính |
| A6 | Xoá ảnh mà URL còn được ảnh tiện nghi dùng | Chỉ xoá dòng `hinhanhphong`; file vật lý giữ nguyên |
| A7 | Đang xem phòng vật lý | Khối ảnh phòng chỉ đọc, ghi chú kế thừa ảnh của phòng đại diện, không có nút thêm/sửa/xoá |
| A8 | Mở khoá khi đang ở chế độ **Hàng loạt** | Khối ảnh phòng hoạt động bình thường; banner nhắc bộ ảnh áp dụng cho mọi phòng trong dải, `images[]` ghi cho từng phòng |
| A8b | Đổi thứ tự ảnh ngay trong hộp thoại **Thêm ảnh** (kéo thumbnail hoặc nút ↑/↓) | Danh sách file đổi thứ tự tại chỗ trước khi lưu; khi lưu, thứ tự này thành `haphong_sothutu` của ảnh mới |
| A9 | Đổi sang phòng khác / rời trang tạo phòng | Ảnh nháp bị xoá khỏi state, giải phóng `objectURL` |
| A10 | Ảnh lỗi tải | `ImageThumb` hiện khối chữ viết tắt thay vì ảnh vỡ |
| A11 | Phòng đang ở `TTDP01`/`TTDP04` và thêm ảnh | Ghi thêm bản ghi `TTDP02`; nếu đã `TTDP02` thì không ghi trùng |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | Thiếu `phongMa`/`phong_ma`, mã > 10 ký tự | `Thiếu mã phòng` / `mã phòng tối đa 10 ký tự` |
| E2 | 422 | `VALIDATION_ERROR` | Không có file, metadata sai JSON/không phải mảng, metadata > 10 phần tử, mô tả > 255 ký tự | `Vui lòng chọn ít nhất một ảnh` / `Metadata không phải JSON hợp lệ` / `Mô tả ảnh tối đa 255 ký tự` |
| E3 | 422 | `VALIDATION_ERROR` | `PUT /:id` không gửi trường nào, `haphong_anhchinh` sai kiểu | `Không có dữ liệu cần cập nhật` / `Giá trị đúng/sai không hợp lệ` |
| E4 | 422 | `VALIDATION_ERROR` | `PUT /order` thiếu `phongMa`, `items` rỗng, thiếu/âm `haphong_sothutu`, ảnh không thuộc phòng | `Danh sách sắp xếp không được rỗng` / `Ảnh <mã> không thuộc phòng này` |
| E5 | 422 | `INVALID_FILE` | File sai định dạng hoặc > 5 MB | `File tải lên không hợp lệ` / `File vượt quá dung lượng cho phép` |
| E6 | 404 | `NOT_FOUND` | Phòng/ảnh không tồn tại hoặc thuộc khách sạn khác | `Không tìm thấy phòng` / `Không tìm thấy ảnh phòng` |
| E7 | 409 | `CONFLICT` | Ghi ảnh trên phòng vật lý | `Đây là phòng vật lý; chỉ phòng đại diện của nhóm mới được thay đổi ảnh phòng` |
| E8 | 409 | `CONFLICT` | Vượt 20 ảnh/phòng | `Mỗi phòng chỉ được tối đa 20 ảnh` |
| E9 | 401/403 | `UNAUTHORIZED` / `FORBIDDEN` | Thiếu/sai token, role khác `hotel` | theo `errorHandler` |
| E10 | 500 | `INTERNAL_ERROR` | Lỗi DB giữa transaction | Rollback toàn bộ, không có dòng/file mồ côi |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachsan/hinhAnhPhongRoutes.js` — `POST /upload`, `PUT /order`, `GET /`, `POST /`, `PUT /:id`, `DELETE /:id` (route cố định trước `:id`) |
| Controller | `backend/src/controllers/khachsan/hinhAnhPhongController.js` — `getByPhong`, `upload`, `addImages`, `update`, `updateOrder`, `remove` |
| Service | `backend/src/services/khachsan/hinhAnhPhongService.js` — `getAllByPhong`, `addImages`, `updateImage`, `updateOrder`, `removeImage`, `resolveWritableRoom`, `requestReapproval`, `MAX_IMAGES_PER_ROOM` |
| Model | `backend/src/models/khachsan/hinhAnhPhongModel.js` — `getByPhong`, `findOwnedRoom`, `findOwnedImage`, `getRoomGroup`, `getLatestStatus`, `insertStatus`, `listByPhong`, `insert`, `clearMain`, `update`, `updateOrder`, `remove`, `setFirstAsMain`, `countLinkReferences` |
| Validator | `backend/src/validators/khachsan/hinhAnhPhongValidator.js` — `validatePhongQuery`, `validateImageId`, `validateAddBody`, `validateUpdateBody`, `validateOrderBody` |
| Middleware | `backend/src/middlewares/upload.js` (`createImageUpload('hinhanh_phong', 'hap')`), `verifyToken`, `requireRole('hotel')`, `validate`, `validateQuery`, `validateParam` |
| Tạo phòng kèm ảnh | `backend/src/validators/khachsan/phongValidator.js` (`readRoomImages`), `backend/src/services/khachsan/phongService.js` (`create` ghi `hinhanhphong` trong transaction) |
| Kiểm hồ sơ | `backend/src/models/khachsan/phongModel.js` (`getHoSo` đếm ảnh phòng + ảnh tiện nghi), `backend/src/shared/utils/phongCompleteness.js` |
| Duyệt phòng (admin) | `backend/src/services/san/duyetPhongService.js` (`getDetail` trả thêm `hinhAnh`), `frontend/src/components/san/DuyetPhongDetailDrawer.jsx` |
| Migration | `backend/db/migrations/005_hinhanhphong_thutu.sql` + `005_hinhanhphong_thutu.down.sql` (`haphong_sothutu`, unique index `ux_hinhanhphong_anhchinh`) |
| Test | `backend/src/validators/khachsan/hinhAnhPhongValidator.test.js`, `backend/src/validators/khachsan/phongValidator.test.js` (ca `images[]`) |
| FE Service | `frontend/src/services/khachsan/hinhAnhPhongService.js` — `getByPhong`, `upload`, `add`, `update`, `updateOrder`, `remove` |
| FE Hook | `frontend/src/hooks/usePhongHinhAnh.js` — `{ data, loading, error, reload }` (state có `key`, không setState đồng bộ trong effect; giữ dữ liệu phòng đang xem khi tải lại để không nháy skeleton) |
| FE Component | `frontend/src/components/hotel/phong/PhongHinhAnhSection.jsx` (thư viện ảnh + kéo-thả Pointer Events + modal thêm/sửa + trạng thái tải/rỗng/lỗi), `frontend/src/components/hotel/phong/phongShared.jsx` (`buildGalleryImages` gộp ảnh phòng + tiện nghi, `Modal` ôm nội dung với trần `max-h-[80dvh]`, nền `p-[4vw] sm:px-[10vw] sm:py-[10dvh]`) |
| FE Page | `frontend/src/pages/hotel/PhongTangPage.jsx` (`draftImages`, `hinhAnh`, gallery gộp, `handleCreate` gửi `images`) |

## §10. Tiêu chí nghiệm thu

- [ ] Given chạy migration `005`, Then bảng `hinhanhphong` có cột `haphong_sothutu` (integer, not null, default 0) và unique index `ux_hinhanhphong_anhchinh` trên `(phong_ma) WHERE haphong_anhchinh IS TRUE`.
- [ ] Given phòng đại diện chưa có ảnh, When thêm 3 ảnh không chỉ định ảnh chính, Then ảnh thứ nhất có `haphong_anhchinh = TRUE`, hai ảnh còn lại `FALSE`, thứ tự 0/1/2.
- [ ] Given phòng đã có ảnh chính, When thêm ảnh và chọn ảnh chính mới, Then chỉ ảnh mới có cờ chính (DB không vi phạm unique index).
- [ ] Given đổi thứ tự 2 ảnh bằng cách kéo nút `drag_indicator` (chuột hoặc cảm ứng) hoặc nút ←/→, When thả, Then lưới đổi ngay, DB lưu `haphong_sothutu` mới và ảnh đứng đầu thành ảnh chính (`haphong_anhchinh = TRUE`).
- [ ] Given kéo ảnh vào khoảng trống giữa hai thẻ, Then không đổi thứ tự và ảnh không bị mất.
- [ ] Given đổi thứ tự thất bại (mất mạng/`409`), Then lưới quay về thứ tự server và hiện toast lỗi.
- [ ] Given xoá ảnh chính, Then ảnh đầu còn lại thành ảnh chính; nếu không còn ảnh nào thì phòng không có ảnh chính.
- [ ] Given xoá ảnh có URL còn dùng ở `tiennghi_phong`, Then dòng `hinhanhphong` mất nhưng file vật lý vẫn còn.
- [ ] Given thêm ảnh thứ 21, Then `409 Mỗi phòng chỉ được tối đa 20 ảnh` và không có dòng nào được ghi.
- [ ] Given gọi API ghi với phòng vật lý, Then `409` và ảnh của phòng đại diện không đổi.
- [ ] Given phòng của khách sạn khác, Then `404 Không tìm thấy phòng`/`Không tìm thấy ảnh phòng`.
- [ ] Given thao tác ảnh thành công ở phòng `TTDP03` (Đã duyệt), Then phòng chuyển `TTDP02` kèm lý do, đúng **một** dòng trạng thái mới; phòng đã `TTDP02` không phát sinh bản ghi trùng.
- [ ] Given thao tác ảnh thành công ở phòng `TTDP01`, `TTDP04` hoặc chưa có dòng trạng thái, Then trạng thái **giữ nguyên**, không sinh dòng `TTDP02` (`BE-BR-05`).
- [ ] Given tạo phòng kèm 3 ảnh nháp ở chế độ **1 phòng** hoặc **Đại diện**, Then phòng mới có 3 dòng `hinhanhphong`; chế độ **Hàng loạt** tạo 4 phòng cũng ghi đủ 3 dòng cho cả 4 phòng.
- [ ] Given đổi thứ tự 3 ảnh trong hộp thoại **Thêm ảnh** rồi lưu, Then ảnh mới lưu theo đúng thứ tự vừa sắp (`haphong_sothutu` tăng dần), ảnh `#1` hiện đầu thư viện.
- [ ] Given gallery đầu trang, Then ảnh phòng và ảnh tiện nghi cùng hiện, ảnh chính đứng đầu, URL trùng chỉ hiện một lần; checklist “Có ảnh phòng” đạt khi có một trong hai loại.
- [ ] Given drawer duyệt phòng admin, Then gallery gộp `hinhAnh` + ảnh tiện nghi và không có nút sửa/xoá.
- [ ] Given màn hình 320 / 375 / 768 / 1024 / 1280 / 1920 / 2560 / 3440px, Then lưới ảnh tăng cột theo mốc, không cuộn ngang; modal cao theo nội dung, trần `80dvh` và `80%` vùng nội dung.
- [ ] Given mở trang, Then ảnh dùng `loading="lazy"`; route `/hotel/khu-tang/tang/:tangStt` vẫn lazy + Suspense.
- [ ] `npm test` (backend), eslint các file đã sửa, `npm run build` (frontend) đều qua.

## §11. Chênh lệch với code hiện tại

- Trước đây repo chỉ có ảnh phòng thông qua `tiennghi_phong.pha_link`; bảng `hinhanhphong` tồn tại nhưng không có API, không có thứ tự, chỉ seed ghi trực tiếp. Nay có đủ 5 lớp cho ảnh phòng độc lập.
- Trước đây checklist hồ sơ coi “hình ảnh” = tiện nghi có ảnh; nay = ảnh phòng **hoặc** ảnh tiện nghi (`getHoSo` cộng hai nguồn).
- Trước đây gallery dashboard và drawer admin chỉ lấy ảnh tiện nghi; nay gộp cả hai nguồn qua `buildGalleryImages`, khử trùng URL.
- Trước đây form tạo phòng không gửi ảnh phòng; nay `POST /phong` nhận `images[]` và ghi trong cùng transaction cho **cả 3 chế độ** (Hàng loạt: mỗi phòng trong dải nhận cùng bộ ảnh). Trước đây khối ảnh phòng bị tắt ở chế độ Hàng loạt; nay dùng được như hai chế độ còn lại.
- Migration `005` đã được chạy trên DB dev ngày 14/12/2026 (xác nhận bằng đọc `information_schema.columns` + `pg_indexes`); mọi thay đổi CSDL khác vẫn theo `DB-RO-01..07`.
- Đổi thứ tự ảnh trước đây dùng HTML5 drag-and-drop trên `<article>`; trình duyệt giành thao tác kéo cho `<img>` nên kéo-thả không ăn. Nay dùng Pointer Events trên nút kéo `drag_indicator` (`setPointerCapture` + `document.elementFromPoint`), chạy được cả chuột và cảm ứng; lưới đổi ngay (optimistic) và **ảnh đứng đầu tự thành ảnh chính** để gallery không lệch với thứ tự người dùng đặt.
- Trước đây mọi thao tác ảnh đẩy **mọi** trạng thái khác `TTDP02` (kể cả `TTDP01`, `TTDP04`) sang `TTDP02`; nay chỉ phòng **Đã duyệt** (`TTDP03`) mới chuyển, các trạng thái khác giữ nguyên (chốt 17/12/2026, `BE-BR-05`).

## §12. Câu hỏi mở

- Đã chốt (14/12/2026): lưu ảnh phòng độc lập trong `hinhanhphong` + thêm cột thứ tự và unique index một ảnh chính/phòng; giữ nguyên ảnh đang gắn tiện nghi; gallery gộp hai nguồn; mọi thay đổi ảnh đưa phòng về `TTDP02`; phạm vi gồm cả phòng đã tạo và lúc tạo phòng; phòng vật lý kế thừa ảnh đại diện (ghi trực tiếp trả `409`); admin chỉ xem.
- Chốt 17/12/2026: chỉ phòng **Đã duyệt** (`TTDP03`) mới bị đưa về `TTDP02` khi đổi ảnh; `TTDP01`/`TTDP02`/`TTDP04`/chưa có dòng trạng thái giữ nguyên (`BE-BR-05`).
- Quy tắc đề xuất đang áp dụng (chưa được xác nhận riêng): tối đa 20 ảnh/phòng, ≤ 10 file/lần, ≤ 5 MB/ảnh, jpeg/png/webp, mô tả ≤ 255 ký tự. Nếu cần đổi hạn mức, sửa `MAX_IMAGES_PER_ROOM` (BE), `MAX_IMAGES`/`MAX_FILES_PER_UPLOAD` (FE) và validator.
- Cần chốt sau (không chặn): có cho phép dùng lại ảnh của phòng khác trong cùng khách sạn không; có cần nén ảnh/thumbnail không; có giới hạn tổng dung lượng ảnh mỗi phòng không.
