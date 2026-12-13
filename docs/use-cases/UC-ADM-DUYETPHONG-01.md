# UC-ADM-DUYETPHONG-01 — Lọc danh sách duyệt phòng theo tỉnh → xã → khách sạn

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-ADM-DUYETPHONG-01` |
| Actor | `admin` |
| API | `GET /api/duyet-phong` · `PUT /api/duyet-phong/:id/status` |
| Màn hình | `/admin/duyet-phong` (`frontend/src/pages/admin/DuyetPhongCRUD.jsx`) |
| Quy tắc liên quan | `FE-PAG-05`, `FE-PAG-07`, `FE-PAG-08`, `FE-RSP-01..05`, `BE-AUTH-10`, `PERF-07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Admin thu hẹp danh sách phòng cần duyệt theo **Tỉnh/Thành → Xã/Phường → Khách sạn** để duyệt đúng nhóm phòng của một khách sạn.

## §2. Tiền điều kiện

- Người dùng đăng nhập với role `admin` (JWT hợp lệ).
- Bảng `khachsan.dc_ma → dia_chi.xa_ma → xa.th_ma` có dữ liệu địa chỉ (khách sạn chưa có địa chỉ sẽ không khớp bộ lọc địa lý).

## §3. Hậu điều kiện

- Danh sách trả về chỉ gồm phòng có khách sạn khớp **tất cả** bộ lọc đang bật.
- Danh sách chỉ gồm **phòng đại diện** (hoặc phòng độc lập); phòng vật lý không xuất hiện và kế thừa trạng thái của phòng đại diện.
- `meta.total` / `meta.totalPages` tính theo cùng bộ lọc.
- Không thay đổi dữ liệu trong DB khi chỉ đọc danh sách.

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `q` | string | Không | ≤ 50 ký tự; tìm mã/tên phòng, tên khách sạn |
| `status` | string | Không | ≤ 10 ký tự; mã `ttdp_ma` |
| `th_ma` | string | Không | ≤ 10 ký tự; mã tỉnh/thành |
| `xa_ma` | string | Không | ≤ 10 ký tự; mã xã/phường |
| `ks_ma` | string | Không | ≤ 10 ký tự; mã khách sạn |
| `page` | number | Không | ≥ 1, mặc định 1 |
| `pageSize` | number | Không | 1–100, mặc định 20 |

## §5. Dữ liệu ra

`200` — `{ data: [...], meta: { page, pageSize, total, totalPages } }`.

Mỗi dòng giữ nguyên hợp đồng hiện tại (`phong_ma`, `phong_ten`, `ten_khach_san`, `ks_ma`, `ttdp_ma`, `ttdp_ten`, `yeu_cau_ks`, ...).

## §6. Luồng chính

1. Admin mở `/admin/duyet-phong`; FE gọi `GET /api/duyet-phong?page=1&pageSize=20`.
2. Admin chọn **Tỉnh**; FE xoá lựa chọn Xã và Khách sạn, đặt `page=1`, gọi lại API kèm `th_ma`.
3. Admin chọn **Xã**; FE xoá lựa chọn Khách sạn, đặt `page=1`, gọi lại API kèm `th_ma` + `xa_ma`.
4. Admin chọn **Khách sạn**; FE đặt `page=1`, gọi lại API kèm `th_ma` + `xa_ma` + `ks_ma`.
5. Validator chuẩn hoá query, kẹp phân trang; model lọc bằng `EXISTS` trên `dia_chi`/`xa` (và `ks.ks_ma` trực tiếp).
6. Controller trả `paginated(res, items, meta)`.

## §6.1. Duyệt / đình chỉ phòng đại diện

`PUT /api/duyet-phong/:id/status` — body `{ ttdp_ma, phan_hoi_san }`.

