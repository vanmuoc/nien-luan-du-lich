# UC-ADM-DUYETPHONG-01 — Lọc danh sách duyệt phòng theo tỉnh → xã → khách sạn

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-ADM-DUYETPHONG-01` |
| Actor | `admin` |
| API | `GET /api/duyet-phong` · `GET /api/duyet-phong/:id/chi-tiet` · `PUT /api/duyet-phong/:id/status` |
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
- Drawer chi tiết chỉ tải dữ liệu của **phòng đại diện/độc lập** qua API admin riêng; gọi vào phòng vật lý trả `409`.
- Chi tiết trả đủ để duyệt: thông tin phòng (khu/tầng, sức chứa, ngành dịch vụ, danh mục phòng, loại phòng, trạng thái, lời nhắn KS, phản hồi Sàn, số phòng vật lý kế thừa), khung giờ, tiện nghi kèm ảnh, giá mặc định, đợt giá, lịch sử giá và % chiết khấu sàn.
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

Mỗi dòng giữ nguyên hợp đồng hiện tại (`phong_ma`, `phong_ten`, `phong_so`, `ten_khach_san`, `ks_ma`, `ttdp_ma`, `ttdp_ten`, `yeu_cau_ks`, ...).

`GET /api/duyet-phong/:id/chi-tiet` — `200`, `{ data: { phong, khungGios, tienNghi, hinhAnh, giaMacDinh, cacDotGia, lichSuGia, chiecKhauPhanTram } }`:

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `phong` | object | `phong_ma`, `phong_ten`, `phong_so`, `phong_succhua`, `phong_dientich`, `is_dai_dien`, `nhom_phong_ma`, `dai_dien_ma`, `so_phong_vat_ly`, `khu_ma`, `khu_ten`, `tang_stt`, `tang_ten`, `ndv_ma`, `ndv_ten`, `dmp_ten`, `lp_ten`, `ten_khach_san`, `ks_ma`, `ttdp_ma`, `ttdp_ten`, `thoigian`, `yeu_cau_ks`, `phan_hoi_san` |
| `khungGios` | array | Khung giờ của khách sạn: `kg_ma`, `kg_ten`, `kg_checkin`, `kg_checkout` |
| `tienNghi` | array | `tn_ma`, `tn_ten`, `pha_ma`, `pha_link`, `pha_anhchinh`, `pha_mota`, `pha_sothutu`, `tn_sothutu` |
| `hinhAnh` | array | Ảnh phòng độc lập: `haphong_ma`, `haphong_link`, `haphong_anhchinh`, `haphong_mota`, `haphong_sothutu`, `phong_ma` (gallery admin gộp ảnh phòng + ảnh tiện nghi, khử trùng URL) |
| `giaMacDinh` | array | Giá `MẶC ĐỊNH` đang hiệu lực hôm nay: `kg_ma`, `gp_giathue`, `gp_giakhachtra`, `so_luong`, `gp_ngaybatdau` |
| `cacDotGia` | array | Các dòng `gp_ten_dot <> 'MẶC ĐỊNH'` của lịch sử giá (kèm `gp_giakhachtra`) |
| `lichSuGia` | array | Tối đa 1000 dòng mới nhất (kèm `gp_giakhachtra`) |
| `chiecKhauPhanTram` | number | % phí sàn theo ngành dịch vụ của phòng (0 nếu chưa cấu hình) — `GIA-01..08`; `gp_giakhachtra` = `giaKhachTra(gp_giathue, chiecKhauPhanTram)`, cùng công thức với trang khách (`UC-KH-GIA-01`) |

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

## §6.2. Xem chi tiết phòng trước khi duyệt

`GET /api/duyet-phong/:id/chi-tiet` — admin only, chỉ đọc.

1. Admin bấm icon **Xem chi tiết** ở dòng phòng (hoặc mở drawer từ nút duyệt/đình chỉ).
2. FE gọi API với `id` = `phong_ma` của dòng; drawer hiện trạng thái **đang tải**.
3. Service kiểm tra phòng tồn tại; nếu là **phòng vật lý** (`nhom_phong_ma` có và tồn tại phòng đại diện) trả `409`.
4. Service trả một cục dữ liệu: thông tin phòng + khung giờ của khách sạn + tiện nghi kèm ảnh + giá mặc định đang hiệu lực + đợt giá + lịch sử giá + % chiết khấu sàn.
5. Drawer hiện: **thư viện ảnh phòng** (gộp `hinhAnh` + ảnh tiện nghi), danh sách tiện nghi, bảng giá mặc định, đợt giá, lịch giá 30 ngày, phí sàn, thông tin cơ bản, lời nhắn KS, phản hồi Sàn (nếu có), số phòng vật lý kế thừa; nhãn **Đại diện** / **Độc lập** cạnh tên phòng.
6. Bảng danh sách cũng hiện nhãn **Đại diện** / **Độc lập** cạnh tên phòng (`is_dai_dien` + `nhom_phong_ma`).
7. Drawer ở chế độ chỉ xem: ghi chú “Chỉ xem — dữ liệu do khách sạn thiết lập”, không hiện “Giá kế thừa từ phòng đại diện” cho phòng độc lập, không có nút cấu hình giá.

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
| A9 | Mở chi tiết phòng **chưa có** ảnh/tiện nghi/giá | Trả mảng rỗng; drawer hiện trạng thái rỗng đúng nghĩa (“chưa cập nhật ảnh/tiện nghi”, “0 khung giờ”), không hiện lỗi |
| A10 | Mở chi tiết phòng rồi bấm duyệt/từ chối | Drawer đóng, mở modal xác nhận như luồng hiện tại |
| A11 | Tải chi tiết lỗi mạng/5xx | Drawer hiện banner lỗi + nút **Thử lại** gọi lại đúng `id` |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/sai/hết hạn token | `Vui lòng đăng nhập` / `Phiên đăng nhập đã hết hạn` |
| E2 | 403 | `FORBIDDEN` | Không phải `admin` | `Bạn không có quyền thực hiện` |
| E3 | 422 | `VALIDATION_ERROR` | `q` > 50, `status`/`th_ma`/`xa_ma`/`ks_ma` > 10 ký tự; `ttdp_ma` không thuộc `TTDP03`/`TTDP04` | `Dữ liệu không hợp lệ` + lỗi từng trường |
| E4 | 500 | `INTERNAL_ERROR` | Lỗi DB/không lường trước | `Đã có lỗi xảy ra, vui lòng thử lại` |
| E5 | 409 | `CONFLICT` | Duyệt/đình chỉ phòng vật lý, phòng chưa gửi duyệt, hoặc chuyển trạng thái không hợp lệ | `Đây là phòng vật lý; chỉ duyệt hoặc đình chỉ ở phòng đại diện của nhóm` / `Phòng này chưa được khách sạn gửi duyệt` / `Không thể chuyển sang trạng thái đã chọn` |
| E6 | 404 | `NOT_FOUND` | `GET /:id/chi-tiet` với mã phòng không tồn tại | `Không tìm thấy phòng` |
| E7 | 409 | `CONFLICT` | `GET /:id/chi-tiet` với phòng vật lý thuộc nhóm có đại diện | `Đây là phòng vật lý; chỉ xem chi tiết ở phòng đại diện của nhóm` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/san/duyetPhongRoutes.js` — `GET /`, `GET /:id/chi-tiet`, `PUT /:id/status` |
| Controller | `backend/src/controllers/san/duyetPhongController.js` — `getAll`, `getDetail`, `updateStatus` |
| Service | `backend/src/services/san/duyetPhongService.js` — `getPage`, `getDetail`, `updateStatus` |
| Model | `backend/src/models/san/duyetPhongModel.js` — `buildFilter`, `getPage`, `getDetail`, `getKhungGio`, `getRoom`, `getLatestStatus`, `insertStatus` |
| Model dùng lại | `backend/src/models/khachsan/tienNghiPhongModel.js` (`getByPhong`), `backend/src/models/khachsan/hinhAnhPhongModel.js` (`getByPhong`), `backend/src/models/khachsan/giaPhongModel.js` (`getGiaMacDinh`, `getLichSuGia`, `getChiecKhauPhanTram`) |
| Model trạng thái phòng | `backend/src/models/khachsan/phongModel.js` — `EFFECTIVE_STATUS_JOIN`, `resolveRepresentatives` |
| Validator | `backend/src/validators/san/duyetPhongValidator.js` — `validateDuyetPhongListQuery` |
| Frontend service | `frontend/src/services/san/duyetPhongService.js` — `getPage`, `getDetail`, `updateStatus` |
| Frontend hook | `frontend/src/hooks/usePagedList.js`, `frontend/src/hooks/useKhachSanOptions.js`, `frontend/src/hooks/useDuyetPhongDetail.js` (tải chi tiết khi mở drawer, có `reload`) |
| Frontend component | `frontend/src/components/san/LocationHotelFilter.jsx` (panel) · `LocationFilterSelect.jsx` (một cấp) · `LocationFilterHeader.jsx` (tiêu đề + nút xóa) · `LocationFilterFeedback.jsx` (chip + lỗi) · `DuyetPhongDetailDrawer.jsx` (tải `getDetail`, loading/lỗi, nhãn Đại diện/Độc lập) |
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
- [ ] Given token `admin` gọi `GET /api/duyet-phong/P0000131/chi-tiet`, Then `200`; `data.tienNghi` và `data.giaMacDinh` khớp DB (không còn `403` như khi gọi API khách sạn).
- [ ] Given phòng đại diện có ảnh/tiện nghi/bảng giá, When mở drawer, Then hiện đủ ảnh, tiện nghi, giá mặc định, đợt giá, lịch giá và đúng % phí sàn.
- [ ] Given phòng **chưa có** ảnh/tiện nghi/giá, When mở drawer, Then hiện trạng thái rỗng đúng nghĩa, không hiện “Giá kế thừa từ phòng đại diện”.
- [ ] Given gọi chi tiết phòng vật lý, Then `409 CONFLICT`; gọi mã phòng không tồn tại, Then `404 NOT_FOUND`.
- [ ] Given bảng danh sách và drawer, Then cạnh tên phòng có nhãn **Đại diện** hoặc **Độc lập**.
- [ ] Given tải chi tiết lỗi, Then drawer hiện banner lỗi + nút **Thử lại**.
- [ ] Given nhóm có N phòng vật lý, When duyệt phòng đại diện, Then cả nhóm trả `TTDP03` khi đọc, drawer hiện "N phòng (kế thừa trạng thái)".
- [ ] Given không truyền bộ lọc, Then kết quả giống hành vi trước khi thêm tính năng.

