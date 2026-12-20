# UC-ADM-KHACHSAN-02 — Lọc danh sách phòng trong hồ sơ khách sạn

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-ADM-KHACHSAN-02` |
| Actor | `admin` (khách sạn dùng cùng API với `ks_ma` của mình) |
| API | `GET /api/phong/by-khachsan/:ksMa`, `GET /api/phong/by-khachsan/:ksMa/bo-loc` |
| Màn hình | `/admin/thong-tin-khach-san` → drawer chi tiết → tab **Danh sách Phòng** (`frontend/src/components/san/AdminHotelDetailDrawer.jsx`) |
| Quy tắc liên quan | `FE-PAG-01..14`, `FE-RSP-01..18`, `BE-AUTH-10`, `PERF-07`, `BE-SV-04`, `BE-MD-01`, `VH-08` |
| Trạng thái | `implemented` |

## §1. Mục tiêu

Admin xem phòng của một khách sạn và thu hẹp danh sách theo **trạng thái duyệt**, **trạng thái hoạt động theo ngày**, **danh mục phòng của khách sạn**, **loại phòng của sàn** và **mức phòng đại diện** ngay trong hồ sơ khách sạn.

## §2. Tiền điều kiện

- Người dùng đăng nhập với role `admin` (JWT hợp lệ); khách sạn đích tồn tại.
- Phòng thuộc khách sạn qua `phong.tang_stt` → `tang.khu_ma` → `khu.ks_ma`.
- `danhmucphong` của khách sạn có `ks_ma` tương ứng; `loaiphong` là danh mục toàn sàn.
- Trạng thái hoạt động đọc từ `chi_tiet_tt_phong` theo `phong_ma` + `ttp_ma` + khoảng ngày. Từ
  20/12/2026 bảng này **có luồng ghi duy nhất**: mã `TTP04 "Vô Hiệu"` do khách sạn bật/tắt ở màn tra
  cứu (`UC-KS-VOHIEU-01`, `VH-01`). Ba mã còn lại (`TTP01..TTP03`) là trạng thái vận hành, **chưa**
  có luồng ghi; bộ lọc vẫn trả đủ 4 mã. Mã `TTP04` **không** sửa/xoá được ở màn Quản lý Trạng thái
  phòng (`VH-08`).

## §3. Hậu điều kiện

- Danh sách chỉ trả phòng khớp **tất cả** bộ lọc đang chọn (AND); `meta.total` tính theo cùng bộ lọc.
- Tab hiển thị đúng tổng phòng của khách sạn thay vì `ks_ts_phong` (cột này có thể `NULL`).
- Không thay đổi dữ liệu trong CSDL.

## §4. Dữ liệu vào

**`GET /api/phong/by-khachsan/:ksMa`**

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `q` | string | Không | ≤ 50 ký tự; tìm `phong_ten` hoặc `phong_so` |
| `ttdpMa` | string | Không | ≤ 10 ký tự; `TTDP01..04`. `TTDP01` gồm cả phòng chưa có dòng trạng thái |
| `ttpMa` | string | Không | ≤ 10 ký tự; mã trong `trang_thai_phong` |
| `ttpNgay` | date | Không | `YYYY-MM-DD`; bỏ trống ⇒ hôm nay (chỉ dùng khi có `ttpMa`) |
| `dmpMa` | string | Không | ≤ 10 ký tự; danh mục phòng của khách sạn |
| `lpMa` | string | Không | ≤ 10 ký tự; loại phòng sàn |
| `daiDien` | string | Không | `true` = chỉ đại diện; `false` = chỉ phòng vật lý; rỗng = tất cả |
| `page` | number | Không | ≥ 1, mặc định 1 |
| `pageSize` | number | Không | 1–100, mặc định 20 |

`khuMa`, `tangStt`, `chiChon`, `gomNhom` giữ nguyên hợp đồng cũ; tab này dùng danh sách phẳng nên không gửi `gomNhom`.

**`GET /api/phong/by-khachsan/:ksMa/bo-loc`**

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `ngay` | date | Không | `YYYY-MM-DD`; bỏ trống ⇒ hôm nay |

## §5. Dữ liệu ra

`/by-khachsan/:ksMa` — `200`, mỗi phòng có thêm `lp_ma`, `lp_ten` (so với trước):

```json
{
  "data": [
    {
      "phong_ma": "P0000012",
      "phong_ten": "Deluxe 1",
      "phong_so": "101",
      "is_dai_dien": true,
      "nhom_phong_ma": "GRP...",
      "dmp_ma": "DMP0000015",
      "dmp_ten": "Phòng Giường Đôi Có View",
      "lp_ma": "STU",
      "lp_ten": "Studio Room",
      "khu_ten": "Khu A",
      "tang_ten": "1",
      "ttdp_ma": "TTDP03",
      "ttdp_ten": "Đã Duyệt",
      "dai_dien_ma": null,
      "dai_dien_ten": "Deluxe 1",
      "so_phong_con": 3
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 32, "totalPages": 2 }
}
```

`/by-khachsan/:ksMa/bo-loc` — `200`:

```json
{
  "data": {
    "tong": 32,
    "dai_dien": 8,
    "vat_ly": 24,
    "doc_lap": 0,
    "trang_thai_duyet": [
      { "ttdp_ma": "TTDP01", "ttdp_ten": "Chưa gửi duyệt", "so_phong": 0 },
      { "ttdp_ma": "TTDP02", "ttdp_ten": "Chờ Duyệt", "so_phong": 0 },
      { "ttdp_ma": "TTDP03", "ttdp_ten": "Đã Duyệt", "so_phong": 32 },
      { "ttdp_ma": "TTDP04", "ttdp_ten": "Đình Chỉ", "so_phong": 0 }
    ],
    "trang_thai_hoat_dong": [
      { "ttp_ma": "TTP01", "ttp_ten": "Trống", "so_phong": 0 },
      { "ttp_ma": "TTP02", "ttp_ten": "Đang xem", "so_phong": 0 },
      { "ttp_ma": "TTP03", "ttp_ten": "Đã Đặt", "so_phong": 0 },
      { "ttp_ma": "TTP04", "ttp_ten": "Vô Hiệu", "so_phong": 0 }
    ],
    "danh_muc": [
      { "dmp_ma": "DMP0000005", "dmp_ten": "Phòng Giường Đơn", "so_phong": 0 },
      { "dmp_ma": "DMP0000015", "dmp_ten": "Phòng Giường Đôi Có View", "so_phong": 20 }
    ],
    "loai_phong": [
      { "lp_ma": "STU", "lp_ten": "Studio Room", "so_phong": 20 },
      { "lp_ma": "SUI", "lp_ten": "Suite Room", "so_phong": 12 }
    ],
    "ngay": "2026-12-19"
  }
}
```

## §6. Luồng chính

1. Admin mở drawer chi tiết khách sạn; FE gọi `/bo-loc` để lấy tổng phòng và số đếm cho thanh lọc.
2. Nhãn tab **Danh sách Phòng** hiển thị `tong` từ `/bo-loc` (dự phòng `ks_ts_phong`).
3. Admin mở tab Phòng; FE gọi danh sách với `page=1&pageSize=20`.
4. Admin chọn chip trạng thái / select danh mục, loại phòng, mức đại diện hoặc gõ tìm kiếm; FE đặt `roomPage=1` và gọi lại kèm bộ lọc.
5. Model AND các điều kiện vào câu lấy dữ liệu và câu đếm:
   - trạng thái duyệt dùng `EFFECTIVE_STATUS_JOIN` (phòng vật lý kế thừa đại diện);
   - trạng thái hoạt động dùng `EXISTS` trên `chi_tiet_tt_phong` phủ ngày;
   - phòng vật lý dùng `is_dai_dien = FALSE` + nhóm còn đại diện.
6. Đổi khách sạn trong drawer ⇒ xoá toàn bộ bộ lọc và về trang 1.
7. Phân trang server; bảng rỗng/ lỗi có trạng thái riêng.

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | Không chọn bộ lọc | Giữ hành vi cũ: toàn bộ phòng của khách sạn |
| A2 | Chọn `TTDP01` | Gồm phòng có trạng thái `TTDP01` và phòng chưa có dòng trạng thái |
| A3 | Chọn trạng thái hoạt động mà chưa có phòng nào mang mã đó | `data: []`, `total: 0`; FE ghi chú “chưa có dữ liệu” dưới hàng chip |
| A3b | Chọn `TTP04` sau khi khách sạn vô hiệu phòng (`UC-KS-VOHIEU-01`) | Danh sách chỉ còn **đúng phòng được ghi dòng** `TTP04` phủ hôm nay (phòng đại diện nếu vô hiệu cả nhóm, hoặc phòng vật lý nếu vô hiệu riêng) — bộ lọc đọc `chi_tiet_tt_phong`, không suy kế thừa |
| A4 | Chọn “Chỉ phòng vật lý” | Chỉ phòng con của nhóm **còn** đại diện; phòng độc lập không hiện |
| A5 | Chọn “Chỉ phòng đại diện” | Chỉ phòng `is_dai_dien = TRUE` |
| A6 | Bấm “Xoá bộ lọc” | Bộ lọc về rỗng, `roomPage=1`, gọi lại |
| A7 | Đổi khách sạn | Xoá bộ lọc, `roomPage=1` |
| A8 | Không có phòng khớp | `data: []`, `total: 0`; hiện “Không có phòng nào khớp bộ lọc.” |
| A9 | `/bo-loc` lỗi | Banner lỗi + “Thử lại”; danh sách phòng vẫn dùng được |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 401 | `UNAUTHORIZED` | Thiếu/sai/hết hạn token | `Vui lòng đăng nhập` |
| E2 | 403 | `FORBIDDEN` | Không phải `admin`/`hotel` | `Bạn không có quyền thực hiện` |
| E3 | 422 | `VALIDATION_ERROR` | `q` > 50; mã > 10 ký tự; `daiDien` khác `true`/`false`; `ttpNgay`/`ngay` sai định dạng | `Dữ liệu không hợp lệ` + lỗi từng trường |
| E4 | 500 | `INTERNAL_ERROR` | Lỗi DB/không lường trước | `Đã có lỗi xảy ra, vui lòng thử lại` |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `backend/src/routes/khachsan/phongRoutes.js` — `GET /by-khachsan/:ksMa/bo-loc`, `GET /by-khachsan/:ksMa` |
| Controller | `backend/src/controllers/khachsan/phongController.js` — `getBoLoc`, `getByKhachSan` |
| Service | `backend/src/services/khachsan/phongService.js` — `getBoLoc`, `getByKhachSan` |
| Model | `backend/src/models/khachsan/phongModel.js` — `getBoLoc`, `buildListFilter`, `getPage`, `LIST_SELECT`, `LIST_FROM`, `LIST_COUNT_FROM`, `WHERE_PHONG_VAT_LY` |
| Validator | `backend/src/validators/khachsan/phongValidator.js` — `validatePageQuery`, `validateBoLocQuery` |
| Frontend service | `frontend/src/services/khachsan/phongService.js` — `getByKhachSan`, `getBoLoc` |
| Frontend hook | `frontend/src/hooks/usePhongBoLoc.js`, `frontend/src/hooks/usePagedList.js`, `frontend/src/hooks/useDebouncedValue.js` |
| Frontend component | `frontend/src/components/san/AdminPhongTab.jsx` · `AdminPhongFilters.jsx` · `AdminPhongStatusChips.jsx` · `AdminPhongCard.jsx` · `AdminHotelDetailDrawer.jsx` (drawer render qua `createPortal` vào `body`, rộng 80vw từ `sm`) |
| Frontend page | `frontend/src/pages/admin/AdminHotelManagement.jsx` |

## §10. Tiêu chí nghiệm thu

- [ ] Given `KS00000002` hiện có 32 phòng (8 đại diện, 24 vật lý), When mở drawer, Then nhãn tab hiện **Danh sách Phòng (32)**, không còn `(0)`.
- [ ] Given `GET /api/phong/by-khachsan/KS00000002?daiDien=true`, Then `meta.total = 8`.
- [ ] Given `GET /api/phong/by-khachsan/KS00000002?daiDien=false`, Then `meta.total = 24`.
- [ ] Given `?ttdpMa=TTDP03`, Then `meta.total = 32`; `?ttdpMa=TTDP01` trả 0 vì mọi phòng đã duyệt.
- [ ] Given `?lpMa=STU`, Then `meta.total = 20`; `?lpMa=SUI` trả 12.
- [ ] Given `?dmpMa=DMP0000015`, Then `meta.total = 20`.
- [ ] Given `?ttpMa=TTP01` (chưa có phòng nào mang `TTP01`), Then `data: []`, `total: 0`; FE ghi chú chưa có dữ liệu.
- [ ] Given khách sạn vô hiệu phòng đại diện ở màn tra cứu (`UC-KS-VOHIEU-01`), Then `?ttpMa=TTP04`
  trả đúng phòng đó với `total` tăng 1; mở lại thì giảm về như cũ (`VH-01`).
- [ ] Given đang ở trang 2, When đổi bất kỳ bộ lọc nào, Then `roomPage` về 1.
- [ ] Given đổi khách sạn trong drawer, Then bộ lọc bị xoá và danh sách về trang 1.
- [ ] Given màn hình 320px, Then các chip tự xuống hàng, 3 select xếp 1 cột, không cuộn ngang; từ `lg` 3 select xếp 3 cột.
- [ ] Given màn hình ≥ 640px, Then drawer rộng **80vw** và nổi giữa màn hình (bỏ trần 900px cũ, render qua `createPortal` để không bị khung trang `transform` làm lệch); mobile 92vw; lưới thẻ tăng cột (`sm` 2, `lg` 3, `xl` 4, `4xl` 5).
- [ ] Given `/bo-loc` lỗi, Then hiện banner lỗi + nút “Thử lại”, danh sách vẫn hoạt động.
- [ ] Given phòng vật lý, Then thẻ ghi “Thuộc đại diện: …”; thẻ có danh mục và loại phòng sàn.

## §11. Chênh lệch với code hiện tại

- `chi_tiet_tt_phong` chỉ có luồng ghi cho `TTP04` (do khách sạn vô hiệu/mở lại phòng — `UC-KS-VOHIEU-01`);
  các mã vận hành `TTP01..TTP03` vẫn chưa có luồng ghi, chip tương ứng trả 0. Mã `TTP04` được bảo vệ
  không cho sửa/xoá ở màn Quản lý Trạng thái phòng (`VH-08`).
- Số `0 phòng` trên card khách sạn ở trang danh sách ngoài (`ks_ts_phong`) **không** thuộc phạm vi UC này; chỉ sửa nhãn tab trong drawer.

## §12. Câu hỏi mở

- Không có. Đã chốt: trạng thái hoạt động lọc theo **hôm nay** (API vẫn nhận `ttpNgay`); số đếm trên chip là toàn bộ phòng của khách sạn; phòng độc lập chỉ hiện ở mức “Tất cả”; tab dùng danh sách phẳng, không gom nhóm.