1. Admin bấm **Duyệt** / **Đình chỉ** ở dòng phòng đại diện hoặc trong drawer chi tiết.
2. FE gọi API với `id` = phòng đại diện, `ttdp_ma` = `TTDP03` (duyệt) hoặc `TTDP04` (đình chỉ).
3. Service kiểm tra phòng tồn tại; nếu là **phòng vật lý** (`is_dai_dien = FALSE` và có `nhom_phong_ma`) trả `409`, không ghi dữ liệu.
4. Kiểm tra chuyển trạng thái: `TTDP02 → TTDP03/TTDP04`, `TTDP03 → TTDP04`, `TTDP04 → TTDP03`; phòng `TTDP01` không có thao tác duyệt/đình chỉ.
5. Ghi **một** bản ghi `chi_tiet_tt_duyet_phong` cho phòng đại diện trong transaction; **không** ghi bản sao cho phòng vật lý.
6. Mọi màn hình đọc trạng thái phòng vật lý qua phòng đại diện cùng `nhom_phong_ma` (`PhongModel.EFFECTIVE_STATUS_JOIN`), nên cả nhóm luôn cùng trạng thái. Drawer hiện số phòng vật lý sẽ kế thừa.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Không chọn bộ lọc địa lý | Giữ hành vi cũ: toàn bộ phòng chờ duyệt theo `q`/`status` |
| A2 | Chỉ chọn Tỉnh | Lọc mọi phòng của khách sạn thuộc tỉnh đó |
| A3 | Chọn Tỉnh + Xã | Lọc phòng của khách sạn thuộc xã đó |
| A4 | Chọn đủ 3 cấp | Lọc phòng của đúng khách sạn đó |
| A5 | Bấm "Xóa bộ lọc" | Đưa 3 select về rỗng, xoá dòng "Đang lọc", `page=1`, gọi lại API không kèm `th_ma`/`xa_ma`/`ks_ma` |
| A6 | Bộ lọc không khớp phòng nào | `data: []`, `total: 0`; bảng hiện trạng thái rỗng, không phải lỗi |
| A7 | Đổi trang khi đang lọc | Giữ nguyên bộ lọc, chỉ đổi `page` |
| A8 | Bấm chip × của một cấp trong dòng "Đang lọc" | Xoá cấp đó và mọi cấp bên dưới (chip Tỉnh = xoá hết), `page=1` |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/sai/hết hạn token | `Vui lòng đăng nhập` / `Phiên đăng nhập đã hết hạn` |
| E2 | 403 | `FORBIDDEN` | Không phải `admin` | `Bạn không có quyền thực hiện` |
| E3 | 422 | `VALIDATION_ERROR` | `q` > 50, `status`/`th_ma`/`xa_ma`/`ks_ma` > 10 ký tự; `ttdp_ma` không thuộc `TTDP03`/`TTDP04` | `Dữ liệu không hợp lệ` + lỗi từng trường |
| E4 | 500 | `INTERNAL_ERROR` | Lỗi DB/không lường trước | `Đã có lỗi xảy ra, vui lòng thử lại` |
| E5 | 409 | `CONFLICT` | Duyệt/đình chỉ phòng vật lý, phòng chưa gửi duyệt, hoặc chuyển trạng thái không hợp lệ | `Đây là phòng vật lý; chỉ duyệt hoặc đình chỉ ở phòng đại diện của nhóm` / `Phòng này chưa được khách sạn gửi duyệt` / `Không thể chuyển sang trạng thái đã chọn` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/san/duyetPhongRoutes.js` — `GET /`, `PUT /:id/status` |
| Controller | `backend/src/controllers/san/duyetPhongController.js` — `getAll`, `updateStatus` |
| Service | `backend/src/services/san/duyetPhongService.js` — `getPage`, `updateStatus` |
| Model | `backend/src/models/san/duyetPhongModel.js` — `buildFilter`, `getPage`, `getRoom`, `getLatestStatus`, `insertStatus` |
| Model trạng thái phòng | `backend/src/models/khachsan/phongModel.js` — `EFFECTIVE_STATUS_JOIN`, `resolveRepresentatives` |
| Validator | `backend/src/validators/san/duyetPhongValidator.js` — `validateDuyetPhongListQuery` |
| Frontend service | `frontend/src/services/san/duyetPhongService.js` — `getPage` |
| Frontend hook | `frontend/src/hooks/usePagedList.js`, `frontend/src/hooks/useKhachSanOptions.js` |
| Frontend component | `frontend/src/components/san/LocationHotelFilter.jsx` (panel) · `LocationFilterSelect.jsx` (một cấp) · `LocationFilterHeader.jsx` (tiêu đề + nút xóa) · `LocationFilterFeedback.jsx` (chip + lỗi) |
| Frontend page | `frontend/src/pages/admin/DuyetPhongCRUD.jsx` |

## §10. Tiêu chí nghiệm thu

- [ ] Given khách sạn `KS0000001` thuộc xã `12091`, tỉnh `33`, When gọi `GET /api/duyet-phong?th_ma=33`, Then chỉ trả phòng của khách sạn thuộc tỉnh `33`.
- [ ] Given chọn thêm `xa_ma=12091`, Then danh sách tiếp tục thu hẹp đúng xã.
- [ ] Given chọn thêm `ks_ma=KS0000001`, Then chỉ còn phòng của khách sạn đó.
- [ ] Given đang ở trang 2, When đổi bất kỳ cấp lọc nào, Then `page` về 1 và bảng tải lại đúng bộ lọc.
- [ ] Given đổi Tỉnh, Then select Xã và Khách sạn bị xoá giá trị, select Xã tải lại danh sách mới.
- [ ] Given bộ lọc không khớp, Then bảng hiện trạng thái rỗng, không hiện lỗi.
- [ ] Given màn hình 320px, Then 3 select xếp 1 cột, không cuộn ngang; từ `sm` 2 cột, từ `lg` 3 cột.
- [ ] Given đã chọn bộ lọc, Then hiện dòng "Đang lọc" với chip từng cấp; bấm × trên chip thì xoá cấp đó và cấp dưới.
- [ ] Given danh mục tỉnh/xã/khách sạn tải lỗi, Then hiện banner lỗi + nút "Thử lại" gọi lại đúng danh mục lỗi.
- [ ] Given xã hoặc tỉnh chưa có dữ liệu, Then select hiện gợi ý "chưa có..." thay vì im lặng.
- [ ] Given tỉnh/xã đã tải xong và có dữ liệu, Then không hiện câu gợi ý tĩnh dưới select (chỉ dùng `placeholder`).
- [ ] Given màn hình ≥ 1920px, Then panel lọc, bảng và phân trang giãn 100% bề rộng, không trần px, không có khoảng trắng chết hai bên; mỗi ô lọc chiếm trọn cột, không đặt trần px.
- [ ] Given bảng phòng, Then chỉ có **một** cột "Thao tác"; ô "Số dòng" đủ rộng để caret không đè số.
- [ ] Given gọi API với `q` dài 51 ký tự, Then nhận `422` + `VALIDATION_ERROR`.
- [ ] Given phòng vật lý gọi API duyệt, Then `409` và không ghi bản ghi trạng thái.
- [ ] Given nhóm có N phòng vật lý, When duyệt phòng đại diện, Then cả nhóm trả `TTDP03` khi đọc, drawer hiện "N phòng (kế thừa trạng thái)".
- [ ] Given không truyền bộ lọc, Then kết quả giống hành vi trước khi thêm tính năng.

## §11. Chênh lệch với code hiện tại

- Đã bổ sung `th_ma`/`xa_ma`/`ks_ma` vào `duyetPhongModel.buildFilter` và `validateDuyetPhongListQuery`.
- Đã thêm `LocationHotelFilter` + `useKhachSanOptions` và gắn vào `DuyetPhongCRUD.jsx`.
- Giao diện lọc hoàn chỉnh: panel có tiêu đề, nhãn từng cấp, trạng thái tải, gợi ý rỗng, chip "Đang lọc" xoá được, banner lỗi + "Thử lại", nút "Xóa bộ lọc"; tách 4 file con để giữ giới hạn 150 dòng/component (§9.1).
- Chưa có dữ liệu phòng ở trạng thái khác `TTDP01` trong DB mẫu nên danh sách duyệt trống; lọc địa lý đã được kiểm bằng SQL trực tiếp (xem báo cáo).
- Đã sửa lỗi hiển thị sau khi kiểm trên 27": bỏ cột "Thao tác" trùng, ô "Số dòng" đủ rộng cho caret, lưới lọc đúng 3 cột, bỏ gợi ý tĩnh; khung nội dung giãn 100% (FE-RSP-19/20, FE-CP-09, FE-PAG-15).
- 13/12/2026: chỉ phòng đại diện được duyệt/đình chỉ; bỏ ghi bản sao trạng thái cho phòng vật lý, thay bằng kế thừa khi đọc (`EFFECTIVE_STATUS_JOIN`); API trả `409` nếu thao tác trên phòng vật lý.

## §12. Câu hỏi mở

- Không có. Đã chốt: chỉ áp dụng cho trang có khách sạn; lọc 3 cấp; select ngang; state cục bộ.