## §11. Chênh lệch với code hiện tại

- Đã bổ sung `th_ma`/`xa_ma`/`ks_ma` vào `duyetPhongModel.buildFilter` và `validateDuyetPhongListQuery`.
- Đã thêm `LocationHotelFilter` + `useKhachSanOptions` và gắn vào `DuyetPhongCRUD.jsx`.
- Giao diện lọc hoàn chỉnh: panel có tiêu đề, nhãn từng cấp, trạng thái tải, gợi ý rỗng, chip "Đang lọc" xoá được, banner lỗi + "Thử lại", nút "Xóa bộ lọc"; tách 4 file con để giữ giới hạn 150 dòng/component (§9.1).
- Chưa có dữ liệu phòng ở trạng thái khác `TTDP01` trong DB mẫu nên danh sách duyệt trống; lọc địa lý đã được kiểm bằng SQL trực tiếp (xem báo cáo).
- Đã sửa lỗi hiển thị sau khi kiểm trên 27": bỏ cột "Thao tác" trùng, ô "Số dòng" đủ rộng cho caret, lưới lọc đúng 3 cột, bỏ gợi ý tĩnh; khung nội dung giãn 100% (FE-RSP-19/20, FE-CP-09, FE-PAG-15).
- 13/12/2026: chỉ phòng đại diện được duyệt/đình chỉ; bỏ ghi bản sao trạng thái cho phòng vật lý, thay bằng kế thừa khi đọc (`EFFECTIVE_STATUS_JOIN`); API trả `409` nếu thao tác trên phòng vật lý.
- 14/12/2026: drawer chi tiết gọi API khách sạn (`/tien-nghi-phong`, `/gia-phong/cau-hinh`, `/khung-gio`) bằng token admin nên nhận `403` và hiện rỗng ảnh/tiện nghi/bảng giá. Nay thêm `GET /api/duyet-phong/:id/chi-tiet` (admin, chỉ đọc) gom đủ dữ liệu; drawer bỏ gọi API khách sạn, có loading/lỗi/thử lại, nhãn Đại diện/Độc lập ở bảng và drawer; bỏ ghi chú “Giá kế thừa từ phòng đại diện” sai cho phòng độc lập.

## §12. Câu hỏi mở

- Không có. Đã chốt: chỉ áp dụng cho trang có khách sạn; lọc 3 cấp; select ngang; state cục bộ.
