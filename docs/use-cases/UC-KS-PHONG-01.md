# UC-KS-PHONG-01 — Khách sạn quản lý phòng theo tầng (cột chọn phòng + dashboard)

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-KS-PHONG-01` |
| Actor | `khachsan` |
| API | `GET /api/phong/page?tangStt&chiChon=true&q&page&pageSize` (danh sách chọn), `GET /api/phong/thong-ke?tangStt` (đếm), `GET /api/phong/:id` (chi tiết + nhóm), `GET /api/phong?tangStt` (tương thích cũ), `POST/PUT/DELETE /api/phong...` |
| Màn hình | `/hotel/khu-tang/tang/:tangStt` — mở từ `/hotel/khu-tang`; route lazy `PhongTangPage` |
| Quy tắc liên quan | `BE-AUTH-10`, `BE-SV-04`, `BE-MD-01`, `API-07`, `PERF-07`, `FE-PAG-01..14`, `FE-LZY-01..08`, `FE-RSP-01..18`, `FE-AR-01..03`, `E2E-01..07` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Khách sạn chọn nhanh một phòng trong tầng ở **cột trái**, xem và cập nhật toàn bộ hồ sơ phòng (ảnh, tiện nghi, bảng giá, lịch giá, gửi duyệt, sửa, xoá) ở **dashboard bên phải**, không phải cuộn ngang tìm chip như trước.

## §2. Tiền điều kiện

- Đăng nhập role `khachsan`; `ks_ma` lấy từ token (`getHotelId`), không nhận từ client (`BE-AUTH-10`).
- Tầng `:tangStt` tồn tại và thuộc khách sạn đang đăng nhập (`PhongModel.findOwnedTang`).
- Bảng `phong`, `chi_tiet_tt_duyet_phong`, `trang_thai_duyet_phong` đã có dữ liệu; **không đổi schema, không migration**.

## §3. Hậu điều kiện

- Danh sách cột trái chỉ chứa **phòng đại diện + phòng độc lập** của tầng, phân trang server (mặc định 20, tối đa 100), tìm theo tên qua `q`.
- Ba badge thống kê (`Tổng phòng`, `Chờ duyệt`, `Đã duyệt`) phản ánh **toàn bộ phòng của tầng, kể cả phòng vật lý**, theo **trạng thái duyệt hiệu lực**: phòng vật lý lấy trạng thái của phòng đại diện cùng `nhom_phong_ma`.
- Chỉ **phòng đại diện** (hoặc phòng độc lập) có thao tác **Gửi duyệt**; phòng vật lý hiển thị trạng thái kế thừa và ghi rõ thuộc phòng đại diện nào, không có nút Gửi duyệt.
- Chỉ coi là **phòng vật lý** khi nhóm thực sự có phòng đại diện; nhóm còn `nhom_phong_ma` nhưng mất đại diện được coi là **phòng độc lập** (gửi duyệt, sửa tiện nghi trên chính nó, không trả `409`).
- **Tiện nghi và ảnh tiện nghi của phòng vật lý cũng kế thừa** từ phòng đại diện cùng `nhom_phong_ma`: đọc bằng `TienNghiPhongModel.getByPhong` (tự quy về đại diện). Phòng vật lý chỉ xem, không thêm/xoá/sắp xếp tiện nghi; API ghi trả `409`.
- Gửi duyệt/sửa tiện nghi ở phòng đại diện chỉ ghi **một** bản ghi trạng thái cho phòng đại diện; phòng vật lý không có bản ghi trạng thái riêng.
- Phòng đang xem không thuộc trang/từ khoá hiện tại vẫn hiện thành dòng ghim **Đang mở** ở đầu danh sách.
- URL giữ cả `phong` (phòng đang xem) và `phongPage`/`phongPageSize`/`q`; đổi phòng không xoá tham số phân trang.
- Thêm/sửa/gửi duyệt/xoá phòng cập nhật lại danh sách, số đếm và phòng đang xem.
- Độ rộng cột trái (240–400px) được ghi nhớ trong `localStorage` của trình duyệt.

## §4. Dữ liệu vào

`GET /api/phong/page`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `tangStt` | chuỗi | Có | ≤ 10 ký tự, tầng thuộc khách sạn đang đăng nhập |
| `chiChon` | `'true'` | Không | Chỉ trả phòng `is_dai_dien = true` hoặc `nhom_phong_ma IS NULL` |
| `q` | chuỗi | Không | trim, ≤ 50 ký tự, tìm theo `phong_ten` |
| `page` / `pageSize` | số | Không | mặc định 1 / 20; `pageSize` kẹp ≤ 100 (`API-07`) |

`GET /api/phong/thong-ke`:

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `tangStt` | chuỗi | Có | ≤ 10 ký tự, thuộc khách sạn đang đăng nhập |

`GET /api/phong/:id`: `id` ≤ 10 ký tự, phòng thuộc khách sạn đang đăng nhập.

## §5. Dữ liệu ra

Danh sách (`paginated`):

```json
{
  "data": [
    {
      "phong_ma": "P0000001",
      "phong_ten": "Phòng Gia Đình 07",
      "is_dai_dien": true,
      "nhom_phong_ma": "GRP1712345678901",
      "so_phong_con": 3,
      "ttdp_ma": "TTDP03",
      "ttdp_ten": "Đã duyệt"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 7, "totalPages": 1 }
}
```

Thống kê:

```json
{ "data": { "tong": 12, "choDuyet": 2, "daDuyet": 9 } }
```

Chi tiết (`GET /api/phong/:id`):

```json
{
  "data": {
    "phong": { "phong_ma": "P0000001", "phong_ten": "Phòng Gia Đình 07", "ttdp_ma": "TTDP03", "...": "..." },
    "parent": null,
    "children": [{ "phong_ma": "P0000002", "phong_ten": "Phòng 08" }]
  }
}
```

## §6. Luồng chính

1. Vào `/hotel/khu-tang/tang/:tangStt`: breadcrumb `Khu & Tầng / <Khu> / Tầng <ten>` + 3 badge thống kê lấy từ `GET /phong/thong-ke`.
2. Desktop ≥ 1024px: lưới 3 cột — **Phòng** (kéo giãn 240–400px, mặc định 260px ở `lg`, 280px từ `xl`) | **Dashboard** co giãn | **Thông tin/Thêm/Sửa** (320px ở `lg`, 380px từ `xl`); bỏ trần `max-w-[1180px]`, trang giãn hết bề ngang (`FE-RSP-03`).
3. Cột trái tải `GET /phong/page?tangStt&chiChon=true&page&pageSize&q`: ô tìm debounce 300ms (đổi từ khoá về trang 1), danh sách dòng (chấm trạng thái, tên 2 dòng, mã phòng, nhãn `Đại diện` hoặc `n phòng vật lý`), phân trang compact ở chân cột, nút **Thêm phòng**.
4. Bấm một dòng: ghi `?phong=<mã>` (giữ nguyên tham số khác), tải `GET /phong/:id` để có `{ phong, parent, children }`, dashboard hiện ảnh, tiện nghi, bảng giá, lịch giá, panel thông tin.
5. Panel thông tin liệt kê phòng vật lý của phòng đại diện; bấm một phòng vật lý cũng đổi `?phong=` và hiện dòng ghim **Đang mở** ở cột trái.
6. Đổi trang/phân trang: giữ phòng đang xem, ghim dòng nếu phòng không thuộc trang mới (`FE-PAG-05/10`).
7. Kéo vách ngăn hoặc dùng phím ←/→, Home/End để đổi độ rộng cột trái; double-click trả về 280px; giá trị lưu `localStorage`.
8. `< 1024px`: thanh sticky hiện tên phòng + trạng thái + nút **Đổi phòng (n)** mở drawer chứa đúng bộ tìm kiếm/danh sách/phân trang/Thêm phòng; Esc hoặc bấm nền để đóng.
9. Bấm **Thêm phòng**: `?phong=new`, dashboard hiện form thêm ở cột phải (3 chế độ **Hàng loạt / 1 phòng / Đại diện**, hợp đồng tại `UC-KS-PHONG-03`), cột trái giữ nguyên danh sách; lưu xong chọn phòng vừa tạo và tải lại danh sách + số đếm.
10. Sửa/gửi duyệt/xoá phòng: gọi API hiện có, sau đó tải lại phòng đang xem + danh sách + số đếm; xoá phòng cuối của trang cuối thì lùi 1 trang.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Tầng chưa có phòng | Cột trái hiện "Tầng chưa có phòng" + nút thêm; dashboard tự mở form thêm |
| A2 | Từ khoá không khớp | Cột trái hiện "Không tìm thấy phòng phù hợp." + nút xoá từ khoá |
| A3 | Phòng đang xem nằm ở trang khác | Ghim dòng **Đang mở** trên đầu danh sách, không đổi trang tự động |
| A4 | Phòng đang xem là phòng vật lý | Dòng ghim ghi rõ thuộc phòng đại diện nào |
| A5 | Mở link `?phong=` trực tiếp | Tải chi tiết bằng `GET /phong/:id`, không phụ thuộc trang hiện tại |
| A6 | Đổi bề rộng cửa sổ qua mốc 1024px | Cột trái chuyển giữa danh sách cố định và nút mở drawer, không mất phòng đang xem |
| A7 | `localStorage` bị chặn | Dùng bề rộng mặc định, không lỗi |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | Thiếu `tangStt`, `tangStt` > 10 ký tự, `q` > 50 ký tự | `Thiếu mã tầng` / `mã tầng tối đa 10 ký tự` / `Từ khoá tối đa 50 ký tự` |
| E2 | 404 | `NOT_FOUND` | Tầng hoặc phòng không thuộc khách sạn đang đăng nhập | `Không tìm thấy tầng` / `Không tìm thấy phòng` |
| E3 | 401/403 | `UNAUTHORIZED` / `FORBIDDEN` | Thiếu/sai token, role khác `hotel` | theo `errorHandler` |
| E4 | 500 | `INTERNAL_ERROR` | Lỗi DB khi tải danh sách/đếm/chi tiết | Cột trái hiện lỗi + nút **Thử lại**; dashboard giữ phòng đang xem |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Validator | `backend/src/validators/khachsan/phongValidator.js` (`validatePageQuery` thêm `chiChon`; dùng lại `validateListQuery` cho thống kê) |
| Model | `backend/src/models/khachsan/phongModel.js` (`getPage` lọc `chiChon` + `so_phong_con`; `getStatusCountsByTang`; `getDetail`; `getGroupRooms`) |
| Service | `backend/src/services/khachsan/phongService.js` (`getStats`, `getRoom`, `bulkUpdateTienNghi`) |
| Service tiện nghi | `backend/src/services/khachsan/tienNghiPhongService.js` (`resolveWritableRoom`, `requestReapproval`) |
| Model tiện nghi | `backend/src/models/khachsan/tienNghiPhongModel.js` (`getByPhong` quy về đại diện, `updateAmenityOrder`, `updateImageOrder`) |
| Controller | `backend/src/controllers/khachsan/phongController.js` (`getStats`, `getById`) |
| Route | `backend/src/routes/khachsan/phongRoutes.js` (`GET /phong/thong-ke`, `GET /phong/:id` khai báo trước `/:id` khác) |
| Test | `backend/src/validators/khachsan/phongValidator.test.js` |
| FE Service | `frontend/src/services/khachsan/phongService.js` (`getById`, `getStatsByTang`) |
| FE Hook | `frontend/src/hooks/usePagedList.js`, `useDebouncedValue.js`, `frontend/src/hooks/useColumnResize.js` (mới) |
| FE Component | `frontend/src/components/hotel/phong/PhongChonDanhSach.jsx` (mới), `PhongChonDrawer.jsx` (mới), `frontend/src/components/common/Pagination.jsx` (thêm prop `stacked`) |
| FE Page | `frontend/src/pages/hotel/PhongTangPage.jsx` |
| Tạo phòng (3 chế độ) | `frontend/src/components/hotel/phong/ThemPhongPanel.jsx`, `PhongTienNghiSection.jsx`, `frontend/src/services/khachsan/phongService.js` (`create`, `uploadImage`) — hợp đồng tại `UC-KS-PHONG-03` |
| FE Route | `frontend/src/routes/HotelRoutes.jsx` (`khu-tang/tang/:tangStt`, đã lazy + Suspense) |

## §10. Tiêu chí nghiệm thu

- [ ] Given đăng nhập khách sạn, When mở trang tầng, Then danh sách trái phân trang server, `chiChon` chỉ trả phòng đại diện/độc lập, badge đếm đúng toàn tầng.
- [ ] Given tầng có phòng, When bấm một dòng, Then `?phong=` đổi, dashboard tải đúng phòng, dòng được tô `bg-blue-50` + viền trái xanh.
- [ ] Given đang xem phòng ở trang 1, When sang trang 2, Then phòng đang xem vẫn hiện và có dòng ghim **Đang mở**.
- [ ] Given gõ từ khoá, When dừng 300ms, Then danh sách về trang 1 và chỉ còn phòng khớp tên; xoá từ khoá trả lại đầy đủ.
- [ ] Given phòng đại diện có phòng vật lý, When bấm phòng con ở panel, Then dashboard đổi sang phòng con và cột trái ghim đúng dòng.
- [ ] Given đang xem phòng vật lý, Then panel hiện trạng thái của phòng đại diện, không có nút Gửi duyệt, có ghi chú kế thừa.
- [ ] Given đang xem phòng đại diện ở `TTDP01`/`TTDP04`, When gửi duyệt, Then chỉ phòng đại diện có bản ghi `TTDP02`; mọi phòng vật lý cùng nhóm hiển thị `TTDP02` khi tải lại.
- [ ] Given gọi `PUT /api/phong/:id/submit` với id phòng vật lý, Then `409` và không ghi bản ghi trạng thái.
- [ ] Given nhóm còn `nhom_phong_ma` nhưng không có phòng đại diện, Then phòng được coi là độc lập: gửi duyệt và sửa tiện nghi được, không trả `409`.
- [ ] Given đang xem phòng vật lý, Then danh sách tiện nghi + ảnh tiện nghi giống hệt phòng đại diện cùng nhóm.
- [ ] Given thêm/xoá/sắp xếp tiện nghi hoặc ảnh ở phòng đại diện, When mở lại phòng vật lý cùng nhóm, Then thấy đúng thay đổi đó.
- [ ] Given gọi `POST/DELETE /api/tien-nghi-phong` hoặc `PUT .../order-*` với id phòng vật lý, Then `409` và dữ liệu phòng đại diện không đổi.
- [ ] Given kéo vách ngăn/←/→/Home/End/double-click, Then bề rộng cột trái đổi trong 240–400px, tải lại trang vẫn giữ; dưới 1024px không cho kéo.
- [ ] Given màn hình 320 / 375 / 768 / 1024 / 1280 / 1920 / 2560 / 3440px, Then không cuộn ngang, không cắt chữ, drawer `max-w-[90vw]`.
- [ ] Given xoá phòng cuối của trang cuối, Then danh sách lùi 1 trang và chọn phòng đầu trang.
- [ ] Given role `admin` gọi 2 API mới, Then `403`; phòng của khách sạn khác trả `404`.
- [ ] Không đổi schema, không thêm thư viện; `npm test`, eslint, `npm run build` đều qua.

## §11. Chênh lệch với code hiện tại

- Trước đây trang tải **toàn bộ** phòng của tầng bằng `GET /phong?tangStt` (`LIMIT 1000`) và suy ra phòng cha/con từ danh sách đó; nay danh sách chọn phân trang server, chi tiết lấy theo `GET /phong/:id`. Endpoint `GET /phong?tangStt` vẫn giữ để không phá vỡ chỗ khác.
- `selectPhong` cũ ghi `setSearchParams({ phong })` làm mất mọi tham số khác; nay ghi theo hàm `prev => ...`.
- Cột trái và panel thông tin cuộn độc lập; trước đây cả trang cuộn một mạch.
- Trạng thái duyệt của phòng vật lý trước đây đọc bản ghi riêng (có thể lệch phòng đại diện); nay `PhongModel` dùng `EFFECTIVE_STATUS_JOIN` để phòng vật lý kế thừa phòng đại diện, và mọi luồng ghi trạng thái quy về phòng đại diện.
- Tiện nghi phòng trước đây lưu bản sao cho từng phòng, nên thêm/xoá ở đại diện không lan sang phòng vật lý; nay `TienNghiPhongModel.getByPhong` đọc của đại diện, `tienNghiPhongService` chặn ghi ở phòng vật lý (`409`) và `bulkUpdateTienNghi` chỉ ghi cho đại diện.
- Trước đây mọi phòng có `nhom_phong_ma` đều bị coi là phòng vật lý, kể cả nhóm mất đại diện; nay các service kiểm tra thêm `dai_dien_ma` nên nhóm mất đại diện được xử lý như phòng độc lập.

## §12. Câu hỏi mở

- Không còn câu hỏi chặn. Đã chốt 13/12/2026: đổi ở `PhongTangPage` (không sửa `KhuTangCRUD`); 3 cột từ 1024px, dashboard giãn hết; cột trái chỉ hiện phòng đại diện + độc lập như cũ; dưới 1024px dùng nút mở drawer; danh sách phân trang server + API đếm riêng; có ô tìm phòng; giữ phòng đang xem và ghim dòng khi đổi trang; panel phải 320px ở `lg`, 380px từ `xl`; cột trái kéo giãn được 240–400px.
- Cần chốt sau (không chặn): có thêm bộ lọc trạng thái duyệt cho cột trái không; có hiện ảnh thumbnail phòng trong danh sách không (tăng payload).
